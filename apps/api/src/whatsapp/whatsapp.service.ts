import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MessageStatus, MessageType } from '@prisma/client';
import { randomBytes } from 'crypto';

export interface PhoneNormalizeResult {
  normalized: string;
  isValid: boolean;
}

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Normalisasi nomor HP Indonesia ke format 628xxx (FR-201 Skenario 1)
   */
  normalizePhone(phone: string): PhoneNormalizeResult {
    const cleaned = phone.replace(/[\s\-().]/g, '');

    if (!cleaned || cleaned.length < 8) {
      return { normalized: cleaned, isValid: false };
    }

    let normalized = cleaned;

    if (cleaned.startsWith('0')) {
      normalized = '62' + cleaned.slice(1);
    } else if (cleaned.startsWith('+62')) {
      normalized = '62' + cleaned.slice(3);
    } else if (!cleaned.startsWith('62')) {
      normalized = '62' + cleaned;
    }

    const isValid = /^628\d{7,13}$/.test(normalized);
    return { normalized, isValid };
  }

  /**
   * Antrian struk WhatsApp ke pelanggan (FR-201 Skenario 1)
   * Enqueue async — tidak memblokir kasir
   */
  async enqueueReceipt(
    tenantId: string,
    orderId: string,
    toPhone: string,
    body: string,
  ) {
    const { normalized, isValid } = this.normalizePhone(toPhone);

    if (!isValid) {
      this.logger.warn(
        `Nomor tidak valid diabaikan: ${toPhone.slice(0, 4)}***`,
      );
      return { queued: false, reason: 'nomor_tidak_valid' };
    }

    // Buat receipt link token acak (30 hari kedaluwarsa) — FR-201
    const token = randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await this.prisma.$transaction([
      this.prisma.whatsAppMessage.create({
        data: {
          tenantId,
          type: MessageType.RECEIPT,
          toPhone: normalized,
          orderId,
          body,
          status: MessageStatus.QUEUED,
        },
      }),
      this.prisma.receiptLink.upsert({
        where: { orderId },
        update: { token, expiresAt },
        create: { tenantId, orderId, token, expiresAt },
      }),
    ]);

    return { queued: true, receiptToken: token };
  }

  /**
   * Ambil pesan QUEUED untuk diproses worker terjadwal
   */
  async getQueuedMessages(limit = 50) {
    return this.prisma.whatsAppMessage.findMany({
      where: { status: MessageStatus.QUEUED, attempts: { lt: 3 } },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });
  }

  /**
   * Tandai pesan sebagai SENT
   */
  async markSent(messageId: string, providerMessageId?: string) {
    return this.prisma.whatsAppMessage.update({
      where: { id: messageId },
      data: {
        status: MessageStatus.SENT,
        sentAt: new Date(),
        providerMessageId,
      },
    });
  }

  /**
   * Tandai pesan FAILED atau increment attempt (FR-201 Skenario 3: retry max 3x)
   */
  async markFailedOrRetry(messageId: string, error: string) {
    const message = await this.prisma.whatsAppMessage.findUnique({
      where: { id: messageId },
    });

    if (!message) throw new NotFoundException('Pesan tidak ditemukan');

    const newAttempts = (message.attempts || 0) + 1;
    const isFinal = newAttempts >= 3;

    return this.prisma.whatsAppMessage.update({
      where: { id: messageId },
      data: {
        attempts: newAttempts,
        status: isFinal ? MessageStatus.FAILED : MessageStatus.QUEUED,
        error: error,
      },
    });
  }

  /**
   * Ambil struk publik berdasarkan token (FR-201 — tidak tampilkan HP penuh)
   */
  async getReceiptByToken(token: string) {
    const link = await this.prisma.receiptLink.findUnique({
      where: { token },
    });

    if (!link) throw new NotFoundException('Struk tidak ditemukan');

    if (link.expiresAt < new Date()) {
      throw new ForbiddenException('Link struk sudah kedaluwarsa');
    }

    // Ambil order info tanpa data sensitif HP pelanggan
    const order = await this.prisma.order.findUnique({
      where: { id: link.orderId },
      select: {
        id: true,
        total: true,
        tipe: true,
        status: true,
        channel: true,
        createdAt: true,
        orderItems: {
          select: {
            qty: true,
            harga: true,
            menuItem: { select: { nama: true } },
          },
        },
        tenant: {
          select: {
            nama_bisnis: true,
            footer_struk: true,
          },
        },
      },
    });

    if (!order) throw new NotFoundException('Data order tidak ditemukan');

    return { order, expiresAt: link.expiresAt };
  }

  /**
   * Ambil pengaturan WhatsApp tenant
   */
  async getSettings(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        waReportEnabled: true,
        waReportHour: true,
        ownerWaPhone: true,
      },
    });

    if (!tenant) throw new NotFoundException('Tenant tidak ditemukan');
    return tenant;
  }

  /**
   * Update pengaturan WhatsApp — OWNER only (FR-201 Skenario 4)
   */
  async updateSettings(
    tenantId: string,
    settings: {
      waReportEnabled?: boolean;
      waReportHour?: number;
      ownerWaPhone?: string;
    },
  ) {
    return this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        waReportEnabled: settings.waReportEnabled,
        waReportHour: settings.waReportHour,
        ownerWaPhone: settings.ownerWaPhone,
      },
      select: { waReportEnabled: true, waReportHour: true, ownerWaPhone: true },
    });
  }

  /**
   * List riwayat pesan WhatsApp tenant
   */
  async listMessages(tenantId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.whatsAppMessage.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          type: true,
          status: true,
          attempts: true,
          createdAt: true,
          sentAt: true,
          error: true,
          orderId: true,
          // PRIVASI: tidak tampilkan nomor HP penuh
        },
      }),
      this.prisma.whatsAppMessage.count({ where: { tenantId } }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
