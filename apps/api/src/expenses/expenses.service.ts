import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ExpenseSource } from '@prisma/client';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    tenantId: string,
    createdById: string,
    dto: {
      category: string;
      amount: number;
      note?: string;
      spentAt: string;
      source?: ExpenseSource;
      recurringDay?: number;
    },
  ) {
    return this.prisma.expense.create({
      data: {
        tenantId,
        createdById,
        category: dto.category,
        amount: dto.amount,
        note: dto.note,
        spentAt: new Date(dto.spentAt),
        source: dto.source || ExpenseSource.MANUAL,
        recurringDay: dto.recurringDay || null,
      },
    });
  }

  async findAll(
    tenantId: string,
    opts: {
      startDate?: string;
      endDate?: string;
      category?: string;
      page?: number;
      limit?: number;
    } = {},
  ) {
    const { startDate, endDate, category, page = 1, limit = 20 } = opts;
    const skip = (page - 1) * Math.min(limit, 100);

    const where: Record<string, unknown> = { tenantId };
    if (category) where.category = category;
    if (startDate || endDate) {
      where.spentAt = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(endDate) } : {}),
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.expense.findMany({
        where,
        orderBy: { spentAt: 'desc' },
        skip,
        take: Math.min(limit, 100),
        select: {
          id: true,
          category: true,
          amount: true,
          note: true,
          spentAt: true,
          source: true,
          recurringDay: true,
          createdAt: true,
        },
      }),
      this.prisma.expense.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit: Math.min(limit, 100),
        totalPages: Math.ceil(total / Math.min(limit, 100)),
      },
    };
  }

  async findOne(tenantId: string, id: string) {
    const expense = await this.prisma.expense.findFirst({
      where: { id, tenantId },
    });
    if (!expense) throw new NotFoundException('Pengeluaran tidak ditemukan');
    return expense;
  }

  async update(
    tenantId: string,
    id: string,
    dto: {
      category?: string;
      amount?: number;
      note?: string;
      spentAt?: string;
    },
  ) {
    const expense = await this.prisma.expense.findFirst({
      where: { id, tenantId },
    });
    if (!expense)
      throw new NotFoundException(
        'Pengeluaran tidak ditemukan atau akses ditolak',
      );

    return this.prisma.expense.update({
      where: { id },
      data: {
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.amount !== undefined && { amount: dto.amount }),
        ...(dto.note !== undefined && { note: dto.note }),
        ...(dto.spentAt !== undefined && { spentAt: new Date(dto.spentAt) }),
      },
    });
  }

  async remove(tenantId: string, id: string) {
    const expense = await this.prisma.expense.findFirst({
      where: { id, tenantId },
    });
    if (!expense)
      throw new NotFoundException(
        'Pengeluaran tidak ditemukan atau akses ditolak',
      );
    if (expense.source !== ExpenseSource.MANUAL) {
      throw new ForbiddenException(
        'Pengeluaran otomatis tidak bisa dihapus langsung',
      );
    }
    return this.prisma.expense.delete({ where: { id } });
  }

  /**
   * Hitung laba bersih periode tertentu (FR-203 Skenario 1)
   * Laba Bersih = Laba Kotor (dari order) - Total Pengeluaran (periode sama)
   * Angka uang dalam Rupiah bulat (Int)
   */
  async getNetProfitSummary(
    tenantId: string,
    startDate: string,
    endDate: string,
  ) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    // Hitung total omzet & HPP dari order yang completed pada periode tersebut
    const orders = await this.prisma.order.findMany({
      where: {
        tenantId,
        status: 'COMPLETED',
        createdAt: { gte: start, lte: end },
      },
      include: {
        orderItems: {
          include: {
            menuItem: {
              include: {
                recipes: {
                  include: {
                    ingredient: { select: { harga_beli_terakhir: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    let grossRevenue = 0;
    let totalHpp = 0;

    for (const order of orders) {
      grossRevenue += order.total || 0;
      for (const item of order.orderItems) {
        for (const recipe of item.menuItem.recipes) {
          const hargaBeli = recipe.ingredient.harga_beli_terakhir || 0;
          totalHpp += hargaBeli * recipe.jumlah_takaran * item.qty;
        }
      }
    }

    const grossProfit = grossRevenue - totalHpp;

    // Hitung total pengeluaran periode (termasuk petty cash FR-203 Skenario 3)
    const expenseAgg = await this.prisma.expense.aggregate({
      where: { tenantId, spentAt: { gte: start, lte: end } },
      _sum: { amount: true },
    });

    const totalExpenses = expenseAgg._sum.amount || 0;
    const netProfit = grossProfit - totalExpenses;

    return {
      period: { startDate, endDate },
      grossRevenue,
      totalHpp,
      grossProfit,
      totalExpenses,
      netProfit,
    };
  }

  /**
   * Proses pengeluaran berulang — dipanggil oleh job terjadwal (FR-203 Skenario 2)
   */
  async processRecurringExpenses(tenantId: string) {
    const today = new Date();
    const dayOfMonth = today.getDate();

    const recurringExpenses = await this.prisma.expense.findMany({
      where: {
        tenantId,
        recurringDay: dayOfMonth,
        source: ExpenseSource.RECURRING,
      },
    });

    const created = [];
    for (const exp of recurringExpenses) {
      const startOfDay = new Date(today);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(today);
      endOfDay.setHours(23, 59, 59, 999);

      // Cek sudah buat hari ini?
      const alreadyCreated = await this.prisma.expense.findFirst({
        where: {
          tenantId,
          category: exp.category,
          source: ExpenseSource.RECURRING,
          spentAt: { gte: startOfDay, lte: endOfDay },
        },
      });

      if (!alreadyCreated) {
        const newExp = await this.prisma.expense.create({
          data: {
            tenantId,
            createdById: exp.createdById,
            category: exp.category,
            amount: exp.amount,
            note: exp.note,
            spentAt: today,
            source: ExpenseSource.RECURRING,
            recurringDay: exp.recurringDay,
          },
        });
        created.push(newExp);
      }
    }

    return { created: created.length };
  }
}
