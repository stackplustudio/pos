import { Test, TestingModule } from '@nestjs/testing';
import { AuditService } from './audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  NotFoundException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
  },
  order: {
    findMany: jest.fn(),
  },
  shift: {
    findMany: jest.fn(),
  },
};

describe('AuditService', () => {
  let service: AuditService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<AuditService>(AuditService);
    // Reset rate-limit map between tests
    (service as any).pinAttempts.clear();
    jest.clearAllMocks();
  });

  describe('setApprovalPin', () => {
    it('should hash and store the PIN', async () => {
      mockPrisma.user.update.mockResolvedValue({ id: 'u1' });
      const result = await service.setApprovalPin('u1', '1234');
      expect(result.success).toBe(true);
      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'u1' } }),
      );
    });
  });

  describe('verifyApprovalPin', () => {
    it('should approve when PIN is correct', async () => {
      const pinHash = await bcrypt.hash('9999', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'mgr1',
        name: 'Manager A',
        role: 'MANAGER',
        tenantId: 't1',
        approvalPinHash: pinHash,
      });
      mockPrisma.auditLog.create.mockResolvedValue({ id: 'log1' });

      const result = await service.verifyApprovalPin(
        'mgr1',
        '9999',
        'VOID_ORDER',
        'o1',
        'alasan',
      );
      expect(result.approved).toBe(true);
      expect(result.approverName).toBe('Manager A');
    });

    it('should throw UnauthorizedException on wrong PIN and track attempts', async () => {
      const pinHash = await bcrypt.hash('correct', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'mgr1',
        name: 'Manager',
        role: 'MANAGER',
        tenantId: 't1',
        approvalPinHash: pinHash,
      });

      await expect(
        service.verifyApprovalPin('mgr1', 'wrong', 'VOID_ORDER'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should lock after 3 failed attempts (FR-205 Skenario 3)', async () => {
      const pinHash = await bcrypt.hash('correct', 10);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'mgr1',
        name: 'Manager',
        role: 'MANAGER',
        tenantId: 't1',
        approvalPinHash: pinHash,
      });

      // 2 kali gagal
      await expect(
        service.verifyApprovalPin('mgr1', 'bad', 'VOID_ORDER'),
      ).rejects.toThrow(UnauthorizedException);
      await expect(
        service.verifyApprovalPin('mgr1', 'bad', 'VOID_ORDER'),
      ).rejects.toThrow(UnauthorizedException);
      // ke-3: throw ForbiddenException (kunci)
      await expect(
        service.verifyApprovalPin('mgr1', 'bad', 'VOID_ORDER'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException if already locked', async () => {
      // Set locked state manually
      (service as any).pinAttempts.set('pin_mgr2', {
        count: 3,
        lockedUntil: Date.now() + 300000,
      });
      await expect(
        service.verifyApprovalPin('mgr2', 'any', 'ACTION'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException if approver not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.verifyApprovalPin('nobody', '1234', 'ACTION'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw UnauthorizedException if PIN not set', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'mgr3',
        name: 'New',
        role: 'MANAGER',
        tenantId: 't1',
        approvalPinHash: null,
      });
      await expect(
        service.verifyApprovalPin('mgr3', '1234', 'ACTION'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('getCashierAuditReport', () => {
    it('should flag cashier with void ratio > 3% (FR-205 Skenario 1)', async () => {
      mockPrisma.user.findMany.mockResolvedValue([
        { id: 'k1', name: 'Kasir A', email: 'a@a.com' },
      ]);
      // 10 orders, 1 cancelled → void ratio = 10% = 1000 bps (melebihi 300 bps)
      mockPrisma.order.findMany.mockResolvedValue([
        ...Array(9).fill({ id: 'o', status: 'COMPLETED', total_harga: 25000 }),
        { id: 'ov', status: 'CANCELLED', total_harga: 25000 },
      ]);
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.shift.findMany.mockResolvedValue([]);

      const report = await service.getCashierAuditReport('t1', {});
      expect(report.data[0].isRedFlagged).toBe(true);
      expect(report.data[0].voidRatioBps).toBe(1000);
    });

    it('should not flag cashier with void ratio <= 3%', async () => {
      mockPrisma.user.findMany.mockResolvedValue([
        { id: 'k2', name: 'Kasir B', email: 'b@b.com' },
      ]);
      // 100 orders, 2 cancelled → 2% = 200 bps (< 300 bps)
      mockPrisma.order.findMany.mockResolvedValue([
        ...Array(98).fill({ id: 'o', status: 'COMPLETED', total_harga: 25000 }),
        { id: 'ov1', status: 'CANCELLED', total_harga: 25000 },
        { id: 'ov2', status: 'CANCELLED', total_harga: 25000 },
      ]);
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.shift.findMany.mockResolvedValue([]);

      const report = await service.getCashierAuditReport('t1', {});
      expect(report.data[0].isRedFlagged).toBe(false);
    });

    it('should flag cashier with cash shortage ≥ 3 times', async () => {
      mockPrisma.user.findMany.mockResolvedValue([
        { id: 'k3', name: 'Kasir C', email: 'c@c.com' },
      ]);
      mockPrisma.order.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      // 3 shift dengan selisih kas
      mockPrisma.shift.findMany.mockResolvedValue([
        {
          modal_awal: 100000,
          total_penjualan: 50000,
          total_pengeluaran: 0,
          kas_akhir_aktual: 100000,
        }, // selisih
        {
          modal_awal: 100000,
          total_penjualan: 50000,
          total_pengeluaran: 0,
          kas_akhir_aktual: 100000,
        }, // selisih
        {
          modal_awal: 100000,
          total_penjualan: 50000,
          total_pengeluaran: 0,
          kas_akhir_aktual: 100000,
        }, // selisih
      ]);

      const report = await service.getCashierAuditReport('t1', {});
      expect(report.data[0].cashShortageCount).toBe(3);
      expect(report.data[0].isRedFlagged).toBe(true);
    });
  });
});
