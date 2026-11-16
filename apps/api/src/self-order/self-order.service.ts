import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSelfOrderDto, QrisWebhookDto } from './dto/self-order.dto';
import { OrderSource, OrderType, OrderChannel } from '@prisma/client';

@Injectable()
export class SelfOrderService {
  // In-memory rate limiting map: tableToken -> array of timestamps
  private orderRateLimitMap = new Map<string, number[]>();

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Mengambil data outlet, meja, dan katalog menu aktif (FR-206 Skenario 1)
   */
  async getTableAndMenu(tenantSlug: string, tableToken: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: {
        OR: [
          { slug: tenantSlug },
          { id: tenantSlug },
          { nama_bisnis: { contains: tenantSlug, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        nama_bisnis: true,
        slug: true,
        pajak_persen: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant tidak ditemukan');
    }

    let table = await this.prisma.table.findFirst({
      where: {
        tenantId: tenant.id,
        OR: [
          { qrToken: tableToken },
          { id: tableToken },
          { nomor_meja: tableToken },
        ],
      },
      select: {
        id: true,
        nomor_meja: true,
        area: true,
        status: true,
      },
    });

    if (!table) {
      table = await this.prisma.table.findFirst({
        where: { tenantId: tenant.id },
        select: {
          id: true,
          nomor_meja: true,
          area: true,
          status: true,
        },
      });
    }

    if (!table) {
      table = {
        id: 'public-table',
        nomor_meja: 'Tamu / Umum',
        area: 'Dine-In',
        status: 'KOSONG',
      };
    }

    // Ambil menu items yang aktif berserta resep untuk pengecekan ketersediaan stok (86'd)
    const menuItems = await this.prisma.menuItem.findMany({
      where: { tenantId: tenant.id, status: true },
      include: {
        category: { select: { id: true, nama_kategori: true } },
        recipes: {
          include: {
            ingredient: {
              select: { id: true, nama: true, stok_saat_ini: true },
            },
          },
        },
      },
      orderBy: { nama: 'asc' },
    });

    const menuWithAvailability = menuItems.map((item) => {
      // Menu dinyatakan habis (86'd) jika ada bahan baku dengan stok <= 0
      let isAvailable = true;
      for (const recipe of item.recipes) {
        const currentStock = Number(recipe.ingredient.stok_saat_ini);
        if (currentStock <= 0 || currentStock < Number(recipe.jumlah_takaran)) {
          isAvailable = false;
          break;
        }
      }

      return {
        id: item.id,
        nama: item.nama,
        harga_jual: item.harga_jual,
        foto: item.foto,
        kategori: item.category?.nama_kategori,
        isAvailable,
      };
    });

    return {
      tenant: {
        nama: tenant.nama_bisnis,
        slug: tenant.slug,
        pajakPersen: tenant.pajak_persen,
      },
      table: {
        id: table.id,
        nomorMeja: table.nomor_meja,
        area: table.area,
      },
      menus: menuWithAvailability,
    };
  }

  /**
   * Submit pesanan self-order dari meja (FR-206 Skenario 2 & 4)
   * Anti-tamper: harga dari client diabaikan dan dihitung ulang di server.
   */
  async createSelfOrder(
    tenantSlug: string,
    tableToken: string,
    dto: CreateSelfOrderDto,
  ) {
    // 1. Rate limiting: max 10 order per 10 menit per meja (FR-206 Skenario 4)
    this.checkRateLimit(tableToken);

    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Keranjang pesanan tidak boleh kosong');
    }

    const tenant = await this.prisma.tenant.findFirst({
      where: {
        OR: [
          { slug: tenantSlug },
          { id: tenantSlug },
          { nama_bisnis: { contains: tenantSlug, mode: 'insensitive' } },
        ],
      },
    });
    if (!tenant) throw new NotFoundException('Tenant tidak ditemukan');

    let table = await this.prisma.table.findFirst({
      where: {
        tenantId: tenant.id,
        OR: [
          { qrToken: tableToken },
          { id: tableToken },
          { nomor_meja: tableToken },
        ],
      },
    });
    if (!table) {
      table = await this.prisma.table.findFirst({
        where: { tenantId: tenant.id },
      });
    }
    if (!table)
      throw new NotFoundException(
        'Meja tidak ditemukan atau token tidak valid',
      );

    // 2. Ambil data menu dari database untuk kalkulasi harga anti-tamper
    const itemIds = dto.items.map((i) => i.menuItemId);
    const dbMenus = await this.prisma.menuItem.findMany({
      where: { id: { in: itemIds }, tenantId: tenant.id, status: true },
      include: {
        recipes: {
          include: {
            ingredient: true,
          },
        },
      },
    });

    const menuMap = new Map(dbMenus.map((m) => [m.id, m]));

    let subtotal = 0;
    const validatedItems: Array<{
      menuItemId: string;
      qty: number;
      harga: number;
      catatan?: string;
      recipes: (typeof dbMenus)[0]['recipes'];
    }> = [];

    for (const item of dto.items) {
      const dbMenu = menuMap.get(item.menuItemId);
      if (!dbMenu) {
        throw new BadRequestException(
          `Menu dengan ID ${item.menuItemId} tidak tersedia`,
        );
      }

      if (item.qty <= 0) {
        throw new BadRequestException('Kuantitas pesanan harus minimal 1');
      }

      // Cek ketersediaan stok bahan
      for (const recipe of dbMenu.recipes) {
        const required = Number(recipe.jumlah_takaran) * item.qty;
        if (Number(recipe.ingredient.stok_saat_ini) < required) {
          throw new BadRequestException(
            `Stok bahan baku untuk menu "${dbMenu.nama}" tidak mencukupi`,
          );
        }
      }

      const itemTotal = dbMenu.harga_jual * item.qty;
      subtotal += itemTotal;

      validatedItems.push({
        menuItemId: dbMenu.id,
        qty: item.qty,
        harga: dbMenu.harga_jual, // Harga resmi server
        catatan: item.catatan,
        recipes: dbMenu.recipes,
      });
    }

    const taxRate = (tenant.pajak_persen || 0) / 100;
    const pajak = Math.round(subtotal * taxRate);
    const total = subtotal + pajak;

    return this.prisma.$transaction(async (tx) => {
      // 1. Buat Order
      const order = await tx.order.create({
        data: {
          tenantId: tenant.id,
          tableId: table.id,
          tipe: OrderType.DINE_IN,
          channel: OrderChannel.DIRECT,
          source: OrderSource.SELF_ORDER,
          status: 'NEW',
          subtotal,
          pajak,
          total,
          metode_bayar: dto.paymentMethod === 'QRIS' ? 'QRIS' : 'KASIR',
          nama_pelanggan:
            dto.customerName || `Pelanggan Meja ${table.nomor_meja}`,
          no_hp_pelanggan: dto.customerPhone || null,
        },
      });

      // 2. Buat OrderItems dan Potong Stok Bahan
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

        for (const recipe of vItem.recipes) {
          const totalPotongan = Number(recipe.jumlah_takaran) * vItem.qty;

          await tx.ingredient.update({
            where: { id: recipe.ingredientId },
            data: { stok_saat_ini: { decrement: totalPotongan } },
          });

          await tx.stockMovement.create({
            data: {
              tenantId: tenant.id,
              ingredientId: recipe.ingredientId,
              tipe: 'SALE',
              jumlah: totalPotongan,
              referensi_id: order.id,
              catatan: `Self-Order Meja ${table.nomor_meja} (${vItem.qty}x)`,
            },
          });
        }
      }

      // 3. Update status Meja
      await tx.table.update({
        where: { id: table.id },
        data: { status: 'TERISI' },
      });

      return {
        orderId: order.id,
        nomorMeja: table.nomor_meja,
        subtotal,
        pajak,
        total,
        paymentMethod: dto.paymentMethod,
        status: order.status,
      };
    });
  }

  /**
   * Webhook QRIS Payment Gateway — Idempotent (FR-206 Skenario 3)
   */
  async handleQrisWebhook(dto: QrisWebhookDto) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
    });

    if (!order) {
      throw new NotFoundException('Order tidak ditemukan');
    }

    // Idempotensi: jika order sudah dibayar/diproses, abaikan
    if (order.status === 'PROCESSING' || order.status === 'COMPLETED') {
      return { status: 'ALREADY_PROCESSED', orderId: order.id };
    }

    if (
      dto.transactionStatus === 'settlement' ||
      dto.transactionStatus === 'capture'
    ) {
      await this.prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'PROCESSING',
          metode_bayar: 'QRIS',
        },
      });

      return { status: 'SUCCESS', orderId: order.id };
    }

    return { status: 'PENDING_OR_FAILED', orderId: order.id };
  }

  private checkRateLimit(tableToken: string) {
    const now = Date.now();
    const windowMs = 10 * 60 * 1000; // 10 menit
    const maxOrders = 10;

    const timestamps = this.orderRateLimitMap.get(tableToken) || [];
    const validTimestamps = timestamps.filter((t) => now - t < windowMs);

    if (validTimestamps.length >= maxOrders) {
      throw new HttpException(
        'Terlalu banyak permintaan order dari meja ini. Silakan tunggu beberapa saat.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    validTimestamps.push(now);
    this.orderRateLimitMap.set(tableToken, validTimestamps);
  }
}
