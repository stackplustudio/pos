import { Test, TestingModule } from '@nestjs/testing';
import { PreOrdersService } from './pre-orders.service';
import { PrismaService } from '../prisma/prisma.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { OrderStatus, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const mockPrisma: any = {
  menuItem: {
    findMany: jest.fn(),
  },
  tenant: {
    findUnique: jest.fn(),
  },
  order: {
    create: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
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
  shift: {
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  user: {
    findMany: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
  },
  $transaction: jest.fn((cb) => cb(mockPrisma)),
};

describe('PreOrdersService', () => {
  let service: PreOrdersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PreOrdersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<PreOrdersService>(PreOrdersService);
    jest.clearAllMocks();
  });

  describe('createPreOrder (FR-212 Skenario 1)', () => {
    it('should create order with PREORDER status and NOT deduct stock', async () => {
      mockPrisma.tenant.findUnique.mockResolvedValue({
        id: 't1',
        pajak_persen: 0,
      });
      mockPrisma.menuItem.findMany.mockResolvedValue([
        { id: 'm1', nama: 'Nasi Kotak', harga_jual: 25000 },
      ]);
      mockPrisma.order.create.mockResolvedValue({
        id: 'po-1',
        status: OrderStatus.PREORDER,
        pickupAt: new Date('2026-11-20T11:00:00Z'),
      });

      const res = await service.createPreOrder('t1', 'kasir-1', {
        customerName: 'Pak Budi',
        customerPhone: '08123456789',
        pickupAt: '2026-11-20T11:00:00Z',
        dpAmount: 500000,
        paymentMethod: 'TUNAI',
        items: [{ menuItemId: 'm1', qty: 50 }], // 50 * 25.000 = 1.250.000
      });

      expect(res.total).toBe(1250000);
      expect(res.dpAmount).toBe(500000);
      expect(res.sisaTagihan).toBe(750000);
      // Stok bahan TIDAK boleh dipotong saat pre-order dibuat
      expect(mockPrisma.ingredient.update).not.toHaveBeenCalled();
    });
  });

  describe('fulfillPreOrder (FR-212 Skenario 2)', () => {
    it('should deduct ingredient stock and set status to COMPLETED upon pickup', async () => {
      mockPrisma.order.findFirst.mockResolvedValue({
        id: 'po-1',
        status: OrderStatus.PREORDER,
        orderItems: [
          {
            qty: 50,
            menuItem: {
              nama: 'Nasi Kotak',
              recipes: [
                { ingredientId: 'ing-beras', jumlah_takaran: 0.1 }, // 0.1 kg * 50 = 5 kg
              ],
            },
          },
        ],
      });
      mockPrisma.order.update.mockResolvedValue({
        id: 'po-1',
        status: OrderStatus.COMPLETED,
      });

      const res = await service.fulfillPreOrder('t1', 'kasir-1', 'po-1', {
        paymentMethod: 'TUNAI',
        finalPaidAmount: 750000,
      });

      expect(res.status).toBe(OrderStatus.COMPLETED);
      // Stok bahan SEKARANG dipotong
      expect(mockPrisma.ingredient.update).toHaveBeenCalledWith({
        where: { id: 'ing-beras' },
        data: { stok_saat_ini: { decrement: 5 } },
      });
      expect(mockPrisma.stockMovement.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tipe: 'SALE',
          jumlah: 5,
        }),
      });
    });
  });

  describe('cancelPreOrder (FR-212 Skenario 4)', () => {
    it('should require approval PIN for refunding DP', async () => {
      mockPrisma.order.findFirst.mockResolvedValue({
        id: 'po-1',
        status: OrderStatus.PREORDER,
      });

      // Refund tanpa PIN -> ForbiddenException
      await expect(
        service.cancelPreOrder('t1', 'kasir-1', 'po-1', {
          refundDp: true,
          reason: 'Pelanggan minta batal',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow refunding DP when valid approval PIN is supplied', async () => {
      mockPrisma.order.findFirst.mockResolvedValue({
        id: 'po-1',
        status: OrderStatus.PREORDER,
      });

      const pinHash = await bcrypt.hash('654321', 10);
      mockPrisma.user.findMany.mockResolvedValue([
        { id: 'mgr-1', approvalPinHash: pinHash, role: Role.MANAGER },
      ]);
      mockPrisma.order.update.mockResolvedValue({
        id: 'po-1',
        status: OrderStatus.CANCELLED,
      });

      const res = await service.cancelPreOrder('t1', 'kasir-1', 'po-1', {
        refundDp: true,
        reason: 'Pelanggan minta batal',
        approverPin: '654321',
      });

      expect(res.status).toBe(OrderStatus.CANCELLED);
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          action: 'CANCEL_PREORDER',
          approverId: 'mgr-1',
        }),
      });
    });
  });
});
