import { Test, TestingModule } from '@nestjs/testing';
import { ChannelsService } from './channels.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';
import { OrderChannel } from '@prisma/client';

const mockPrisma = {
  channelConfig: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    upsert: jest.fn(),
    delete: jest.fn(),
  },
  channelPrice: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    upsert: jest.fn(),
  },
  menuItem: {
    findFirst: jest.fn(),
  },
  order: {
    findMany: jest.fn(),
  },
};

describe('ChannelsService', () => {
  let service: ChannelsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChannelsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<ChannelsService>(ChannelsService);
    jest.clearAllMocks();
  });

  describe('calculateCommission', () => {
    it('should calculate commission of 20% (2000 bps) correctly (FR-204)', () => {
      // PRD FR-204: harga Kopi Susu 22.000, komisi 20% (2000 bps)
      // commissionAmount = 22000 × 2000 / 10000 = 4400
      // netRevenue = 22000 - 4400 = 17600
      const result = service.calculateCommission(22000, 2000);
      expect(result.commissionAmount).toBe(4400);
      expect(result.netRevenue).toBe(17600);
    });

    it('should calculate commission of 15% (1500 bps)', () => {
      const result = service.calculateCommission(50000, 1500);
      expect(result.commissionAmount).toBe(7500);
      expect(result.netRevenue).toBe(42500);
    });

    it('should return 0 commission for DIRECT (0 bps)', () => {
      const result = service.calculateCommission(25000, 0);
      expect(result.commissionAmount).toBe(0);
      expect(result.netRevenue).toBe(25000);
    });
  });

  describe('upsertConfig', () => {
    it('should create or update channel config', async () => {
      const config = {
        tenantId: 't1',
        channel: OrderChannel.GOFOOD,
        commissionBps: 2000,
        isActive: true,
      };
      mockPrisma.channelConfig.upsert.mockResolvedValue(config);
      const result = await service.upsertConfig('t1', {
        channel: OrderChannel.GOFOOD,
        commissionBps: 2000,
      });
      expect(result.commissionBps).toBe(2000);
    });
  });

  describe('deleteConfig', () => {
    it('should delete existing config', async () => {
      mockPrisma.channelConfig.findUnique.mockResolvedValue({ id: 'cfg1' });
      mockPrisma.channelConfig.delete.mockResolvedValue({ id: 'cfg1' });
      await expect(
        service.deleteConfig('t1', OrderChannel.GOFOOD),
      ).resolves.toBeDefined();
    });

    it('should throw NotFoundException if config not found', async () => {
      mockPrisma.channelConfig.findUnique.mockResolvedValue(null);
      await expect(
        service.deleteConfig('t1', OrderChannel.GRABFOOD),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('upsertChannelPrice', () => {
    it('should set channel-specific price for a menu item', async () => {
      mockPrisma.menuItem.findFirst.mockResolvedValue({
        id: 'menu1',
        harga_jual: 18000,
      });
      mockPrisma.channelPrice.upsert.mockResolvedValue({
        tenantId: 't1',
        channel: OrderChannel.GOFOOD,
        menuItemId: 'menu1',
        price: 22000,
      });
      const result = await service.upsertChannelPrice('t1', {
        channel: OrderChannel.GOFOOD,
        menuItemId: 'menu1',
        price: 22000,
      });
      expect(result.price).toBe(22000);
    });

    it('should throw NotFoundException if menu item not in tenant', async () => {
      mockPrisma.menuItem.findFirst.mockResolvedValue(null);
      await expect(
        service.upsertChannelPrice('t1', {
          channel: OrderChannel.GOFOOD,
          menuItemId: 'other',
          price: 22000,
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getEffectivePrice', () => {
    it('should return channel price when available', async () => {
      mockPrisma.channelPrice.findUnique.mockResolvedValue({ price: 22000 });
      const price = await service.getEffectivePrice(
        't1',
        'menu1',
        OrderChannel.GOFOOD,
      );
      expect(price).toBe(22000);
    });

    it('should fallback to base price when no channel price set', async () => {
      mockPrisma.channelPrice.findUnique.mockResolvedValue(null);
      mockPrisma.menuItem.findFirst.mockResolvedValue({ harga_jual: 18000 });
      const price = await service.getEffectivePrice(
        't1',
        'menu1',
        OrderChannel.GOFOOD,
      );
      expect(price).toBe(18000);
    });

    it('should return base price directly for DIRECT channel', async () => {
      mockPrisma.menuItem.findFirst.mockResolvedValue({ harga_jual: 18000 });
      const price = await service.getEffectivePrice(
        't1',
        'menu1',
        OrderChannel.DIRECT,
      );
      expect(price).toBe(18000);
      expect(mockPrisma.channelPrice.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('findAllConfigs', () => {
    it('should return all configs for tenant', async () => {
      mockPrisma.channelConfig.findMany.mockResolvedValue([
        { id: 'cfg1', channel: OrderChannel.GOFOOD, commissionBps: 2000 },
      ]);
      const result = await service.findAllConfigs('t1');
      expect(result).toHaveLength(1);
      expect(result[0].channel).toBe(OrderChannel.GOFOOD);
    });
  });

  describe('findPricesForChannel', () => {
    it('should return prices for specified channel', async () => {
      mockPrisma.channelPrice.findMany.mockResolvedValue([
        {
          id: 'cp1',
          channel: OrderChannel.GOFOOD,
          price: 22000,
          menuItem: { id: 'm1', nama: 'Kopi', harga_jual: 18000 },
        },
      ]);
      const result = await service.findPricesForChannel(
        't1',
        OrderChannel.GOFOOD,
      );
      expect(result).toHaveLength(1);
      expect(result[0].price).toBe(22000);
    });
  });

  describe('getChannelReport', () => {
    it('should aggregate revenue, commission, and hpp per channel', async () => {
      mockPrisma.order.findMany.mockResolvedValue([
        {
          channel: OrderChannel.GOFOOD,
          total: 44000,
          commissionAmount: 8800,
          orderItems: [
            {
              qty: 2,
              menuItem: {
                recipes: [
                  {
                    jumlah_takaran: 10,
                    ingredient: { harga_beli_terakhir: 500 },
                  },
                ],
              },
            },
          ],
        },
      ]);

      const report = await service.getChannelReport(
        't1',
        '2026-12-01',
        '2026-12-31',
      );
      expect(report).toHaveLength(1);
      expect(report[0].channel).toBe(OrderChannel.GOFOOD);
      expect(report[0].omzet).toBe(44000);
      expect(report[0].komisi).toBe(8800);
      expect(report[0].hpp).toBe(10000); // 500 * 10 * 2 = 10000
      expect(report[0].labaBersih).toBe(44000 - 8800 - 10000);
      expect(report[0].jumlahOrder).toBe(1);
    });
  });
});
