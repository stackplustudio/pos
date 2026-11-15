import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePurchaseListDto,
  ReceivePurchaseListDto,
  SaveOpnameItemsDto,
} from './dto/inventory-ops.dto';
import { ListStatus, OpnameStatus } from '@prisma/client';

@Injectable()
export class InventoryOpsService {
  constructor(private readonly prisma: PrismaService) {}

  // ==========================================
  // FR-207: DAFTAR BELANJA OTOMATIS
  // ==========================================

  /**
   * Menghasilkan saran daftar belanja dari stok menipis (FR-207 Skenario 1)
   */
  async getPurchaseSuggestions(tenantId: string) {
    const ingredients = await this.prisma.ingredient.findMany({
      where: { tenantId },
      include: {
        defaultSupplier: { select: { id: true, nama: true, waPhone: true } },
      },
      orderBy: { nama: 'asc' },
    });

    const suggestions: Array<{
      supplierId: string;
      supplierName: string;
      supplierPhone?: string | null;
      items: Array<{
        ingredientId: string;
        nama: string;
        satuan: string;
        stokSaatIni: number;
        stokMinimum: number;
        parLevel?: number | null;
        suggestedQty: number;
      }>;
    }> = [];

    const supplierMap = new Map<string, (typeof suggestions)[0]>();

    for (const ing of ingredients) {
      const currentStock = Number(ing.stok_saat_ini);
      const minStock = Number(ing.stok_minimum);
      const parLevel = ing.parLevel ? Number(ing.parLevel) : null;

      // Masuk daftar belanja jika stok saat ini <= stok minimum
      if (currentStock <= minStock) {
        let suggestedQty = 0;
        if (parLevel && parLevel > currentStock) {
          suggestedQty = Math.round((parLevel - currentStock) * 100) / 100;
        } else if (minStock > currentStock) {
          suggestedQty = Math.round((minStock * 2 - currentStock) * 100) / 100;
        } else {
          suggestedQty = minStock;
        }

        const suppId = ing.defaultSupplierId || 'unassigned';
        const suppName =
          ing.defaultSupplier?.nama || 'Tanpa Supplier Terdaftar';
        const suppPhone = ing.defaultSupplier?.waPhone || null;

        if (!supplierMap.has(suppId)) {
          supplierMap.set(suppId, {
            supplierId: suppId,
            supplierName: suppName,
            supplierPhone: suppPhone,
            items: [],
          });
        }

        supplierMap.get(suppId)!.items.push({
          ingredientId: ing.id,
          nama: ing.nama,
          satuan: ing.satuan,
          stokSaatIni: currentStock,
          stokMinimum: minStock,
          parLevel,
          suggestedQty: suggestedQty > 0 ? suggestedQty : 1,
        });
      }
    }

    return Array.from(supplierMap.values());
  }

