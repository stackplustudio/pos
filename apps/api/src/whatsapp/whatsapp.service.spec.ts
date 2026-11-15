import { Test, TestingModule } from '@nestjs/testing';
import { WhatsappService } from './whatsapp.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { MessageStatus } from '@prisma/client';

const mockPrisma = {
  whatsAppMessage: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  },
  receiptLink: {
    findUnique: jest.fn(),
    upsert: jest.fn(),
  },
  order: {
    findUnique: jest.fn(),
  },
  tenant: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  $transaction: jest.fn(),
};

describe('WhatsappService', () => {
  let service: WhatsappService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhatsappService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<WhatsappService>(WhatsappService);
    jest.clearAllMocks();
  });

  describe('normalizePhone', () => {
    it('should normalize 08xxx to 628xxx', () => {
      const result = service.normalizePhone('081234567890');
      expect(result.normalized).toBe('6281234567890');
      expect(result.isValid).toBe(true);
    });

    it('should normalize +62xxx to 628xxx', () => {
      const result = service.normalizePhone('+628123456789');
      expect(result.normalized).toBe('628123456789');
      expect(result.isValid).toBe(true);
    });

    it('should keep 628xxx as-is', () => {
      const result = service.normalizePhone('628123456789');
      expect(result.normalized).toBe('628123456789');
      expect(result.isValid).toBe(true);
    });

    it('should mark very short number as invalid', () => {
      const result = service.normalizePhone('1234');
      expect(result.isValid).toBe(false);
    });

    it('should strip spaces and dashes', () => {
      const result = service.normalizePhone('0812 - 3456 - 7890');
      expect(result.normalized).toBe('6281234567890');
      expect(result.isValid).toBe(true);
    });
  });

  describe('enqueueReceipt', () => {
    it('should queue a message for a valid phone number', async () => {
      mockPrisma.$transaction.mockResolvedValue([{}, {}]);
      const result = await service.enqueueReceipt(
        't1',
        'o1',
        '081234567890',
        'body',
      );
      expect(result.queued).toBe(true);
      expect(result.receiptToken).toBeDefined();
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('should not queue for invalid phone number', async () => {
      const result = await service.enqueueReceipt('t1', 'o1', '123', 'body');
      expect(result.queued).toBe(false);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('markFailedOrRetry', () => {
    it('should increment attempts and keep QUEUED if attempts < 3', async () => {
      mockPrisma.whatsAppMessage.findUnique.mockResolvedValue({
        id: 'msg1',
        attempts: 1,
        status: MessageStatus.QUEUED,
      });
      mockPrisma.whatsAppMessage.update.mockResolvedValue({
        id: 'msg1',
        attempts: 2,
        status: MessageStatus.QUEUED,
      });

      const result = await service.markFailedOrRetry('msg1', 'timeout');
      expect(result.status).toBe(MessageStatus.QUEUED);
    });

    it('should mark FAILED after 3 attempts', async () => {
      mockPrisma.whatsAppMessage.findUnique.mockResolvedValue({
        id: 'msg1',
        attempts: 2,
        status: MessageStatus.QUEUED,
      });
      mockPrisma.whatsAppMessage.update.mockResolvedValue({
        id: 'msg1',
        attempts: 3,
        status: MessageStatus.FAILED,
      });

      const result = await service.markFailedOrRetry('msg1', 'error');
      expect(result.status).toBe(MessageStatus.FAILED);
    });

    it('should throw NotFoundException if message not found', async () => {
      mockPrisma.whatsAppMessage.findUnique.mockResolvedValue(null);
      await expect(service.markFailedOrRetry('none', 'err')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getReceiptByToken', () => {
    it('should return order data for valid token', async () => {
      mockPrisma.receiptLink.findUnique.mockResolvedValue({
        token: 'abc',
        orderId: 'o1',
        expiresAt: new Date(Date.now() + 1000000),
      });
      mockPrisma.order.findUnique.mockResolvedValue({
        id: 'o1',
        total_harga: 25000,
        status: 'COMPLETED',
        orderItems: [],
        tenant: { nama_bisnis: 'Warung' },
      });

      const result = await service.getReceiptByToken('abc');
      expect(result.order).toBeDefined();
    });

    it('should throw NotFoundException for unknown token', async () => {
      mockPrisma.receiptLink.findUnique.mockResolvedValue(null);
      await expect(service.getReceiptByToken('invalid')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException for expired token', async () => {
      mockPrisma.receiptLink.findUnique.mockResolvedValue({
        token: 'old',
        orderId: 'o1',
        expiresAt: new Date(Date.now() - 1000),
      });
      await expect(service.getReceiptByToken('old')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('updateSettings', () => {
    it('should update WA settings for tenant', async () => {
      mockPrisma.tenant.update.mockResolvedValue({
        waReportEnabled: true,
        waReportHour: 21,
        ownerWaPhone: '628123456789',
      });
      const result = await service.updateSettings('t1', {
        waReportEnabled: true,
        waReportHour: 21,
      });
      expect(result.waReportEnabled).toBe(true);
      expect(result.waReportHour).toBe(21);
    });
  });

  describe('getQueuedMessages', () => {
    it('should return queued messages with attempts < 3', async () => {
      mockPrisma.whatsAppMessage.findMany.mockResolvedValue([{ id: 'msg1' }]);
      const result = await service.getQueuedMessages(50);
      expect(result).toHaveLength(1);
      expect(mockPrisma.whatsAppMessage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { status: MessageStatus.QUEUED, attempts: { lt: 3 } },
        }),
      );
    });
  });
});
