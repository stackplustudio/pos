import { Test, TestingModule } from '@nestjs/testing';
import { LedgersService } from './ledgers.service';
import { PrismaService } from '../prisma/prisma.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { LedgerType, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const mockPrisma: any = {
  customer: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
  },
  customerLedger: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
  },
  order: {
    update: jest.fn(),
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
  supplier: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
  },
  supplierLedger: {
    create: jest.fn(),
  },
  $transaction: jest.fn((cb) => cb(mockPrisma)),
};

describe('LedgersService', () => {
  let service: LedgersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LedgersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<LedgersService>(LedgersService);
    jest.clearAllMocks();
  });

  describe('recordKasbon (FR-211 Skenario 1)', () => {
    it('should record kasbon and update order', async () => {
      mockPrisma.customer.findUnique.mockResolvedValue({
        id: 'cust-1',
        nama: 'Bu Ani',
        no_hp: '08129876543',
        creditLimit: 500000,
      });
      mockPrisma.customerLedger.findMany.mockResolvedValue([]);
      mockPrisma.customerLedger.create.mockResolvedValue({ id: 'led-1' });

      const res = await service.recordKasbon('t1', {
        customerName: 'Bu Ani',
        customerPhone: '08129876543',
        amount: 150000,
        orderId: 'ord-123',
      });

      expect(res.currentBalance).toBe(150000);
      expect(mockPrisma.order.update).toHaveBeenCalledWith({
        where: { id: 'ord-123' },
        data: { metode_bayar: 'KASBON', customerId: 'cust-1' },
      });
    });

    it('should require approval PIN if projected balance exceeds creditLimit (FR-211 Skenario 3)', async () => {
      mockPrisma.customer.findUnique.mockResolvedValue({
        id: 'cust-1',
        nama: 'Bu Ani',
        creditLimit: 200000, // Limit 200rb
      });
      // Saldo sekarang 100rb, transaksi baru 150rb -> total 250rb > 200rb
      mockPrisma.customerLedger.findMany.mockResolvedValue([
        { type: LedgerType.CHARGE, amount: 100000 },
      ]);

      // Tanpa PIN -> ForbiddenException
      await expect(
        service.recordKasbon('t1', {
          customerName: 'Bu Ani',
          customerPhone: '08129876543',
          amount: 150000,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should succeed with valid approval PIN when exceeding credit limit', async () => {
      mockPrisma.customer.findUnique.mockResolvedValue({
        id: 'cust-1',
        nama: 'Bu Ani',
        creditLimit: 200000,
      });
      mockPrisma.customerLedger.findMany.mockResolvedValue([
        { type: LedgerType.CHARGE, amount: 100000 },
      ]);

      const pinHash = await bcrypt.hash('123456', 10);
      mockPrisma.user.findMany.mockResolvedValue([
        { id: 'mgr-1', approvalPinHash: pinHash, role: Role.MANAGER },
      ]);
      mockPrisma.customerLedger.create.mockResolvedValue({ id: 'led-1' });

      const res = await service.recordKasbon('t1', {
        customerName: 'Bu Ani',
        customerPhone: '08129876543',
        amount: 150000,
        approverPin: '123456',
      });

      expect(res.currentBalance).toBe(250000);
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          action: 'EXCEED_CREDIT_LIMIT',
          userId: 'mgr-1',
        }),
      });
    });
  });

  describe('payKasbon (FR-211 Skenario 2)', () => {
    it('should record payment and add cash to active shift drawer on cash payment', async () => {
      mockPrisma.customer.findFirst.mockResolvedValue({ id: 'cust-1' });
      mockPrisma.customerLedger.create.mockResolvedValue({ id: 'pay-1' });
      mockPrisma.shift.findFirst.mockResolvedValue({ id: 'shift-1' });

      const res = await service.payKasbon('t1', 'kasir-1', {
        customerId: 'cust-1',
        amount: 100000,
        paymentMethod: 'TUNAI',
      });

      expect(res.paidAmount).toBe(100000);
      expect(mockPrisma.customerLedger.create).toHaveBeenCalledWith({
        data: {
          tenantId: 't1',
          customerId: 'cust-1',
          type: LedgerType.PAYMENT,
          amount: 100000,
        },
      });
      expect(mockPrisma.shift.update).toHaveBeenCalledWith({
        where: { id: 'shift-1' },
        data: { kas_sistem: { increment: 100000 } },
      });
    });
  });

  describe('Supplier Payables (FR-211 Skenario 4)', () => {
    it('should record payable and payment for supplier', async () => {
      mockPrisma.supplier.findFirst.mockResolvedValue({ id: 'supp-1' });
      mockPrisma.supplierLedger.create.mockResolvedValue({ id: 'sled-1' });

      await service.recordSupplierPayable('t1', {
        supplierId: 'supp-1',
        amount: 500000,
      });

      expect(mockPrisma.supplierLedger.create).toHaveBeenCalledWith({
        data: {
          tenantId: 't1',
          supplierId: 'supp-1',
          type: LedgerType.CHARGE,
          amount: 500000,
          stockInId: null,
        },
      });

      await service.paySupplierPayable('t1', {
        supplierId: 'supp-1',
        amount: 500000,
        paymentMethod: 'TRANSFER',
      });

      expect(mockPrisma.supplierLedger.create).toHaveBeenCalledWith({
        data: {
          tenantId: 't1',
          supplierId: 'supp-1',
          type: LedgerType.PAYMENT,
          amount: 500000,
        },
      });
    });

    it('should list supplier payables and calculate net balance', async () => {
      mockPrisma.supplier.findMany.mockResolvedValue([
        {
          id: 'supp-1',
          nama: 'Supplier Telur',
          supplierLedgers: [
            { type: LedgerType.CHARGE, amount: 200000 },
            { type: LedgerType.PAYMENT, amount: 50000 },
          ],
        },
      ]);

      const result = await service.getSupplierPayables('t1');
      expect(result).toHaveLength(1);
      expect(result[0].totalHutang).toBe(150000);
    });
  });

  describe('getCustomerReceivables', () => {
    it('should calculate customer totalKasbon correctly', async () => {
      mockPrisma.customer.findMany.mockResolvedValue([
        {
          id: 'c1',
          nama: 'Bu Joko',
          no_hp: '081234',
          creditLimit: 300000,
          ledgers: [
            { type: LedgerType.CHARGE, amount: 150000 },
            { type: LedgerType.PAYMENT, amount: 50000 },
          ],
        },
      ]);

      const list = await service.getCustomerReceivables('t1');
      expect(list).toHaveLength(1);
      expect(list[0].totalKasbon).toBe(100000);
    });
  });

  describe('removeCustomerLedger', () => {
    it('should remove ledger entry', async () => {
      mockPrisma.customerLedger.findFirst.mockResolvedValue({ id: 'led-1' });
      mockPrisma.customerLedger.delete.mockResolvedValue({ id: 'led-1' });

      await expect(
        service.removeCustomerLedger('t1', 'led-1'),
      ).resolves.toBeDefined();
    });

    it('should throw NotFoundException if entry not found', async () => {
      mockPrisma.customerLedger.findFirst.mockResolvedValue(null);
      await expect(
        service.removeCustomerLedger('t1', 'led-not-found'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
