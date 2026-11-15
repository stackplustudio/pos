import { Test, TestingModule } from '@nestjs/testing';
import { SelfOrderService } from './self-order.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  NotFoundException,
  BadRequestException,
  HttpException,
} from '@nestjs/common';

const mockPrisma: any = {
  tenant: {
    findUnique: jest.fn(),
  },
  table: {
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  menuItem: {
    findMany: jest.fn(),
  },
  order: {
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  orderItem: {
    create: jest.fn(),
  },
  ingredient: {
    update: jest.fn(),
  },
  stockMovement: {
    create: jest.fn(),
  },
  $transaction: jest.fn((callback) => callback(mockPrisma)),
};

describe('SelfOrderService', () => {
  let service: SelfOrderService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SelfOrderService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<SelfOrderService>(SelfOrderService);
    jest.clearAllMocks();
  });

  describe('getTableAndMenu', () => {
    it('should return menu with availability status (FR-206 Skenario 1)', async () => {
      mockPrisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        nama_bisnis: 'Kopi Kenangan',
        slug: 'kopi-kenangan',
        pajak_persen: 10,
      });

      mockPrisma.table.findFirst.mockResolvedValue({
        id: 'tbl-5',
        nomor_meja: '5',
        area: 'Indoor',
        status: 'KOSONG',
      });

      // Item 1: Es Kopi (stock cukup)
      // Item 2: Es Teh (stock habis 0 -> 86'd)
      mockPrisma.menuItem.findMany.mockResolvedValue([
        {
          id: 'm1',
          nama: 'Es Kopi',
          deskripsi: 'Kopi susu enak',
          harga_jual: 18000,
          kategori: { nama_kategori: 'Coffee' },
          recipes: [
            {
              jumlah_takaran: 1,
              ingredient: { id: 'ing1', nama: 'Kopi', stok_saat_ini: 50 },
            },
          ],
        },
        {
          id: 'm2',
          nama: 'Es Teh',
          deskripsi: 'Teh manis dingin',
          harga_jual: 8000,
          kategori: { nama_kategori: 'Tea' },
          recipes: [
            {
              jumlah_takaran: 1,
              ingredient: { id: 'ing2', nama: 'Teh', stok_saat_ini: 0 }, // Habis
            },
          ],
        },
      ]);

      const result = await service.getTableAndMenu('kopi-kenangan', 'token-5');
      expect(result.table.nomorMeja).toBe('5');
      expect(result.menus).toHaveLength(2);
      expect(result.menus[0].isAvailable).toBe(true);
      expect(result.menus[1].isAvailable).toBe(false); // 86'd
    });

    it('should throw NotFoundException if table token is invalid', async () => {
      mockPrisma.tenant.findUnique.mockResolvedValue({ id: 't1' });
      mockPrisma.table.findFirst.mockResolvedValue(null);

      await expect(
        service.getTableAndMenu('kopi-kenangan', 'invalid-token'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('createSelfOrder', () => {
    it('should recalculate price on server and cut ingredient stock (FR-206 Skenario 2)', async () => {
      mockPrisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        slug: 'kopi-kenangan',
        pajak_persen: 10,
      });

      mockPrisma.table.findFirst.mockResolvedValue({
        id: 'tbl-5',
        nomor_meja: '5',
      });

      mockPrisma.menuItem.findMany.mockResolvedValue([
        {
          id: 'm1',
          nama: 'Es Kopi',
          harga_jual: 20000, // Server price
          recipes: [
            {
              ingredientId: 'ing1',
              jumlah_takaran: 10,
              ingredient: { id: 'ing1', stok_saat_ini: 100 },
            },
          ],
        },
      ]);

      mockPrisma.order.create.mockResolvedValue({
        id: 'ord-123',
        status: 'NEW',
      });

      const result = await service.createSelfOrder('kopi-kenangan', 'token-5', {
        paymentMethod: 'CASHIER',
        customerName: 'Budi',
        items: [{ menuItemId: 'm1', qty: 2 }],
      });

      // Subtotal = 20.000 * 2 = 40.000. Pajak 10% = 4.000. Total = 44.000
      expect(result.subtotal).toBe(40000);
      expect(result.pajak).toBe(4000);
      expect(result.total).toBe(44000);
      expect(mockPrisma.ingredient.update).toHaveBeenCalledWith({
        where: { id: 'ing1' },
        data: { stok_saat_ini: { decrement: 20 } },
      });
      expect(mockPrisma.table.update).toHaveBeenCalledWith({
        where: { id: 'tbl-5' },
        data: { status: 'TERISI' },
      });
    });

    it('should throw BadRequestException if ingredient stock is insufficient', async () => {
      mockPrisma.tenant.findUnique.mockResolvedValue({ id: 't1' });
      mockPrisma.table.findFirst.mockResolvedValue({
        id: 'tbl-5',
        nomor_meja: '5',
      });

      mockPrisma.menuItem.findMany.mockResolvedValue([
        {
          id: 'm1',
          nama: 'Es Kopi',
          harga_jual: 20000,
          recipes: [
            {
              ingredientId: 'ing1',
              jumlah_takaran: 50,
              ingredient: { id: 'ing1', stok_saat_ini: 20 }, // Butuh 50, sisa 20
            },
          ],
        },
      ]);

      await expect(
        service.createSelfOrder('kopi-kenangan', 'token-5', {
          paymentMethod: 'CASHIER',
          items: [{ menuItemId: 'm1', qty: 1 }],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw 429 when rate limit exceeds 10 orders in 10 minutes (FR-206 Skenario 4)', async () => {
      mockPrisma.tenant.findUnique.mockResolvedValue({ id: 't1' });
      mockPrisma.table.findFirst.mockResolvedValue({
        id: 'tbl-5',
        nomor_meja: '5',
      });
      mockPrisma.menuItem.findMany.mockResolvedValue([
        { id: 'm1', harga_jual: 10000, recipes: [] },
      ]);
      mockPrisma.order.create.mockResolvedValue({ id: 'ord-1' });

      const token = 'table-spammer-token';
      // Kirim 10 order
      for (let i = 0; i < 10; i++) {
        await service.createSelfOrder('kopi-kenangan', token, {
          paymentMethod: 'CASHIER',
          items: [{ menuItemId: 'm1', qty: 1 }],
        });
      }

      // Order ke-11 harus melempar 429
      await expect(
        service.createSelfOrder('kopi-kenangan', token, {
          paymentMethod: 'CASHIER',
          items: [{ menuItemId: 'm1', qty: 1 }],
        }),
      ).rejects.toThrow(HttpException);
    });
  });

  describe('handleQrisWebhook', () => {
    it('should mark order as PROCESSING on settlement (FR-206 Skenario 3)', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({
        id: 'ord-123',
        status: 'NEW',
      });
      mockPrisma.order.update.mockResolvedValue({
        id: 'ord-123',
        status: 'PROCESSING',
      });

      const res = await service.handleQrisWebhook({
        orderId: 'ord-123',
        transactionStatus: 'settlement',
        signature: 'valid-sig',
      });

      expect(res.status).toBe('SUCCESS');
      expect(mockPrisma.order.update).toHaveBeenCalledWith({
        where: { id: 'ord-123' },
        data: { status: 'PROCESSING', metode_bayar: 'QRIS' },
      });
    });

    it('should be idempotent if order already processed', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({
        id: 'ord-123',
        status: 'PROCESSING', // Already paid
      });

      const res = await service.handleQrisWebhook({
        orderId: 'ord-123',
        transactionStatus: 'settlement',
        signature: 'valid-sig',
      });

      expect(res.status).toBe('ALREADY_PROCESSED');
      expect(mockPrisma.order.update).not.toHaveBeenCalled();
    });
  });
});
