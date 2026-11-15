import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePreOrderDto,
  FulfillPreOrderDto,
  CancelPreOrderDto,
} from './dto/pre-orders.dto';
import {
  OrderStatus,
  OrderType,
  OrderChannel,
  OrderSource,
  Role,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class PreOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Membuat Pre-Order baru dengan DP (FR-212 Skenario 1)
   * Catatan penting: Stok bahan BELUM dipotong pada tahap ini.
   */
  async createPreOrder(
    tenantId: string,
    kasirId: string,
    dto: CreatePreOrderDto,
  ) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Item pesanan tidak boleh kosong');
    }

    if (!dto.customerName || !dto.customerPhone) {
      throw new BadRequestException('Nama dan nomor HP pelanggan wajib diisi');
    }

    const pickupDate = new Date(dto.pickupAt);
    if (isNaN(pickupDate.getTime())) {
      throw new BadRequestException(
        'Format tanggal/jam pengambilan tidak valid',
      );
    }

    const menuIds = dto.items.map((i) => i.menuItemId);
    const dbMenus = await this.prisma.menuItem.findMany({
      where: { id: { in: menuIds }, tenantId, status: true },
    });
    const menuMap = new Map(dbMenus.map((m) => [m.id, m]));

    let subtotal = 0;
    const validatedItems: Array<{
      menuItemId: string;
      qty: number;
      harga: number;
      catatan?: string;
    }> = [];

    for (const item of dto.items) {
      const dbMenu = menuMap.get(item.menuItemId);
      if (!dbMenu) {
        throw new BadRequestException(
          `Menu ID ${item.menuItemId} tidak ditemukan`,
        );
      }
      subtotal += dbMenu.harga_jual * item.qty;
      validatedItems.push({
        menuItemId: dbMenu.id,
        qty: item.qty,
        harga: dbMenu.harga_jual,
        catatan: item.catatan,
      });
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    const taxRate = (tenant?.pajak_persen || 0) / 100;
    const pajak = Math.round(subtotal * taxRate);
    const total = subtotal + pajak;

    if (dto.dpAmount > total) {
      throw new BadRequestException(
        'Nominal DP tidak boleh melebihi total pesanan',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Buat Order berstatus PREORDER
      const order = await tx.order.create({
        data: {
          tenantId,
          kasirId,
          tipe: OrderType.TAKEAWAY,
          channel: OrderChannel.DIRECT,
          source: OrderSource.POS,
          status: OrderStatus.PREORDER,
          subtotal,
          pajak,
          total,
          metode_bayar: dto.paymentMethod,
          nama_pelanggan: dto.customerName,
          no_hp_pelanggan: dto.customerPhone,
          pickupAt: pickupDate,
        },
      });

      // 2. Buat OrderItems (stok bahan sengaja TIDAK dipotong sekarang)
      for (const vItem of validatedItems) {
        await tx.orderItem.create({
          data: {
            orderId: order.id,
            menuItemId: vItem.menuItemId,
            qty: vItem.qty,
            harga: vItem.harga,
            catatan: vItem.catatan,
          },
        });
      }

      // 3. Jika DP dibayar tunai, catat penerimaan kas pada shift aktif
      if (dto.paymentMethod === 'TUNAI' && dto.dpAmount > 0) {
        const activeShift = await tx.shift.findFirst({
          where: { tenantId, kasirId, waktu_tutup: null },
          orderBy: { waktu_buka: 'desc' },
        });

        if (activeShift) {
          await tx.shift.update({
            where: { id: activeShift.id },
            data: { kas_sistem: { increment: dto.dpAmount } },
          });
        }
      }

      return {
        orderId: order.id,
        status: order.status,
        pickupAt: order.pickupAt,
        total,
        dpAmount: dto.dpAmount,
        sisaTagihan: total - dto.dpAmount,
      };
    });
  }

  /**
   * Menampilkan daftar pre-order urut tanggal ambil (FR-212 Skenario 1)
   */
  async listPreOrders(tenantId: string) {
    return this.prisma.order.findMany({
      where: {
        tenantId,
        status: OrderStatus.PREORDER,
      },
      include: {
        orderItems: {
          include: { menuItem: { select: { nama: true } } },
        },
      },
      orderBy: { pickupAt: 'asc' },
    });
  }

  /**
   * Pelunasan Pre-order & Eksekusi Pemotongan Stok (FR-212 Skenario 2)
   */
  async fulfillPreOrder(
    tenantId: string,
    kasirId: string,
    id: string,
    dto: FulfillPreOrderDto,
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
      include: {
        orderItems: {
          include: {
            menuItem: {
              include: {
                recipes: true,
              },
            },
          },
        },
      },
    });

    if (!order) throw new NotFoundException('Data Pre-order tidak ditemukan');
    if (order.status !== OrderStatus.PREORDER) {
      throw new BadRequestException(
        'Hanya order berstatus PREORDER yang dapat dilunasi',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Potong stok bahan baku sesuai formula resep (Skenario 2)
      for (const item of order.orderItems) {
        for (const recipe of item.menuItem.recipes) {
          const totalUsage = Number(recipe.jumlah_takaran) * item.qty;

          await tx.ingredient.update({
            where: { id: recipe.ingredientId },
            data: { stok_saat_ini: { decrement: totalUsage } },
          });

          await tx.stockMovement.create({
            data: {
              tenantId,
              ingredientId: recipe.ingredientId,
              tipe: 'SALE',
              jumlah: totalUsage,
              referensi_id: order.id,
              catatan: `Pelunasan Pre-order #${order.id.slice(-6)}: ${item.menuItem.nama} (${item.qty}x)`,
            },
          });
        }
      }

      // 2. Ubah status order menjadi COMPLETED
      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.COMPLETED,
          metode_bayar: dto.paymentMethod,
        },
      });

      // 3. Masukkan sisa pelunasan tunai ke kas laci shift
      if (dto.paymentMethod === 'TUNAI' && dto.finalPaidAmount > 0) {
        const activeShift = await tx.shift.findFirst({
          where: { tenantId, kasirId, waktu_tutup: null },
          orderBy: { waktu_buka: 'desc' },
        });

        if (activeShift) {
          await tx.shift.update({
            where: { id: activeShift.id },
            data: { kas_sistem: { increment: dto.finalPaidAmount } },
          });
        }
      }

      return {
        orderId: updatedOrder.id,
        status: updatedOrder.status,
        finalPaid: dto.finalPaidAmount,
      };
    });
  }

  /**
   * Menghitung total kebutuhan bahan 7 hari ke depan (FR-212 Skenario 3)
   */
  async getMaterialNeeds(tenantId: string) {
    const now = new Date();
    const next7Days = new Date();
    next7Days.setDate(next7Days.getDate() + 7);

    const preorders = await this.prisma.order.findMany({
      where: {
        tenantId,
        status: OrderStatus.PREORDER,
        pickupAt: { gte: now, lte: next7Days },
      },
      include: {
        orderItems: {
          include: {
            menuItem: {
              include: {
                recipes: {
                  include: { ingredient: true },
                },
              },
            },
          },
        },
      },
    });

    const needsMap = new Map<
      string,
      {
        ingredientId: string;
        nama: string;
        satuan: string;
        stokSaatIni: number;
        requiredQty: number;
      }
    >();

    for (const po of preorders) {
      for (const item of po.orderItems) {
        for (const r of item.menuItem.recipes) {
          const ing = r.ingredient;
          const needed = Number(r.jumlah_takaran) * item.qty;

          if (!needsMap.has(ing.id)) {
            needsMap.set(ing.id, {
              ingredientId: ing.id,
              nama: ing.nama,
              satuan: ing.satuan,
              stokSaatIni: Number(ing.stok_saat_ini),
              requiredQty: 0,
            });
          }

          needsMap.get(ing.id)!.requiredQty += needed;
        }
      }
    }

    return Array.from(needsMap.values()).map((n) => ({
      ...n,
      isShortage: n.stokSaatIni < n.requiredQty,
      shortageAmount: Math.max(0, n.requiredQty - n.stokSaatIni),
    }));
  }

  /**
   * Pembatalan Pre-order (DP hangus atau refund butuh PIN) (FR-212 Skenario 4)
   */
  async cancelPreOrder(
    tenantId: string,
    userId: string,
    id: string,
    dto: CancelPreOrderDto,
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
    });
    if (!order) throw new NotFoundException('Data Pre-order tidak ditemukan');
    if (order.status !== OrderStatus.PREORDER) {
      throw new BadRequestException(
        'Hanya order berstatus PREORDER yang dapat dibatalkan',
      );
    }

    let approverId: string | null = null;

    // Jika DP dikembalikan (refund), butuh approval PIN Manager/Owner (FR-212 Skenario 4)
    if (dto.refundDp) {
      if (!dto.approverPin) {
        throw new ForbiddenException(
          'Pengembalian (refund) DP memerlukan approval PIN Manager/Owner',
        );
      }

      const managers = await this.prisma.user.findMany({
        where: {
          tenantId,
          role: { in: [Role.OWNER, Role.MANAGER] },
          approvalPinHash: { not: null },
        },
      });

      let pinValid = false;
      for (const m of managers) {
        if (
          m.approvalPinHash &&
          (await bcrypt.compare(dto.approverPin, m.approvalPinHash))
        ) {
          pinValid = true;
          approverId = m.id;
          break;
        }
      }

      if (!pinValid) {
        throw new ForbiddenException('PIN approval Manager/Owner tidak valid');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const cancelledOrder = await tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.CANCELLED },
      });

      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          approverId,
          action: 'CANCEL_PREORDER',
          details: {
            orderId: order.id,
            refundDp: dto.refundDp,
            reason: dto.reason || 'Dibatalkan pelanggan',
          },
        },
      });

      return {
        orderId: cancelledOrder.id,
        status: cancelledOrder.status,
        refundDp: dto.refundDp,
      };
    });
  }
}
