import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

interface PinAttemptStore {
  count: number;
  lockedUntil?: number;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  // In-memory rate limiter untuk PIN approval (key: deviceId atau approverId)
  private readonly pinAttempts = new Map<string, PinAttemptStore>();

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Set/ubah PIN approval user (OWNER/MANAGER)
   * PIN disimpan sebagai bcrypt hash (FR-205 NFR)
   */
  async setApprovalPin(userId: string, pin: string) {
    const hash = await bcrypt.hash(pin, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { approvalPinHash: hash },
    });
    return { success: true, message: 'PIN approval berhasil diatur' };
  }

  /**
   * Mendapatkan daftar Manager & Owner yang dapat memberikan approval
   */
  async getApprovers(tenantId: string) {
    return this.prisma.user.findMany({
      where: {
        tenantId,
        role: { in: [Role.OWNER, Role.MANAGER] },
      },
      select: {
        id: true,
        name: true,
        role: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  /**
   * Verifikasi PIN approval (FR-205 Skenario 2 & 3)
   * Rate limit: 3 percobaan, lockout 5 menit
   */
  async verifyApprovalPin(
    approverId: string,
    pin: string,
    action: string,
    targetId?: string,
    reason?: string,
    requestorId?: string,
  ) {
    const lockKey = `pin_${approverId}`;
    const attempts = this.pinAttempts.get(lockKey) || { count: 0 };

    // Cek lockout (FR-205 Skenario 3: HTTP 429 setelah 3 kali salah)
    if (attempts.lockedUntil && Date.now() < attempts.lockedUntil) {
      const secondsLeft = Math.ceil((attempts.lockedUntil - Date.now()) / 1000);
      throw new ForbiddenException(
        `Terlalu banyak percobaan PIN. Coba lagi dalam ${secondsLeft} detik.`,
      );
    }

    const approver = await this.prisma.user.findUnique({
      where: { id: approverId },
      select: {
        id: true,
        approvalPinHash: true,
        role: true,
        tenantId: true,
        name: true,
      },
    });

    if (!approver) throw new NotFoundException('Approver tidak ditemukan');
    if (!approver.approvalPinHash) {
      throw new UnauthorizedException('Approver belum mengatur PIN approval');
    }

    const isValid = await bcrypt.compare(pin, approver.approvalPinHash);

    if (!isValid) {
      const newCount = (attempts.count || 0) + 1;
      if (newCount >= 3) {
        this.pinAttempts.set(lockKey, {
          count: newCount,
          lockedUntil: Date.now() + 5 * 60 * 1000, // lock 5 menit
        });
        throw new ForbiddenException(
          'PIN salah 3 kali. Perangkat terkunci selama 5 menit.',
        );
      }
      this.pinAttempts.set(lockKey, { count: newCount });
      throw new UnauthorizedException(
        `PIN tidak valid. Percobaan ${newCount}/3.`,
      );
    }

    // PIN benar → reset counter, catat AuditLog
    this.pinAttempts.delete(lockKey);

    const auditLog = await this.prisma.auditLog.create({
      data: {
        tenantId: approver.tenantId!,
        userId: requestorId || approverId,
        approverId,
        action,
        details: { targetId, reason },
      },
    });

    return {
      approved: true,
      approverName: approver.name,
      auditLogId: auditLog.id,
    };
  }

  /**
   * Laporan audit kasir (FR-205 Skenario 1)
   * - Hitung jumlah & nilai void per kasir
   * - Hitung jumlah & nilai diskon manual per kasir
   * - Flag merah bila rasio void > threshold atau selisih kas ≥ 3x
   */
  async getCashierAuditReport(
    tenantId: string,
    opts: {
      startDate?: string;
      endDate?: string;
      cashierId?: string;
      voidRatioBps?: number; // threshold default 300 = 3%
      cashShortageMaxCount?: number; // default 3
    } = {},
  ) {
    const {
      startDate,
      endDate,
      cashierId,
      voidRatioBps = 300,
      cashShortageMaxCount = 3,
    } = opts;

    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    // Ambil semua kasir tenant
    const kasirList = await this.prisma.user.findMany({
      where: {
        tenantId,
        role: 'KASIR',
        ...(cashierId ? { id: cashierId } : {}),
      },
      select: { id: true, name: true, email: true },
    });

    const results = [];

    for (const kasir of kasirList) {
      // Hitung order yang dilayani kasir ini
      const orders = await this.prisma.order.findMany({
        where: {
          tenantId,
          kasirId: kasir.id,
          ...(start || end ? { createdAt: { gte: start, lte: end } } : {}),
        },
        select: { id: true, status: true, total: true },
      });

      const totalOrders = orders.length;
      const voidOrders = orders.filter((o) => o.status === 'CANCELLED');
      const voidCount = voidOrders.length;
      const voidValue = voidOrders.reduce((sum, o) => sum + (o.total || 0), 0);
      const voidRatioBpsActual =
        totalOrders > 0 ? Math.round((voidCount / totalOrders) * 10000) : 0;

      // Hitung diskon manual dari AuditLog
      const discountLogs = await this.prisma.auditLog.findMany({
        where: {
          tenantId,
          userId: kasir.id,
          action: 'MANUAL_DISCOUNT',
          ...(start || end ? { createdAt: { gte: start, lte: end } } : {}),
        },
        select: { id: true, details: true, createdAt: true },
      });

      // Hitung selisih kas dari shift
      const shifts = await this.prisma.shift.findMany({
        where: {
          tenantId,
          kasirId: kasir.id,
          ...(start || end ? { waktu_buka: { gte: start, lte: end } } : {}),
        },
        select: {
          id: true,
          selisih: true,
        },
      });

      let cashShortageCount = 0;
      for (const shift of shifts) {
        if (shift.selisih !== null && shift.selisih !== 0) cashShortageCount++;
      }

      const isRedFlagged =
        voidRatioBpsActual > voidRatioBps ||
        cashShortageCount >= cashShortageMaxCount;

      results.push({
        kasirId: kasir.id,
        kasirName: kasir.name,
        kasirEmail: kasir.email,
        totalOrders,
        voidCount,
        voidValue,
        voidRatioBps: voidRatioBpsActual,
        discountLogCount: discountLogs.length,
        cashShortageCount,
        isRedFlagged,
        flagReasons: [
          ...(voidRatioBpsActual > voidRatioBps
            ? [
                `Rasio void ${(voidRatioBpsActual / 100).toFixed(1)}% melebihi threshold`,
              ]
            : []),
          ...(cashShortageCount >= cashShortageMaxCount
            ? [`Selisih kas ${cashShortageCount}x`]
            : []),
        ],
      });
    }

    return { data: results, period: { startDate, endDate } };
  }

  /**
   * Daftar AuditLog dengan paginasi
   */
  async listAuditLogs(
    tenantId: string,
    opts: { page?: number; limit?: number; cashierId?: string } = {},
  ) {
    const { page = 1, limit = 20, cashierId } = opts;
    const skip = (page - 1) * Math.min(limit, 100);

    const where: Record<string, unknown> = { tenantId };
    if (cashierId) where.userId = cashierId;

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: Math.min(limit, 100),
        select: {
          id: true,
          action: true,
          details: true,
          createdAt: true,
          userId: true,
          approverId: true,
          user: { select: { name: true, role: true } },
        },
      }),
      this.prisma.auditLog.count({ where }),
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
}
