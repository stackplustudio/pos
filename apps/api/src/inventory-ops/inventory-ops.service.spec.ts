import { Test, TestingModule } from '@nestjs/testing';
import { InventoryOpsService } from './inventory-ops.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { ListStatus, OpnameStatus } from '@prisma/client';

const mockPrisma: any = {
  ingredient: {
    findMany: jest.fn(),
    update: jest.fn(),
  },
  supplier: {
    findFirst: jest.fn(),
  },
  purchaseList: {
    create: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  purchaseListItem: {
    create: jest.fn(),
    findMany: jest.fn(),
  },
  stockMovement: {
    create: jest.fn(),
    findMany: jest.fn(),
  },
  order: {
    findMany: jest.fn(),
    count: jest.fn(),
  },
  stockOpnameSession: {
    create: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  stockOpnameItem: {
    upsert: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
  },
  $transaction: jest.fn((cb) => cb(mockPrisma)),
};

describe('InventoryOpsService', () => {
  let service: InventoryOpsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryOpsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<InventoryOpsService>(InventoryOpsService);
    jest.clearAllMocks();
  });

  describe('getPurchaseSuggestions (FR-207 Skenario 1)', () => {
    it('should suggest buy quantity based on parLevel - current stock', async () => {
      // Ayam: stok 2, minimum 5, parLevel 12 -> saran beli 10 kg
      mockPrisma.ingredient.findMany.mockResolvedValue([
        {
          id: 'ing-ayam',
          nama: 'Ayam Fillet',
          satuan: 'kg',
          stok_saat_ini: 2,
          stok_minimum: 5,
          parLevel: 12,
          defaultSupplierId: 'supp-1',
          defaultSupplier: {
            id: 'supp-1',
            nama: 'Pak Joko',
            waPhone: '08123456789',
          },
        },
      ]);

      const suggestions = await service.getPurchaseSuggestions('t1');
      expect(suggestions).toHaveLength(1);
      expect(suggestions[0].supplierName).toBe('Pak Joko');
      expect(suggestions[0].items[0].suggestedQty).toBe(10); // 12 - 2 = 10
    });
  });

  describe('createPurchaseList (FR-207 Skenario 2)', () => {
    it('should create purchase list and generate wa.me link', async () => {
      mockPrisma.supplier.findFirst.mockResolvedValue({
        id: 'supp-1',
        nama: 'Pak Joko',
        waPhone: '08123456789',
      });
      mockPrisma.purchaseList.create.mockResolvedValue({
        id: 'pl-123',
        status: ListStatus.SENT,
      });
      mockPrisma.purchaseListItem.findMany.mockResolvedValue([
        { ingredient: { nama: 'Ayam Fillet', satuan: 'kg' }, qty: 10 },
      ]);

      const result = await service.createPurchaseList('t1', {
        supplierId: 'supp-1',
        items: [{ ingredientId: 'ing-ayam', qty: 10 }],
      });

      expect(result.waLink).toContain('https://wa.me/08123456789');
      expect(result.messageText).toContain('Ayam Fillet: 10 kg');
    });
  });

  describe('receivePurchaseList (FR-207 Skenario 3)', () => {
    it('should increment stock, record movement, and update purchase price', async () => {
      mockPrisma.purchaseList.findFirst.mockResolvedValue({ id: 'pl-123' });

      const res = await service.receivePurchaseList('t1', 'pl-123', {
        items: [
          { ingredientId: 'ing-ayam', receivedQty: 10, purchasePrice: 38000 },
        ],
      });

      expect(res.status).toBe('RECEIVED');
      expect(mockPrisma.ingredient.update).toHaveBeenCalledWith({
        where: { id: 'ing-ayam' },
        data: {
          stok_saat_ini: { increment: 10 },
          harga_beli_terakhir: 38000,
        },
      });
      expect(mockPrisma.stockMovement.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tipe: 'IN',
          jumlah: 10,
        }),
      });
    });
  });

  describe('getStockDepletionEstimates (FR-208)', () => {
    it('should estimate remaining days when active selling days >= 3 (Skenario 1)', async () => {
      // 3 hari aktif transaksi penjualan
      mockPrisma.order.findMany.mockResolvedValue([
        { createdAt: new Date('2026-11-10T10:00:00Z') },
        { createdAt: new Date('2026-11-11T11:00:00Z') },
        { createdAt: new Date('2026-11-12T12:00:00Z') },
      ]);

      mockPrisma.ingredient.findMany.mockResolvedValue([
        {
          id: 'ing-ayam',
          nama: 'Ayam',
          satuan: 'kg',
          stok_saat_ini: 6,
          stok_minimum: 2,
        },
      ]);

      // Total pemakaian 9 kg dalam 3 hari -> 3 kg/hari. Stok 6 kg -> cukup 2 hari
      mockPrisma.stockMovement.findMany.mockResolvedValue([
        { ingredientId: 'ing-ayam', jumlah: 9 },
      ]);

      const estimates = await service.getStockDepletionEstimates('t1');
      expect(estimates[0].hasEnoughData).toBe(true);
      expect(estimates[0].estimatedDaysRemaining).toBe(2);
      expect(estimates[0].displayStatus).toBe('cukup ± 2 hari');
    });

    it('should return "Data belum cukup" when active selling days < 3 (Skenario 2)', async () => {
      mockPrisma.order.findMany.mockResolvedValue([
        { createdAt: new Date('2026-11-12T12:00:00Z') }, // Cuma 1 hari aktif
      ]);

      mockPrisma.ingredient.findMany.mockResolvedValue([
        {
          id: 'ing-ayam',
          nama: 'Ayam',
          satuan: 'kg',
          stok_saat_ini: 6,
          stok_minimum: 2,
        },
      ]);
      mockPrisma.stockMovement.findMany.mockResolvedValue([]);

      const estimates = await service.getStockDepletionEstimates('t1');
      expect(estimates[0].hasEnoughData).toBe(false);
      expect(estimates[0].displayStatus).toBe('Data belum cukup');
    });
  });

  describe('Stok Opname (FR-209)', () => {
    it('should create opname session and confirm discrepancies (Skenario 1 & 2)', async () => {
      mockPrisma.stockOpnameSession.create.mockResolvedValue({
        id: 'opn-1',
        status: OpnameStatus.DRAFT,
      });

      const session = await service.createOpnameSession('t1', 'user-1');
      expect(session.id).toBe('opn-1');

      // Konfirmasi: bahan selisih sistem 10, fisik 8 (delta -2)
      mockPrisma.stockOpnameSession.findFirst.mockResolvedValue({
        id: 'opn-1',
        status: OpnameStatus.DRAFT,
        startedAt: new Date(),
        items: [
          {
            ingredientId: 'ing-ayam',
            systemQty: 10,
            physicalQty: 8,
            ingredient: { nama: 'Ayam' },
          },
        ],
      });
      mockPrisma.order.count.mockResolvedValue(0);

      const confirmRes = await service.confirmOpnameSession(
        't1',
        'opn-1',
        'user-1',
      );
      expect(confirmRes.discrepancyCount).toBe(1);
      expect(mockPrisma.ingredient.update).toHaveBeenCalledWith({
        where: { id: 'ing-ayam' },
        data: { stok_saat_ini: 8 },
      });
      expect(mockPrisma.stockMovement.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tipe: 'OPNAME',
          jumlah: 2,
        }),
      });
      expect(mockPrisma.auditLog.create).toHaveBeenCalled();
    });

    it('should warn when concurrent sales occurred during opname (Skenario 3)', async () => {
      mockPrisma.stockOpnameSession.findFirst.mockResolvedValue({
        id: 'opn-1',
        status: OpnameStatus.DRAFT,
        startedAt: new Date(),
        items: [],
      });
      mockPrisma.order.count.mockResolvedValue(3); // 3 transaksi terjadi

      const confirmRes = await service.confirmOpnameSession(
        't1',
        'opn-1',
        'user-1',
      );
      expect(confirmRes.hasConcurrentOrders).toBe(true);
      expect(confirmRes.warning).toContain('3 transaksi baru');
    });
  });
});
