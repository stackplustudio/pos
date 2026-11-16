import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  UpsertLoyaltyProgramDto,
  AddStampDto,
  RedeemRewardDto,
  OptOutCustomerDto,
} from './dto/loyalty.dto';
import { StampReason } from '@prisma/client';

@Injectable()
export class LoyaltyService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Mengambil / membuat pengaturan program loyalty outlet (FR-213 Skenario 1)
   */
  async getLoyaltyProgram(tenantId: string) {
    if (!tenantId) {
      return null;
    }
    let program = await this.prisma.loyaltyProgram.findUnique({
      where: { tenantId },
    });

    if (!program) {
      // Default: 1 stamp per 25rb, 8 stamp = 1 minuman gratis
      program = await this.prisma.loyaltyProgram.create({
        data: {
          tenantId,
          minSpend: 25000,
          stampsForReward: 8,
          rewardNote: '1 Minuman Gratis',
          isActive: true,
        },
      });
    }

    return program;
  }

  /**
   * Mengatur aturan loyalty program (FR-213 Skenario 1)
   */
  async upsertLoyaltyProgram(tenantId: string, dto: UpsertLoyaltyProgramDto) {
    if (dto.minSpend <= 0 || dto.stampsForReward <= 0) {
      throw new BadRequestException(
        'Batas belanja dan target stamp harus lebih besar dari 0',
      );
    }

    return this.prisma.loyaltyProgram.upsert({
      where: { tenantId },
      create: {
        tenantId,
        minSpend: dto.minSpend,
        stampsForReward: dto.stampsForReward,
        rewardNote: dto.rewardNote,
        isActive: dto.isActive ?? true,
      },
      update: {
        minSpend: dto.minSpend,
        stampsForReward: dto.stampsForReward,
        rewardNote: dto.rewardNote,
        isActive: dto.isActive ?? true,
      },
    });
  }

  /**
   * Menghitung dan menambahkan stamp saat transaksi selesai (FR-213 Skenario 1)
   */
  async addStampForOrder(tenantId: string, dto: AddStampDto) {
    if (!tenantId) {
      return {
        stampsAdded: 0,
        currentStamps: 0,
        message: 'Tenant ID tidak valid',
      };
    }
    const program = await this.getLoyaltyProgram(tenantId);
    if (!program || !program.isActive) {
      return {
        stampsAdded: 0,
        currentStamps: 0,
        message: 'Program loyalty nonaktif',
      };
    }

    const earnedStamps = Math.floor(dto.orderTotal / program.minSpend);
    if (earnedStamps <= 0) {
      return {
        stampsAdded: 0,
        currentStamps: await this.getCustomerStampsCount(
          tenantId,
          dto.customerPhone,
        ),
      };
    }

    let customer = await this.prisma.customer.findUnique({
      where: { tenantId_no_hp: { tenantId, no_hp: dto.customerPhone } },
    });

    if (!customer) {
      customer = await this.prisma.customer.create({
        data: {
          tenantId,
          nama: dto.customerName || 'Pelanggan Setia',
          no_hp: dto.customerPhone,
          marketingConsent: dto.marketingConsent ?? false,
          consentAt: dto.marketingConsent ? new Date() : null,
        },
      });
    }

    await this.prisma.loyaltyStamp.create({
      data: {
        tenantId,
        customerId: customer.id,
        orderId: dto.orderId || null,
        delta: earnedStamps,
        reason: StampReason.EARN,
      },
    });

    const newTotalStamps = await this.getCustomerStampsCount(
      tenantId,
      dto.customerPhone,
    );

    return {
      customerId: customer.id,
      customerName: customer.nama,
      stampsAdded: earnedStamps,
      currentStamps: newTotalStamps,
      canRedeem: newTotalStamps >= program.stampsForReward,
      rewardNote: program.rewardNote,
    };
  }

  /**
   * Klaim reward gratis dengan menukar stamp (FR-213 Skenario 2)
   */
  async redeemReward(tenantId: string, userId: string, dto: RedeemRewardDto) {
    const program = await this.getLoyaltyProgram(tenantId);
    if (!program) {
      throw new BadRequestException('Program loyalty belum diatur untuk tenant ini');
    }
    const customer = await this.prisma.customer.findUnique({
      where: { tenantId_no_hp: { tenantId, no_hp: dto.customerPhone } },
    });
    if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');

    const currentStamps = await this.getCustomerStampsCount(
      tenantId,
      dto.customerPhone,
    );
    if (currentStamps < program.stampsForReward) {
      throw new BadRequestException(
        `Stamp tidak mencukupi (saat ini ${currentStamps}, butuh ${program.stampsForReward})`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Kurangi stamp
      await tx.loyaltyStamp.create({
        data: {
          tenantId,
          customerId: customer.id,
          orderId: dto.orderId || null,
          delta: -program.stampsForReward,
          reason: StampReason.REDEEM,
        },
      });

      // 2. Catat di AuditLog
      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: 'REDEEM_LOYALTY_REWARD',
          details: {
            customerId: customer.id,
            customerPhone: customer.no_hp,
            stampsUsed: program.stampsForReward,
            reward: program.rewardNote,
          },
        },
      });

      const remainingStamps = currentStamps - program.stampsForReward;
      return {
        success: true,
        rewardGranted: program.rewardNote,
        stampsUsed: program.stampsForReward,
        remainingStamps,
      };
    });
  }

  /**
   * Void transaksi: stamp yang diperoleh dari transaksi tersebut ditarik kembali (FR-213 Skenario 3)
   */
  async voidOrderStamps(tenantId: string, orderId: string) {
    const originalStamp = await this.prisma.loyaltyStamp.findFirst({
      where: { tenantId, orderId, reason: StampReason.EARN },
    });

    if (!originalStamp || originalStamp.delta <= 0) {
      return { message: 'Tidak ada stamp yang perlu ditarik' };
    }

    await this.prisma.loyaltyStamp.create({
      data: {
        tenantId,
        customerId: originalStamp.customerId,
        orderId,
        delta: -originalStamp.delta,
        reason: StampReason.VOID,
      },
    });

    return {
      message: 'Stamp berhasil dibatalkan',
      revokedStamps: originalStamp.delta,
    };
  }

  /**
   * Menampilkan daftar siaran promo (hanya pelanggan yang opt-in) (FR-213 Skenario 4)
   */
  async getBroadcastList(
    tenantId: string,
    page = 1,
    limit = 20,
    promoMessage = '',
  ) {
    const skip = (page - 1) * limit;

    // Filter ketat: HANYA pelanggan yang bersedia menerima pesan (opt-in) & BELUM opt-out
    const where = {
      tenantId,
      marketingConsent: true,
      optedOutAt: null,
    };

    const [customers, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { nama: 'asc' },
      }),
      this.prisma.customer.count({ where }),
    ]);

    const defaultMsg =
      promoMessage ||
      'Halo! Nikmati promo spesial minggu ini di outlet kami. Tunjukkan pesan ini untuk diskon 15%!';

    const listWithWaLinks = customers.map((c) => {
      const cleanPhone = c.no_hp.replace(/\D/g, '');
      const personalizedMsg = `Halo Kak ${c.nama}! ${defaultMsg}`;
      const waLink = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(personalizedMsg)}`
        : null;

      return {
        id: c.id,
        nama: c.nama,
        noHp: c.no_hp,
        consentAt: c.consentAt,
        waLink,
      };
    });

    return {
      data: listWithWaLinks,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Menandai pelanggan opt-out dari promo broadcast (FR-213 Skenario 4)
   */
  async optOutCustomer(tenantId: string, dto: OptOutCustomerDto) {
    const customer = await this.prisma.customer.findUnique({
      where: { tenantId_no_hp: { tenantId, no_hp: dto.customerPhone } },
    });
    if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');

    await this.prisma.customer.update({
      where: { id: customer.id },
      data: {
        marketingConsent: false,
        optedOutAt: new Date(),
      },
    });

    return {
      success: true,
      message: `Pelanggan ${customer.nama} berhasil opt-out dari broadcast promo`,
    };
  }

  private async getCustomerStampsCount(
    tenantId: string,
    phone: string,
  ): Promise<number> {
    const customer = await this.prisma.customer.findUnique({
      where: { tenantId_no_hp: { tenantId, no_hp: phone } },
      include: { loyaltyStamps: true },
    });
    if (!customer) return 0;

    const total = customer.loyaltyStamps.reduce((sum, s) => sum + s.delta, 0);
    return Math.max(0, total);
  }
}
