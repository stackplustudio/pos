import { Test, TestingModule } from '@nestjs/testing';
import { MarginsService } from './margins.service';
import { PrismaService } from '../prisma/prisma.service';

const mockPrisma: any = {
  menuItem: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  menuPriceHistory: {
    create: jest.fn(),
  },
  $transaction: jest.fn((cb) => cb(mockPrisma)),
};

describe('MarginsService', () => {
  let service: MarginsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MarginsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<MarginsService>(MarginsService);
    jest.clearAllMocks();
  });

  describe('getMarginAlerts', () => {
    it('should detect when margin drops below target (FR-210 Skenario 1)', async () => {
      // Menu: Ayam Goreng, harga jual 20.000, target 40% (4000 bps)
      // HPP: 1 ayam * 15.000 = 15.000 -> margin = (20.000 - 15.000)/20.000 = 25% (2500 bps) < 40% -> alert!
      mockPrisma.menuItem.findMany.mockResolvedValue([
        {
          id: 'menu-1',
          nama: 'Ayam Goreng',
          harga_jual: 20000,
          targetMarginBps: 4000,
          recipes: [
            {
              jumlah_takaran: 1,
              ingredient: {
                id: 'ing-1',
                nama: 'Ayam Potong',
                harga_beli_terakhir: 15000,
              },
            },
          ],
        },
      ]);

      const result = await service.getMarginAlerts('t1');
      expect(result.alertsCount).toBe(1);
      expect(result.alerts[0].currentMarginBps).toBe(2500);
      expect(result.alerts[0].isMarginDown).toBe(true);
      // Saran harga: 15.000 / (1 - 0.4) = 25.000
      expect(result.alerts[0].suggestedPrice).toBe(25000);
    });

    it('should calculate suggested price rounded up to nearest Rp500 (FR-210 Skenario 2)', async () => {
      // HPP Rp 12.000, target 40% -> 12000 / 0.6 = 20.000
      mockPrisma.menuItem.findFirst.mockResolvedValue({
        id: 'menu-1',
        nama: 'Nasi Ayam',
        harga_jual: 18000,
        targetMarginBps: 4000,
        recipes: [
          {
            jumlah_takaran: 1,
            ingredient: { harga_beli_terakhir: 12000 },
          },
        ],
      });

      const res = await service.getSuggestedPrice('t1', 'menu-1');
      expect(res.hpp).toBe(12000);
      expect(res.suggestedPrice).toBe(20000);
    });

    it('should skip menus without purchase price and mark HPP incomplete (FR-210 Skenario 3)', async () => {
      mockPrisma.menuItem.findMany.mockResolvedValue([
        {
          id: 'menu-incomplete',
          nama: 'Jus Buah Naga',
          harga_jual: 15000,
          recipes: [
            {
              jumlah_takaran: 1,
              ingredient: {
                id: 'ing-naga',
                nama: 'Buah Naga',
                harga_beli_terakhir: null, // Belum ada harga beli
              },
            },
          ],
        },
      ]);

      const result = await service.getMarginAlerts('t1');
      expect(result.alertsCount).toBe(0);
      expect(result.incompleteHppCount).toBe(1);
      expect(result.incompleteHppMenus[0].nama).toBe('Jus Buah Naga');
    });
  });

  describe('applySuggestedPrice', () => {
    it('should update menu price and record in history', async () => {
      mockPrisma.menuItem.findFirst.mockResolvedValue({
        id: 'menu-1',
        nama: 'Ayam Goreng',
        harga_jual: 20000,
      });
      mockPrisma.menuItem.update.mockResolvedValue({
        id: 'menu-1',
        nama: 'Ayam Goreng',
        harga_jual: 25000,
      });

      const res = await service.applySuggestedPrice('t1', 'user-1', {
        menuItemId: 'menu-1',
        newPrice: 25000,
        reason: 'Penyesuaian target margin 40%',
      });

      expect(res.oldPrice).toBe(20000);
      expect(res.newPrice).toBe(25000);
      expect(mockPrisma.menuPriceHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          oldPrice: 20000,
          newPrice: 25000,
          changedById: 'user-1',
        }),
      });
    });
  });
});
