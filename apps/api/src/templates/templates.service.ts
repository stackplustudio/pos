import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTemplateDto } from './dto/create-template.dto';

interface TemplateDataStructure {
  categories?: Array<{ name: string }>;
  ingredients?: Array<{
    name: string;
    satuan: string;
    stok_minimum?: number;
    harga_beli_terakhir?: number | null;
    parLevel?: number | null;
  }>;
  menuItems?: Array<{
    name: string;
    categoryName: string;
    harga_jual: number;
    targetMarginBps?: number;
    recipes?: Array<{
      ingredientName: string;
      jumlah_takaran: number;
      note?: string;
    }>;
  }>;
}

@Injectable()
export class TemplatesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.businessTemplate.findMany({
      where: { isActive: true },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        version: true,
        updatedAt: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(slug: string) {
    const template = await this.prisma.businessTemplate.findUnique({
      where: { slug },
    });

    if (!template || !template.isActive) {
      throw new NotFoundException(`Template "${slug}" tidak ditemukan`);
    }

    return template;
  }

  async create(createDto: CreateTemplateDto) {
    const existing = await this.prisma.businessTemplate.findUnique({
      where: { slug: createDto.slug },
    });
    if (existing) {
      throw new ConflictException(
        `Template dengan slug "${createDto.slug}" sudah ada`,
      );
    }

    return this.prisma.businessTemplate.create({
      data: {
        slug: createDto.slug,
        name: createDto.name,
        description: createDto.description,
        data: createDto.data,
        version: createDto.version || 1,
      },
    });
  }

  async applyTemplate(tenantId: string, slug: string) {
    const template = await this.prisma.businessTemplate.findUnique({
      where: { slug },
    });

    if (!template || !template.isActive) {
      throw new NotFoundException(
        `Template "${slug}" tidak ditemukan atau tidak aktif`,
      );
    }

    const tplData = (template.data || {}) as TemplateDataStructure;
    const categoriesData = tplData.categories || [];
    const ingredientsData = tplData.ingredients || [];
    const menuItemsData = tplData.menuItems || [];

    return this.prisma.$transaction(async (tx) => {
      // 1. Sinkronisasi Kategori (hindari duplikasi berdasarkan nama)
      const existingCategories = await tx.category.findMany({
        where: { tenantId },
      });
      const categoryMap = new Map<string, string>();
      for (const cat of existingCategories) {
        categoryMap.set(cat.nama_kategori.toLowerCase().trim(), cat.id);
      }

      let createdCategoriesCount = 0;
      for (const cat of categoriesData) {
        const normalized = cat.name.toLowerCase().trim();
        if (!categoryMap.has(normalized)) {
          const newCat = await tx.category.create({
            data: {
              nama_kategori: cat.name,
              tenantId,
            },
          });
          categoryMap.set(normalized, newCat.id);
          createdCategoriesCount++;
        }
      }

      // 2. Sinkronisasi Bahan Baku (stok awal 0, harga_beli null/0 sesuai PRD)
      const existingIngredients = await tx.ingredient.findMany({
        where: { tenantId },
      });
      const ingredientMap = new Map<string, string>();
      for (const ing of existingIngredients) {
        ingredientMap.set(ing.nama.toLowerCase().trim(), ing.id);
      }

      let createdIngredientsCount = 0;
      for (const ing of ingredientsData) {
        const normalized = ing.name.toLowerCase().trim();
        if (!ingredientMap.has(normalized)) {
          const newIng = await tx.ingredient.create({
            data: {
              nama: ing.name,
              satuan: ing.satuan,
              stok_saat_ini: 0, // PRD FR-202 Skenario 1: stok awal 0
              stok_minimum: ing.stok_minimum || 0,
              harga_beli_terakhir: undefined, // PRD Skenario 2: HPP belum lengkap sampai harga diisi
              parLevel: ing.parLevel ? ing.parLevel : undefined,
              tenantId,
            },
          });
          ingredientMap.set(normalized, newIng.id);
          createdIngredientsCount++;
        }
      }

      // 3. Sinkronisasi Menu Item & Resep
      const existingMenuItems = await tx.menuItem.findMany({
        where: { tenantId },
      });
      const existingMenuNames = new Set(
        existingMenuItems.map((m) => m.nama.toLowerCase().trim()),
      );

      let createdMenuItemsCount = 0;
      let skippedCount = 0;

      for (const item of menuItemsData) {
        const normalized = item.name.toLowerCase().trim();
        if (existingMenuNames.has(normalized)) {
          skippedCount++;
          continue;
        }

        const catId = categoryMap.get(item.categoryName.toLowerCase().trim());
        if (!catId) {
          continue;
        }

        const menuItem = await tx.menuItem.create({
          data: {
            nama: item.name,
            harga_jual: item.harga_jual,
            targetMarginBps: item.targetMarginBps || null,
            categoryId: catId,
            tenantId,
          },
        });

        if (item.recipes && item.recipes.length > 0) {
          const recipeRecords = [];
          for (const r of item.recipes) {
            const ingId = ingredientMap.get(
              r.ingredientName.toLowerCase().trim(),
            );
            if (ingId) {
              recipeRecords.push({
                menuItemId: menuItem.id,
                ingredientId: ingId,
                jumlah_takaran: r.jumlah_takaran,
              });
            }
          }

          if (recipeRecords.length > 0) {
            await tx.recipe.createMany({
              data: recipeRecords,
              skipDuplicates: true,
            });
          }
        }

        existingMenuNames.add(normalized);
        createdMenuItemsCount++;
      }

      return {
        success: true,
        message: 'Template berhasil diterapkan',
        templateName: template.name,
        slug: template.slug,
        appliedCategories: createdCategoriesCount,
        appliedIngredients: createdIngredientsCount,
        appliedMenuItems: createdMenuItemsCount,
        skippedItems: skippedCount,
      };
    });
  }
}