  /**
   * Membuat daftar belanja dan tautan WhatsApp supplier (FR-207 Skenario 2)
   */
  async createPurchaseList(tenantId: string, dto: CreatePurchaseListDto) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: dto.supplierId, tenantId },
    });
    if (!supplier) throw new NotFoundException('Supplier tidak ditemukan');

    const purchaseList = await this.prisma.$transaction(async (tx) => {
      const list = await tx.purchaseList.create({
        data: {
          tenantId,
          supplierId: supplier.id,
          status: ListStatus.SENT,
          sentAt: new Date(),
        },
      });

      for (const item of dto.items) {
        await tx.purchaseListItem.create({
          data: {
            purchaseListId: list.id,
            ingredientId: item.ingredientId,
            qty: item.qty,
          },
        });
      }

      return list;
    });

    // Buat format teks pesan WhatsApp & link wa.me
    const items = await this.prisma.purchaseListItem.findMany({
      where: { purchaseListId: purchaseList.id },
      include: { ingredient: { select: { nama: true, satuan: true } } },
    });

    let messageText = `Halo ${supplier.nama}, kami ingin memesan bahan baku berikut:\n\n`;
    items.forEach((it, idx) => {
      messageText += `${idx + 1}. ${it.ingredient.nama}: ${Number(it.qty)} ${it.ingredient.satuan}\n`;
    });
    messageText += `\nMohon konfirmasi ketersediaan dan total tagihannya. Terima kasih!`;

    const cleanPhone = (supplier.waPhone || '').replace(/\D/g, '');
    const waLink = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`
      : null;

    return {
      purchaseList,
      waLink,
      messageText,
    };
  }

  /**
   * Penerimaan barang datang dari supplier (FR-207 Skenario 3)
   */
  async receivePurchaseList(
    tenantId: string,
    id: string,
    dto: ReceivePurchaseListDto,
  ) {
    const list = await this.prisma.purchaseList.findFirst({
      where: { id, tenantId },
    });
    if (!list) throw new NotFoundException('Daftar belanja tidak ditemukan');

    return this.prisma.$transaction(async (tx) => {
      await tx.purchaseList.update({
        where: { id },
        data: { status: ListStatus.RECEIVED },
      });

      for (const item of dto.items) {
        await tx.ingredient.update({
          where: { id: item.ingredientId },
          data: {
            stok_saat_ini: { increment: item.receivedQty },
            ...(item.purchasePrice !== undefined && {
              harga_beli_terakhir: item.purchasePrice,
            }),
          },
        });

        await tx.stockMovement.create({
          data: {
            tenantId,
            ingredientId: item.ingredientId,
            tipe: 'IN',
            jumlah: item.receivedQty,
            referensi_id: list.id,
            catatan: `Penerimaan daftar belanja #${list.id.slice(-6)}`,
          },
        });
      }

      return { status: 'RECEIVED', id };
    });
  }

  // ==========================================
  // FR-208: ESTIMASI SISA STOK
  // ==========================================

  /**
   * Estimasi sisa hari stok bahan dari rata-rata pemakaian hari aktif (FR-208 Skenario 1 & 2)
   */
  async getStockDepletionEstimates(tenantId: string) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Hitung berapa hari aktif yang ada transaksi penjualan dalam 7 hari terakhir
    const activeOrders = await this.prisma.order.findMany({
      where: {
        tenantId,
        status: 'COMPLETED',
        createdAt: { gte: sevenDaysAgo },
      },
      select: { createdAt: true },
    });

    const activeDaysSet = new Set(
      activeOrders.map((o) => o.createdAt.toISOString().split('T')[0]),
    );
    const activeSellingDaysCount = activeDaysSet.size;

    const ingredients = await this.prisma.ingredient.findMany({
      where: { tenantId },
      select: {
        id: true,
        nama: true,
        satuan: true,
        stok_saat_ini: true,
        stok_minimum: true,
      },
      orderBy: { nama: 'asc' },
    });

    // Ambil mutasi stok keluar (SALE) dalam 7 hari terakhir
    const usageMovements = await this.prisma.stockMovement.findMany({
      where: {
        tenantId,
        tipe: 'SALE',
        tanggal: { gte: sevenDaysAgo },
      },
      select: {
        ingredientId: true,
        jumlah: true,
      },
    });

    const usageMap = new Map<string, number>();
    for (const m of usageMovements) {
      const cur = usageMap.get(m.ingredientId) || 0;
      usageMap.set(m.ingredientId, cur + Number(m.jumlah));
    }

    // Jika data penjualan kurang dari 3 hari, tampilkan status "data belum cukup" (Skenario 2)
    const hasEnoughData = activeSellingDaysCount >= 3;

    return ingredients.map((ing) => {
      const currentStock = Number(ing.stok_saat_ini);
      const totalUsage = usageMap.get(ing.id) || 0;

      if (!hasEnoughData || totalUsage <= 0) {
        return {
          ingredientId: ing.id,
          nama: ing.nama,
          satuan: ing.satuan,
          stokSaatIni: currentStock,
          hasEnoughData,
          estimatedDaysRemaining: null,
          displayStatus: hasEnoughData
            ? 'Stok statis (belum ada pemakaian)'
            : 'Data belum cukup',
        };
      }

      const dailyAvg = totalUsage / activeSellingDaysCount;
      const daysRemaining = Math.max(0, Math.floor(currentStock / dailyAvg));

      return {
        ingredientId: ing.id,
        nama: ing.nama,
        satuan: ing.satuan,
        stokSaatIni: currentStock,
        hasEnoughData: true,
        estimatedDaysRemaining: daysRemaining,
        displayStatus: `cukup ± ${daysRemaining} hari`,
      };
    });
  }

  // ==========================================
  // FR-209: STOK OPNAME VIA HP
  // ==========================================

  /**
   * Memulai sesi opname baru — OWNER & MANAGER only (FR-209 Skenario 1 & 4)
   */
  async createOpnameSession(tenantId: string, userId: string) {
    return this.prisma.stockOpnameSession.create({
      data: {
        tenantId,
        startedById: userId,
        status: OpnameStatus.DRAFT,
      },
    });
  }

  /**
   * Menyimpan isian hitungan fisik draft opname (FR-209 Skenario 1)
   */
  async saveOpnameItems(
    tenantId: string,
    sessionId: string,
    dto: SaveOpnameItemsDto,
  ) {
    const session = await this.prisma.stockOpnameSession.findFirst({
      where: { id: sessionId, tenantId },
    });
    if (!session) throw new NotFoundException('Sesi opname tidak ditemukan');
    if (session.status !== OpnameStatus.DRAFT) {
      throw new BadRequestException('Sesi opname telah selesai dikonfirmasi');
    }

    const ingredients = await this.prisma.ingredient.findMany({
      where: { id: { in: dto.items.map((i) => i.ingredientId) }, tenantId },
    });
    const ingMap = new Map(ingredients.map((i) => [i.id, i]));

    for (const item of dto.items) {
      const ing = ingMap.get(item.ingredientId);
      if (!ing) continue;

      await this.prisma.stockOpnameItem.upsert({
        where: {
          sessionId_ingredientId: {
            sessionId,
            ingredientId: item.ingredientId,
          },
        },
        create: {
          sessionId,
          ingredientId: item.ingredientId,
          systemQty: ing.stok_saat_ini,
          physicalQty: item.physicalQty,
        },
        update: {
          physicalQty: item.physicalQty,
        },
      });
    }

    return { success: true, count: dto.items.length };
  }

  /**
   * Konfirmasi hasil opname dan rekonsiliasi selisih (FR-209 Skenario 2 & 3)
   */
  async confirmOpnameSession(
    tenantId: string,
    sessionId: string,
    userId: string,
  ) {
    const session = await this.prisma.stockOpnameSession.findFirst({
      where: { id: sessionId, tenantId },
      include: {
        items: {
          include: { ingredient: true },
        },
      },
    });
    if (!session) throw new NotFoundException('Sesi opname tidak ditemukan');
    if (session.status !== OpnameStatus.DRAFT) {
      throw new BadRequestException(
        'Sesi opname sudah dikonfirmasi sebelumnya',
      );
    }

    // Peringatan jika ada order penjualan baru sejak opname dimulai (Skenario 3)
    const recentOrdersCount = await this.prisma.order.count({
      where: {
        tenantId,
        createdAt: { gte: session.startedAt },
        status: { in: ['COMPLETED', 'PROCESSING'] },
      },
    });

    const hasConcurrentOrders = recentOrdersCount > 0;

    const discrepancyItems: Array<{
      ingredientId: string;
      nama: string;
      systemQty: number;
      physicalQty: number;
      delta: number;
    }> = [];

    await this.prisma.$transaction(async (tx) => {
      for (const item of session.items) {
        const sysQty = Number(item.systemQty);
        const physQty = Number(item.physicalQty);
        const delta = physQty - sysQty;

        if (delta !== 0) {
          discrepancyItems.push({
            ingredientId: item.ingredientId,
            nama: item.ingredient.nama,
            systemQty: sysQty,
            physicalQty: physQty,
            delta,
          });

          // Update stok fisik aktual
          await tx.ingredient.update({
            where: { id: item.ingredientId },
            data: { stok_saat_ini: physQty },
          });

          // Catat mutasi OPNAME
          await tx.stockMovement.create({
            data: {
              tenantId,
              ingredientId: item.ingredientId,
              tipe: 'OPNAME',
              jumlah: Math.abs(delta),
              referensi_id: session.id,
              catatan: `Selisih Opname: sistem ${sysQty}, fisik ${physQty} (delta ${delta})`,
            },
          });
        }
      }

      await tx.stockOpnameSession.update({
        where: { id: session.id },
        data: {
          status: OpnameStatus.CONFIRMED,
          confirmedAt: new Date(),
        },
      });

      // Catat di AuditLog
      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: 'OPNAME_CONFIRM',
          details: {
            sessionId: session.id,
            discrepancyCount: discrepancyItems.length,
            concurrentOrdersDuringOpname: recentOrdersCount,
          },
        },
      });
    });

    return {
      status: 'CONFIRMED',
      hasConcurrentOrders,
      warning: hasConcurrentOrders
        ? `Terdapat ${recentOrdersCount} transaksi baru saat sesi opname berlangsung.`
        : null,
      discrepancyCount: discrepancyItems.length,
      discrepancies: discrepancyItems,
    };
  }
}
