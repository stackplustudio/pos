import { Test, TestingModule } from '@nestjs/testing';
import { TemplatesService } from './templates.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException, ConflictException } from '@nestjs/common';

const mockPrismaService = {
  businessTemplate: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  category: {
    findMany: jest.fn(),
    create: jest.fn(),
  },
  ingredient: {
    findMany: jest.fn(),
    create: jest.fn(),
  },
  menuItem: {
    findMany: jest.fn(),
    create: jest.fn(),
  },
  recipe: {
    createMany: jest.fn(),
  },
  $transaction: jest.fn(),
};

describe('TemplatesService', () => {
  let service: TemplatesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TemplatesService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<TemplatesService>(TemplatesService);
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return list of active templates', async () => {
      const templates = [
        {
          id: '1',
          slug: 'kedai-kopi',
          name: 'Kedai Kopi',
          description: '',
          version: 1,
          updatedAt: new Date(),
        },
      ];
      mockPrismaService.businessTemplate.findMany.mockResolvedValue(templates);
      const result = await service.findAll();
      expect(result).toEqual(templates);
      expect(mockPrismaService.businessTemplate.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { isActive: true } }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a template by slug', async () => {
      const tpl = {
        id: '1',
        slug: 'kedai-kopi',
        name: 'Kedai Kopi',
        isActive: true,
        data: {},
      };
      mockPrismaService.businessTemplate.findUnique.mockResolvedValue(tpl);
      const result = await service.findOne('kedai-kopi');
      expect(result).toEqual(tpl);
    });

    it('should throw NotFoundException if template not found', async () => {
      mockPrismaService.businessTemplate.findUnique.mockResolvedValue(null);
      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if template inactive', async () => {
      mockPrismaService.businessTemplate.findUnique.mockResolvedValue({
        isActive: false,
      });
      await expect(service.findOne('kedai-kopi')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('should create a new template successfully', async () => {
      mockPrismaService.businessTemplate.findUnique.mockResolvedValue(null);
      const created = { id: 'new', slug: 'new-tpl', name: 'New Template' };
      mockPrismaService.businessTemplate.create.mockResolvedValue(created);

      const result = await service.create({
        slug: 'new-tpl',
        name: 'New Template',
        data: {},
      });
      expect(result).toEqual(created);
    });

    it('should throw ConflictException on duplicate slug', async () => {
      mockPrismaService.businessTemplate.findUnique.mockResolvedValue({
        id: 'existing',
      });
      await expect(
        service.create({ slug: 'kedai-kopi', name: 'X', data: {} }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('applyTemplate', () => {
    it('should throw NotFoundException if template not found', async () => {
      mockPrismaService.businessTemplate.findUnique.mockResolvedValue(null);
      await expect(
        service.applyTemplate('tenantId', 'nonexistent'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should apply template and return applied counts', async () => {
      const tplData = {
        categories: [{ name: 'Kopi' }],
        ingredients: [{ name: 'Biji Kopi', satuan: 'gr', stok_minimum: 100 }],
        menuItems: [
          {
            name: 'Es Kopi Susu',
            categoryName: 'Kopi',
            harga_jual: 22000,
            recipes: [{ ingredientName: 'Biji Kopi', jumlah_takaran: 18 }],
          },
        ],
      };

      mockPrismaService.businessTemplate.findUnique.mockResolvedValue({
        id: 'tpl1',
        slug: 'kedai-kopi',
        name: 'Kedai Kopi',
        isActive: true,
        data: tplData,
      });

      mockPrismaService.$transaction.mockImplementation(
        async (fn: (tx: typeof mockPrismaService) => Promise<unknown>) => {
          const txMock = {
            category: {
              findMany: jest.fn().mockResolvedValue([]),
              create: jest
                .fn()
                .mockResolvedValue({ id: 'cat1', nama_kategori: 'Kopi' }),
            },
            ingredient: {
              findMany: jest.fn().mockResolvedValue([]),
              create: jest
                .fn()
                .mockResolvedValue({ id: 'ing1', nama: 'Biji Kopi' }),
            },
            menuItem: {
              findMany: jest.fn().mockResolvedValue([]),
              create: jest.fn().mockResolvedValue({ id: 'menu1' }),
            },
            recipe: { createMany: jest.fn().mockResolvedValue({ count: 1 }) },
          };
          return fn(txMock as unknown as typeof mockPrismaService);
        },
      );

      const result = await service.applyTemplate('tenant1', 'kedai-kopi');
      expect(result.success).toBe(true);
      expect(result.appliedCategories).toBe(1);
      expect(result.appliedIngredients).toBe(1);
      expect(result.appliedMenuItems).toBe(1);
      expect(result.skippedItems).toBe(0);
    });

    it('should skip duplicate menu items and report count', async () => {
      const tplData = {
        categories: [{ name: 'Kopi' }],
        ingredients: [],
        menuItems: [
          {
            name: 'Es Kopi Susu',
            categoryName: 'Kopi',
            harga_jual: 22000,
            recipes: [],
          },
        ],
      };
      mockPrismaService.businessTemplate.findUnique.mockResolvedValue({
        id: 'tpl1',
        slug: 'kedai-kopi',
        name: 'Kedai Kopi',
        isActive: true,
        data: tplData,
      });

      mockPrismaService.$transaction.mockImplementation(
        async (fn: (tx: typeof mockPrismaService) => Promise<unknown>) => {
          const txMock = {
            category: {
              findMany: jest
                .fn()
                .mockResolvedValue([{ id: 'cat1', nama_kategori: 'Kopi' }]),
              create: jest.fn(),
            },
            ingredient: {
              findMany: jest.fn().mockResolvedValue([]),
              create: jest.fn(),
            },
            menuItem: {
              findMany: jest
                .fn()
                .mockResolvedValue([{ nama: 'Es Kopi Susu', id: 'existing' }]),
              create: jest.fn(),
            },
            recipe: { createMany: jest.fn() },
          };
          return fn(txMock as unknown as typeof mockPrismaService);
        },
      );

      const result = await service.applyTemplate('tenant1', 'kedai-kopi');
      expect(result.skippedItems).toBe(1);
      expect(result.appliedMenuItems).toBe(0);
    });
  });
});
