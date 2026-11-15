import { Test, TestingModule } from '@nestjs/testing';
import { ExpensesService } from './expenses.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { ExpenseSource } from '@prisma/client';

const mockPrisma = {
  expense: {
    create: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
    aggregate: jest.fn(),
  },
  order: {
    findMany: jest.fn(),
  },
};

describe('ExpensesService', () => {
  let service: ExpensesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExpensesService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get<ExpensesService>(ExpensesService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create an expense', async () => {
      const expense = { id: 'e1', category: 'Listrik', amount: 850000 };
      mockPrisma.expense.create.mockResolvedValue(expense);

      const result = await service.create('t1', 'u1', {
        category: 'Listrik',
        amount: 850000,
        spentAt: '2026-12-05',
      });
      expect(result.category).toBe('Listrik');
      expect(mockPrisma.expense.create).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated expenses filtered by date', async () => {
      mockPrisma.expense.findMany.mockResolvedValue([]);
      mockPrisma.expense.count.mockResolvedValue(0);
      const result = await service.findAll('t1', {
        startDate: '2026-12-01',
        endDate: '2026-12-31',
      });
      expect(result.meta.total).toBe(0);
    });
  });

  describe('findOne', () => {
    it('should return expense belonging to tenant', async () => {
      mockPrisma.expense.findFirst.mockResolvedValue({
        id: 'e1',
        tenantId: 't1',
      });
      const result = await service.findOne('t1', 'e1');
      expect(result.id).toBe('e1');
    });

    it('should throw NotFoundException when not found', async () => {
      mockPrisma.expense.findFirst.mockResolvedValue(null);
      await expect(service.findOne('t1', 'e_not_found')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update expense correctly', async () => {
      mockPrisma.expense.findFirst.mockResolvedValue({
        id: 'e1',
        tenantId: 't1',
      });
      mockPrisma.expense.update.mockResolvedValue({ id: 'e1', amount: 900000 });
      const result = await service.update('t1', 'e1', { amount: 900000 });
      expect(result.amount).toBe(900000);
    });

    it('should throw NotFoundException if expense not in tenant', async () => {
      mockPrisma.expense.findFirst.mockResolvedValue(null);
      await expect(
        service.update('t1', 'e_other', { amount: 500 }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete a MANUAL expense', async () => {
      mockPrisma.expense.findFirst.mockResolvedValue({
        id: 'e1',
        source: ExpenseSource.MANUAL,
      });
      mockPrisma.expense.delete.mockResolvedValue({ id: 'e1' });
      await expect(service.remove('t1', 'e1')).resolves.toBeDefined();
    });

    it('should forbid deleting RECURRING expense directly', async () => {
      mockPrisma.expense.findFirst.mockResolvedValue({
        id: 'e1',
        source: ExpenseSource.RECURRING,
      });
      await expect(service.remove('t1', 'e1')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('getNetProfitSummary', () => {
    it('should calculate net profit correctly', async () => {
      // Order total Rp 100.000, HPP 0 (no recipe) → gross profit 100.000
      // Expenses 20.000 → net profit 80.000
      mockPrisma.order.findMany.mockResolvedValue([
        { total: 100000, orderItems: [] },
      ]);
      mockPrisma.expense.aggregate.mockResolvedValue({
        _sum: { amount: 20000 },
      });

      const result = await service.getNetProfitSummary(
        't1',
        '2026-12-01',
        '2026-12-31',
      );
      expect(result.grossRevenue).toBe(100000);
      expect(result.totalExpenses).toBe(20000);
      expect(result.netProfit).toBe(80000);
    });

    it('should include HPP in gross profit calculation', async () => {
      // 1 item, harga beli 5000, takaran 10 → HPP = 5000*10*1 = 50000; total = 100000; gross profit = 50000
      mockPrisma.order.findMany.mockResolvedValue([
        {
          total: 100000,
          orderItems: [
            {
              qty: 1,
              harga: 100000,
              menuItem: {
                recipes: [
                  {
                    jumlah_takaran: 10,
                    ingredient: { harga_beli_terakhir: 5000 },
                  },
                ],
              },
            },
          ],
        },
      ]);
      mockPrisma.expense.aggregate.mockResolvedValue({ _sum: { amount: 0 } });

      const result = await service.getNetProfitSummary(
        't1',
        '2026-12-01',
        '2026-12-31',
      );
      expect(result.totalHpp).toBe(50000);
      expect(result.grossProfit).toBe(50000);
      expect(result.netProfit).toBe(50000);
    });
  });
});
