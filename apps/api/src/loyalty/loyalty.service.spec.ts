import { Test, TestingModule } from '@nestjs/testing';
import { LoyaltyService } from './loyalty.service';
import { PrismaService } from '../prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';
import { StampReason } from '@prisma/client';

const mockPrisma: any = {
  loyaltyProgram: {
    findUnique: jest.fn(),
    create: jest.fn(),
    upsert: jest.fn(),
  },
  customer: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  loyaltyStamp: {
    create: jest.fn(),
    findFirst: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
  },
  $transaction: jest.fn((cb) => cb(mockPrisma)),
};

describe('LoyaltyService', () => {
  let service: LoyaltyService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LoyaltyService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<LoyaltyService>(LoyaltyService);
    jest.clearAllMocks();
  });

  describe('addStampForOrder (FR-213 Skenario 1)', () => {
    it('should add 1 stamp per minSpend (e.g. 1 stamp for Rp30.000 with minSpend Rp25.000)', async () => {
      mockPrisma.loyaltyProgram.findUnique.mockResolvedValue({
        id: 'prog-1',
        minSpend: 25000,
        stampsForReward: 8,
        rewardNote: '1 Minuman Gratis',
        isActive: true,
      });

      mockPrisma.customer.findUnique.mockResolvedValue({
        id: 'cust-1',
        nama: 'Rian',
        no_hp: '08123456789',
        loyaltyStamps: [{ delta: 1 }],
      });

      const res = await service.addStampForOrder('t1', {
        customerPhone: '08123456789',
        orderTotal: 30000,
      });

      expect(res.stampsAdded).toBe(1);
      expect(mockPrisma.loyaltyStamp.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          delta: 1,
          reason: StampReason.EARN,
        }),
      });
    });
  });

  describe('redeemReward (FR-213 Skenario 2)', () => {
    it('should deduct stamps and log to AuditLog when customer has enough stamps', async () => {
      mockPrisma.loyaltyProgram.findUnique.mockResolvedValue({
        id: 'prog-1',
        minSpend: 25000,
        stampsForReward: 8,
        rewardNote: '1 Minuman Gratis',
        isActive: true,
      });

      mockPrisma.customer.findUnique.mockResolvedValue({
        id: 'cust-1',
        nama: 'Rian',
        no_hp: '08123456789',
        loyaltyStamps: [{ delta: 8 }], // Punya 8 stamp
      });

      const res = await service.redeemReward('t1', 'kasir-1', {
        customerPhone: '08123456789',
      });

      expect(res.success).toBe(true);
      expect(res.stampsUsed).toBe(8);
      expect(mockPrisma.loyaltyStamp.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          delta: -8,
          reason: StampReason.REDEEM,
        }),
      });
      expect(mockPrisma.auditLog.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException if customer does not have enough stamps', async () => {
      mockPrisma.loyaltyProgram.findUnique.mockResolvedValue({
        id: 'prog-1',
        minSpend: 25000,
        stampsForReward: 8,
        rewardNote: '1 Minuman Gratis',
        isActive: true,
      });

      mockPrisma.customer.findUnique.mockResolvedValue({
        id: 'cust-1',
        nama: 'Rian',
        no_hp: '08123456789',
        loyaltyStamps: [{ delta: 5 }], // Hanya punya 5 stamp
      });

      await expect(
        service.redeemReward('t1', 'kasir-1', { customerPhone: '08123456789' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('voidOrderStamps (FR-213 Skenario 3)', () => {
    it('should revoke earned stamps when order is voided', async () => {
      mockPrisma.loyaltyStamp.findFirst.mockResolvedValue({
        id: 'st-1',
        customerId: 'cust-1',
        delta: 2,
        reason: StampReason.EARN,
      });

      const res = await service.voidOrderStamps('t1', 'ord-123');
      expect(res.revokedStamps).toBe(2);
      expect(mockPrisma.loyaltyStamp.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          delta: -2,
          reason: StampReason.VOID,
        }),
      });
    });
  });

  describe('getBroadcastList (FR-213 Skenario 4)', () => {
    it('should only include opt-in customers with marketing consent', async () => {
      mockPrisma.customer.findMany.mockResolvedValue([
        {
          id: 'c1',
          nama: 'Customer A',
          no_hp: '0811111111',
          marketingConsent: true,
        },
      ]);
      mockPrisma.customer.count.mockResolvedValue(1);

      const res = await service.getBroadcastList('t1');
      expect(res.data).toHaveLength(1);
      expect(res.data[0].waLink).toContain('https://wa.me/0811111111');
      expect(mockPrisma.customer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            tenantId: 't1',
            marketingConsent: true,
            optedOutAt: null,
          },
        }),
      );
    });
  });
});
