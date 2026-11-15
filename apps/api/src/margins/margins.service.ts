import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ApplySuggestedPriceDto } from './dto/margins.dto';

@Injectable()
export class MarginsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Menghitung ulang margin semua menu dan mendeteksi margin turun di bawah target (FR-210 Skenario 1 & 3)
   */
  async getMarginAlerts(tenantId: string) {
    const defaultTargetMarginBps = 4000; // 40%

    const menuItems = await this.prisma.menuItem.findMany({
      where: { tenantId, status: true },
      include: {
        recipes: {
          include: {
            ingredient: {
              select: {
                id: true,
                nama: true,
                harga_beli_terakhir: true,
                satuan: true,
              },
            },
          },
        },
      },
    });

    const alerts: Array<{
      menuItemId: string;
      nama: string;
      hargaJual: number;
      hpp: number;
      targetMarginBps: number;
      currentMarginBps: number;
      suggestedPrice: number;
      isMarginDown: boolean;
      marginGapBps: number;
    }> = [];

    const incompleteHppMenus: Array<{
      menuItemId: string;
      nama: string;
      missingIngredients: string[];
    }> = [];

    for (const menu of menuItems) {
      if (!menu.recipes || menu.recipes.length === 0) {
        continue;
      }

      let isComplete = true;
      let totalHpp = 0;
      const missingIngredients: string[] = [];

      for (const r of menu.recipes) {
        const hargaBeli = r.ingredient.harga_beli_terakhir;
        if (hargaBeli === null || hargaBeli === undefined) {
          isComplete = false;
          missingIngredients.push(r.ingredient.nama);
        } else {
          totalHpp += hargaBeli * Number(r.jumlah_takaran);
        }
      }

      // Skenario 3: Jika bahan tanpa harga beli -> HPP belum lengkap, tidak masuk alert
      if (!isComplete) {
        incompleteHppMenus.push({
          menuItemId: menu.id,
          nama: menu.nama,
          missingIngredients,
        });
        continue;
      }

      const targetBps = menu.targetMarginBps ?? defaultTargetMarginBps;
      const currentMarginBps =
        menu.harga_jual > 0
          ? Math.round(((menu.harga_jual - totalHpp) / menu.harga_jual) * 10000)
          : 0;

      const isMarginDown = currentMarginBps < targetBps;

      // Skenario 2: Saran harga jual = HPP / (1 - targetMargin), dibulatkan ke kelipatan Rp500
      const targetMarginDecimal = targetBps / 10000;
      const rawSuggested = totalHpp / (1 - targetMarginDecimal);
      const suggestedPrice = Math.ceil(rawSuggested / 500) * 500;

      if (isMarginDown) {
        alerts.push({
          menuItemId: menu.id,
          nama: menu.nama,
          hargaJual: menu.harga_jual,
          hpp: Math.round(totalHpp),
          targetMarginBps: targetBps,
          currentMarginBps,
          suggestedPrice,
          isMarginDown: true,
          marginGapBps: targetBps - currentMarginBps,
        });
      }
    }

    // Urutkan dari penurunan margin terparah (gap terbesar)
    alerts.sort((a, b) => b.marginGapBps - a.marginGapBps);

    return {
      alertsCount: alerts.length,
      alerts,
      incompleteHppCount: incompleteHppMenus.length,
      incompleteHppMenus,
    };
  }

  /**
   * Menghitung saran harga jual untuk 1 menu (FR-210 Skenario 2)
   */
  async getSuggestedPrice(tenantId: string, menuItemId: string) {
    const menu = await this.prisma.menuItem.findFirst({
      where: { id: menuItemId, tenantId },
      include: {
        recipes: {
          include: {
            ingredient: true,
          },
        },
      },
    });
    if (!menu) throw new NotFoundException('Menu item tidak ditemukan');

    let totalHpp = 0;
    for (const r of menu.recipes) {
      const hargaBeli = r.ingredient.harga_beli_terakhir;
      if (hargaBeli === null || hargaBeli === undefined) {
        throw new BadRequestException(
          'HPP belum lengkap (ada bahan baku belum memiliki harga beli)',
        );
      }
      totalHpp += hargaBeli * Number(r.jumlah_takaran);
    }

    const targetBps = menu.targetMarginBps ?? 4000; // 40% default
    const targetDecimal = targetBps / 10000;
    const rawSuggested = totalHpp / (1 - targetDecimal);
    const suggestedPrice = Math.ceil(rawSuggested / 500) * 500;

    return {
      menuItemId: menu.id,
      nama: menu.nama,
      currentPrice: menu.harga_jual,
      hpp: Math.round(totalHpp),
      targetMarginBps: targetBps,
      suggestedPrice,
    };
  }

  /**
   * Menerapkan harga jual baru dan mencatat riwayat (FR-210 Skenario 2)
   */
  async applySuggestedPrice(
    tenantId: string,
    userId: string,
    dto: ApplySuggestedPriceDto,
  ) {
    const menu = await this.prisma.menuItem.findFirst({
      where: { id: dto.menuItemId, tenantId },
    });
    if (!menu) throw new NotFoundException('Menu item tidak ditemukan');

    const oldPrice = menu.harga_jual;

    return this.prisma.$transaction(async (tx) => {
      // 1. Update harga jual menu
      const updatedMenu = await tx.menuItem.update({
        where: { id: menu.id },
        data: { harga_jual: dto.newPrice },
      });

      // 2. Simpan riwayat perubahan harga
      await tx.menuPriceHistory.create({
        data: {
          tenantId,
          menuItemId: menu.id,
          oldPrice,
          newPrice: dto.newPrice,
          changedById: userId,
          reason: dto.reason || 'Penyesuaian saran margin',
        },
      });

      return {
        menuItemId: updatedMenu.id,
        nama: updatedMenu.nama,
        oldPrice,
        newPrice: dto.newPrice,
      };
    });
  }
}
