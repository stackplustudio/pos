import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrderChannel } from '@prisma/client';

@Injectable()
export class ChannelsService {
  constructor(private readonly prisma: PrismaService) {}

  // ===== Channel Config =====

  async findAllConfigs(tenantId: string) {
    return this.prisma.channelConfig.findMany({
      where: { tenantId },
      orderBy: { channel: 'asc' },
    });
  }

  async upsertConfig(
    tenantId: string,
    dto: { channel: OrderChannel; commissionBps: number; isActive?: boolean },
  ) {
    return this.prisma.channelConfig.upsert({
      where: { tenantId_channel: { tenantId, channel: dto.channel } },
      update: {
        commissionBps: dto.commissionBps,
        isActive: dto.isActive ?? true,
      },
      create: {
        tenantId,
        channel: dto.channel,
        commissionBps: dto.commissionBps,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async deleteConfig(tenantId: string, channel: OrderChannel) {
    const cfg = await this.prisma.channelConfig.findUnique({
      where: { tenantId_channel: { tenantId, channel } },
    });
    if (!cfg)
      throw new NotFoundException(`Channel config ${channel} tidak ditemukan`);
    return this.prisma.channelConfig.delete({
      where: { tenantId_channel: { tenantId, channel } },
    });
  }

  // ===== Channel Prices (harga khusus per menu per channel) =====

  async findPricesForChannel(tenantId: string, channel: OrderChannel) {
    return this.prisma.channelPrice.findMany({
      where: { tenantId, channel },
      include: {
        menuItem: { select: { id: true, nama: true, harga_jual: true } },
      },
    });
  }

  async upsertChannelPrice(
    tenantId: string,
    dto: { channel: OrderChannel; menuItemId: string; price: number },
  ) {
    // Pastikan menuItem milik tenant ini
    const menuItem = await this.prisma.menuItem.findFirst({
      where: { id: dto.menuItemId, tenantId },
    });
    if (!menuItem) throw new NotFoundException('Menu item tidak ditemukan');

    return this.prisma.channelPrice.upsert({
      where: {
        tenantId_channel_menuItemId: {
          tenantId,
          channel: dto.channel,
          menuItemId: dto.menuItemId,
        },
      },
      update: { price: dto.price },
      create: {
        tenantId,
        channel: dto.channel,
        menuItemId: dto.menuItemId,
        price: dto.price,
      },
    });
  }

  /**
   * Hitung komisi order channel (FR-204 Skenario 1)
   * commissionAmount = subtotal × commissionBps / 10000
   * Net revenue = subtotal - commissionAmount
   */
  calculateCommission(
    subtotal: number,
    commissionBps: number,
  ): {
    commissionAmount: number;
    netRevenue: number;
  } {
    const commissionAmount = Math.round((subtotal * commissionBps) / 10000);
    return {
      commissionAmount,
      netRevenue: subtotal - commissionAmount,
    };
  }

  /**
   * Laporan per channel (FR-204 Skenario 3)
   */
  async getChannelReport(tenantId: string, startDate: string, endDate: string) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const orders = await this.prisma.order.findMany({
      where: {
        tenantId,
        status: 'COMPLETED',
        createdAt: { gte: start, lte: end },
        channel: { not: OrderChannel.DIRECT },
      },
      select: {
        channel: true,
        total: true,
        commissionAmount: true,
        orderItems: {
          select: {
            qty: true,
            menuItem: {
              select: {
                recipes: {
                  select: {
                    jumlah_takaran: true,
                    ingredient: { select: { harga_beli_terakhir: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    const channelMap = new Map<
      string,
      { revenue: number; commission: number; hpp: number; count: number }
    >();

    for (const order of orders) {
      const ch = order.channel as string;
      if (!channelMap.has(ch)) {
        channelMap.set(ch, { revenue: 0, commission: 0, hpp: 0, count: 0 });
      }
      const entry = channelMap.get(ch)!;
      entry.revenue += order.total || 0;
      entry.commission += order.commissionAmount || 0;
      entry.count++;

      for (const item of order.orderItems) {
        for (const recipe of item.menuItem.recipes) {
          const hargaBeli = recipe.ingredient.harga_beli_terakhir || 0;
          entry.hpp += hargaBeli * recipe.jumlah_takaran * item.qty;
        }
      }
    }

    return Array.from(channelMap.entries()).map(([channel, stats]) => ({
      channel,
      omzet: stats.revenue,
      komisi: stats.commission,
      hpp: stats.hpp,
      labaBersih: stats.revenue - stats.commission - stats.hpp,
      jumlahOrder: stats.count,
    }));
  }

  async getEffectivePrice(
    tenantId: string,
    menuItemId: string,
    channel: OrderChannel,
  ): Promise<number> {
    if (channel === OrderChannel.DIRECT) {
      const item = await this.prisma.menuItem.findFirst({
        where: { id: menuItemId, tenantId },
        select: { harga_jual: true },
      });
      return item?.harga_jual ?? 0;
    }

    const channelPrice = await this.prisma.channelPrice.findUnique({
      where: { tenantId_channel_menuItemId: { tenantId, channel, menuItemId } },
    });

    if (channelPrice) return channelPrice.price;

    const item = await this.prisma.menuItem.findFirst({
      where: { id: menuItemId, tenantId },
      select: { harga_jual: true },
    });
    return item?.harga_jual ?? 0;
  }
}
