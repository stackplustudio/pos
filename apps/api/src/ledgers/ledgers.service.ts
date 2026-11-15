import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  RecordCustomerKasbonDto,
  PayCustomerKasbonDto,
  RecordSupplierPayableDto,
  PaySupplierPayableDto,
} from './dto/ledgers.dto';
import { LedgerType, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class LedgersService {
  constructor(private readonly prisma: PrismaService) {}

  // ==========================================
  // FR-211: KASBON PELANGGAN (PIUTANG)
  // ==========================================

  /**
   * Menampilkan daftar buku piutang / kasbon pelanggan (FR-211 Skenario 1 & 2)
   */
  async getCustomerReceivables(tenantId: string) {
    const customers = await this.prisma.customer.findMany({
      where: { tenantId },
      include: {
        ledgers: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
      orderBy: { nama: 'asc' },
    });

    return customers.map((c) => {
      let balance = 0;
      for (const entry of c.ledgers) {
        if (entry.type === LedgerType.CHARGE) balance += entry.amount;
        else if (entry.type === LedgerType.PAYMENT) balance -= entry.amount;
      }

      return {
        id: c.id,
        nama: c.nama,
        noHp: c.no_hp,
        creditLimit: c.creditLimit,
        totalKasbon: Math.max(0, balance),
        history: c.ledgers,
      };
    });
  }

  /**
   * Mencatat transaksi kasbon pelanggan (FR-211 Skenario 1 & 3)
   */
  async recordKasbon(tenantId: string, dto: RecordCustomerKasbonDto) {
    if (!dto.customerName || !dto.customerPhone) {
      throw new BadRequestException(
        'Nama dan No. HP pelanggan wajib diisi untuk transaksi kasbon',
      );
    }

    if (dto.amount <= 0) {
      throw new BadRequestException('Nominal kasbon harus lebih besar dari 0');
    }

    // 1. Ambil atau buat data pelanggan
    let customer = await this.prisma.customer.findUnique({
      where: {
        tenantId_no_hp: {
          tenantId,
          no_hp: dto.customerPhone,
        },
      },
    });

    if (!customer) {
      customer = await this.prisma.customer.create({
        data: {
          tenantId,
          nama: dto.customerName,
          no_hp: dto.customerPhone,
        },
      });
    }

    // 2. Hitung saldo kasbon berjalan
    const ledgers = await this.prisma.customerLedger.findMany({
      where: { customerId: customer.id, tenantId },
    });

    let currentBalance = 0;
    for (const l of ledgers) {
      if (l.type === LedgerType.CHARGE) currentBalance += l.amount;
      else if (l.type === LedgerType.PAYMENT) currentBalance -= l.amount;
    }

    const projectedBalance = currentBalance + dto.amount;

    // 3. Cek credit limit (FR-211 Skenario 3)
    let approverId: string | null = null;
    if (customer.creditLimit && projectedBalance > customer.creditLimit) {
      if (!dto.approverPin) {
        throw new ForbiddenException(
          `Transaksi ini membuat saldo kasbon (Rp${projectedBalance.toLocaleString(
            'id-ID',
          )}) melebihi batas kredit (Rp${customer.creditLimit.toLocaleString(
            'id-ID',
          )}). Memerlukan PIN approval Manager/Owner.`,
        );
      }

      // Validasi PIN Manager/Owner
      const managers = await this.prisma.user.findMany({
        where: {
          tenantId,
          role: { in: [Role.OWNER, Role.MANAGER] },
          approvalPinHash: { not: null },
        },
      });

      let pinValid = false;
      for (const m of managers) {
        if (
          m.approvalPinHash &&
          (await bcrypt.compare(dto.approverPin, m.approvalPinHash))
        ) {
          pinValid = true;
          approverId = m.id;
          break;
        }
      }

      if (!pinValid) {
        throw new ForbiddenException('PIN approval Manager/Owner tidak valid');
      }
    }

    // 4. Catat kasbon di database
    return this.prisma.$transaction(async (tx) => {
      const ledgerEntry = await tx.customerLedger.create({
        data: {
          tenantId,
          customerId: customer.id,
          type: LedgerType.CHARGE,
          amount: dto.amount,
          orderId: dto.orderId || null,
        },
      });

      if (dto.orderId) {
        await tx.order.update({
          where: { id: dto.orderId },
          data: {
            metode_bayar: 'KASBON',
            customerId: customer.id,
          },
        });
      }

      if (approverId) {
        await tx.auditLog.create({
          data: {
            tenantId,
            userId: approverId,
            action: 'EXCEED_CREDIT_LIMIT',
            details: {
              customerId: customer.id,
              customerName: customer.nama,
              amount: dto.amount,
              projectedBalance,
              creditLimit: customer.creditLimit,
            },
          },
        });
      }

      return {
        customerId: customer.id,
        nama: customer.nama,
        amount: dto.amount,
        currentBalance: projectedBalance,
        ledgerId: ledgerEntry.id,
      };
    });
  }

  /**
   * Mencatat pembayaran / cicilan kasbon (FR-211 Skenario 2)
   */
  async payKasbon(
    tenantId: string,
    kasirId: string,
    dto: PayCustomerKasbonDto,
  ) {
    if (dto.amount <= 0) {
      throw new BadRequestException(
        'Nominal pembayaran harus lebih besar dari 0',
      );
    }

    const customer = await this.prisma.customer.findFirst({
      where: { id: dto.customerId, tenantId },
    });
    if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');

    return this.prisma.$transaction(async (tx) => {
      // 1. Catat pembayaran di ledger
      const paymentEntry = await tx.customerLedger.create({
        data: {
          tenantId,
          customerId: customer.id,
          type: LedgerType.PAYMENT,
          amount: dto.amount,
        },
      });

      // 2. Jika bayar tunai, masukkan uang ke kas laci pada shift kasir berjalan (Skenario 2)
      if (dto.paymentMethod === 'TUNAI') {
        const activeShift = await tx.shift.findFirst({
          where: { tenantId, kasirId, waktu_tutup: null },
          orderBy: { waktu_buka: 'desc' },
        });

        if (activeShift) {
          await tx.shift.update({
            where: { id: activeShift.id },
            data: { kas_sistem: { increment: dto.amount } },
          });
        }
      }

      return {
        success: true,
        customerId: customer.id,
        paidAmount: dto.amount,
        paymentId: paymentEntry.id,
      };
    });
  }

  // ==========================================
  // FR-211: HUTANG SUPPLIER (KEWAJIBAN)
  // ==========================================

  /**
   * Menampilkan daftar hutang supplier (FR-211 Skenario 4)
   */
  async getSupplierPayables(tenantId: string) {
    const suppliers = await this.prisma.supplier.findMany({
      where: { tenantId },
      include: {
        supplierLedgers: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    return suppliers.map((s) => {
      let balance = 0;
      for (const entry of s.supplierLedgers) {
        if (entry.type === LedgerType.CHARGE) balance += entry.amount;
        else if (entry.type === LedgerType.PAYMENT) balance -= entry.amount;
      }

      return {
        id: s.id,
        nama: s.nama,
        kontak: s.kontak,
        waPhone: s.waPhone,
        totalHutang: Math.max(0, balance),
        history: s.supplierLedgers,
      };
    });
  }

  /**
   * Mencatat hutang pembelian bahan ke supplier (FR-211 Skenario 4)
   */
  async recordSupplierPayable(tenantId: string, dto: RecordSupplierPayableDto) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: dto.supplierId, tenantId },
    });
    if (!supplier) throw new NotFoundException('Supplier tidak ditemukan');

    return this.prisma.supplierLedger.create({
      data: {
        tenantId,
        supplierId: supplier.id,
        type: LedgerType.CHARGE,
        amount: dto.amount,
        stockInId: dto.stockInId || null,
      },
    });
  }

  /**
   * Mencatat pelunasan hutang supplier (FR-211 Skenario 4)
   * Pelunasan dicatat sebagai arus kas dan TIDAK dihitung sebagai beban pengeluaran laba bersih
   */
  async paySupplierPayable(tenantId: string, dto: PaySupplierPayableDto) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: dto.supplierId, tenantId },
    });
    if (!supplier) throw new NotFoundException('Supplier tidak ditemukan');

    return this.prisma.supplierLedger.create({
      data: {
        tenantId,
        supplierId: supplier.id,
        type: LedgerType.PAYMENT,
        amount: dto.amount,
      },
    });
  }

  /**
   * Menghapus catatan ledger — OWNER & MANAGER only (FR-211 Skenario 5)
   */
  async removeCustomerLedger(tenantId: string, id: string) {
    const entry = await this.prisma.customerLedger.findFirst({
      where: { id, tenantId },
    });
    if (!entry) throw new NotFoundException('Catatan piutang tidak ditemukan');

    return this.prisma.customerLedger.delete({ where: { id } });
  }
}
