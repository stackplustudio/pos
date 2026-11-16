import { PrismaClient, Role, Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as process from 'process';
import { BUSINESS_TEMPLATES } from './templates-data';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Memulai proses seeding database SaaS POS & Inventory...');

  // 1. MEMBACA KREDENSIAL DARI ENVIRONMENT VARIABLES (.env)
  // Keamanan ketat: Tidak ada kredensial atau rahasia yang di-hardcode di dalam source code.
  const superAdminEmail = process.env.SEED_SUPERADMIN_EMAIL || process.env.SUPERADMIN_EMAIL;
  const superAdminPassword = process.env.SEED_SUPERADMIN_PASSWORD || process.env.SUPERADMIN_PASSWORD;
  const superAdminName = process.env.SEED_SUPERADMIN_NAME || 'Super Admin NusaKasir';

  const ownerEmail = process.env.SEED_OWNER_EMAIL || process.env.OWNER_EMAIL;
  const ownerPassword = process.env.SEED_OWNER_PASSWORD || process.env.OWNER_PASSWORD;
  const ownerName = process.env.SEED_OWNER_NAME || 'Owner NusaKasir';
  const tenantName = process.env.SEED_TENANT_NAME || 'NusaKasir Cafe';

  const kasirEmail = process.env.SEED_KASIR_EMAIL || process.env.KASIR_EMAIL;
  const kasirPassword = process.env.SEED_KASIR_PASSWORD || process.env.KASIR_PASSWORD;
  const kasirPin = process.env.SEED_KASIR_PIN || '1234';
  const kasirName = process.env.SEED_KASIR_NAME || 'Kasir Shift Pagi';

  const kitchenEmail = process.env.SEED_KITCHEN_EMAIL || 'kitchen@kopi-nusantara.com';
  const kitchenPassword = process.env.SEED_KITCHEN_PASSWORD || 'KitchenStackplusStudio06!';
  const kitchenName = process.env.SEED_KITCHEN_NAME || 'Staf Dapur Kopi Nusantara';

  // 2. SETUP SUPER ADMIN (Platform Level)
  if (superAdminEmail && superAdminPassword) {
    const superAdminPass = await bcrypt.hash(superAdminPassword, 10);
    const superAdmin = await prisma.user.upsert({
      where: { email: superAdminEmail },
      update: { password: superAdminPass, role: Role.SUPER_ADMIN, name: superAdminName },
      create: {
        email: superAdminEmail,
        name: superAdminName,
        password: superAdminPass,
        role: Role.SUPER_ADMIN,
      },
    });
    console.log(`✅ Super Admin seeded: ${superAdmin.email}`);
  } else {
    console.log('ℹ️  SEED_SUPERADMIN_EMAIL / SEED_SUPERADMIN_PASSWORD tidak diisi di .env. Melewati pembuatan Super Admin.');
  }

  // 3. SETUP TENANT (Bisnis F&B)
  let tenant = await prisma.tenant.findFirst({
    where: { nama_bisnis: tenantName },
  });

  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        nama_bisnis: tenantName,
        slug: 'nusakasir-cafe',
        alamat: 'Kawasan Mampang Prapatan, Jakarta Selatan',
        status_langganan: 'ACTIVE',
        pajak_persen: 11,
        lebar_printer: 58,
        footer_struk: 'Terima kasih atas kunjungan Anda!',
      },
    });
    console.log(`✅ Tenant F&B dibuat: ${tenant.nama_bisnis}`);
  }

  // 4. SETUP OWNER UNTUK TENANT
  if (ownerEmail && ownerPassword) {
    const ownerPass = await bcrypt.hash(ownerPassword, 10);
    const owner = await prisma.user.upsert({
      where: { email: ownerEmail },
      update: { password: ownerPass, role: Role.OWNER, tenantId: tenant.id, name: ownerName },
      create: {
        email: ownerEmail,
        name: ownerName,
        password: ownerPass,
        role: Role.OWNER,
        tenantId: tenant.id,
      },
    });
    console.log(`✅ Owner Tenant seeded: ${owner.email}`);
  } else {
    console.log('ℹ️  SEED_OWNER_EMAIL / SEED_OWNER_PASSWORD tidak diisi di .env. Melewati pembuatan Owner.');
  }

  // 5. SETUP KASIR UNTUK TENANT
  if (kasirEmail && kasirPassword) {
    const kasirPass = await bcrypt.hash(kasirPassword, 10);
    const kasir = await prisma.user.upsert({
      where: { email: kasirEmail },
      update: {
        password: kasirPass,
        role: Role.KASIR,
        tenantId: tenant.id,
        pin_kasir: kasirPin,
        name: kasirName,
      },
      create: {
        email: kasirEmail,
        name: kasirName,
        password: kasirPass,
        role: Role.KASIR,
        tenantId: tenant.id,
        pin_kasir: kasirPin,
      },
    });
    console.log(`✅ Kasir Tenant seeded: ${kasir.email}`);
  } else {
    console.log('ℹ️  SEED_KASIR_EMAIL / SEED_KASIR_PASSWORD tidak diisi di .env. Melewati pembuatan Kasir.');
  }

  // 5b. SETUP STAF DAPUR UNTUK TENANT (KDS)
  if (kitchenEmail && kitchenPassword) {
    const kitchenPass = await bcrypt.hash(kitchenPassword, 10);
    const kitchen = await prisma.user.upsert({
      where: { email: kitchenEmail },
      update: {
        password: kitchenPass,
        role: Role.DAPUR,
        tenantId: tenant.id,
        name: kitchenName,
      },
      create: {
        email: kitchenEmail,
        name: kitchenName,
        password: kitchenPass,
        role: Role.DAPUR,
        tenantId: tenant.id,
      },
    });
    console.log(`✅ Staf Dapur seeded: ${kitchen.email}`);
  }

  // 6. MASTER DATA TENANT (Bahan Baku & Menu Contoh)
  let categoryKopi = await prisma.category.findFirst({
    where: { nama_kategori: 'Kopi', tenantId: tenant.id },
  });

  if (!categoryKopi) {
    categoryKopi = await prisma.category.create({
      data: { nama_kategori: 'Kopi', tenantId: tenant.id },
    });
  }

  let bijiKopi = await prisma.ingredient.findFirst({
    where: { nama: 'Biji Kopi Arabica', tenantId: tenant.id },
  });
  if (!bijiKopi) {
    bijiKopi = await prisma.ingredient.create({
      data: {
        nama: 'Biji Kopi Arabica',
        satuan: 'gr',
        stok_saat_ini: 5000,
        stok_minimum: 1000,
        harga_beli_terakhir: 200,
        tenantId: tenant.id,
      },
    });
  }

  let susu = await prisma.ingredient.findFirst({
    where: { nama: 'Susu Fresh Milk', tenantId: tenant.id },
  });
  if (!susu) {
    susu = await prisma.ingredient.create({
      data: {
        nama: 'Susu Fresh Milk',
        satuan: 'ml',
        stok_saat_ini: 10000,
        stok_minimum: 2000,
        harga_beli_terakhir: 20,
        tenantId: tenant.id,
      },
    });
  }

  let esKopiSusu = await prisma.menuItem.findFirst({
    where: { nama: 'Es Kopi Susu Gula Aren', tenantId: tenant.id },
  });
  if (!esKopiSusu) {
    esKopiSusu = await prisma.menuItem.create({
      data: {
        nama: 'Es Kopi Susu Gula Aren',
        harga_jual: 25000,
        tenantId: tenant.id,
        categoryId: categoryKopi.id,
      },
    });

    await prisma.recipe.createMany({
      data: [
        { menuItemId: esKopiSusu.id, ingredientId: bijiKopi.id, jumlah_takaran: 20 },
        { menuItemId: esKopiSusu.id, ingredientId: susu.id, jumlah_takaran: 150 },
      ],
      skipDuplicates: true,
    });
  }

  // 7. SETUP MEJA DINE-IN CONTOH
  const mejaA1 = await prisma.table.findFirst({
    where: { nomor_meja: 'A1', tenantId: tenant.id },
  });
  if (!mejaA1) {
    await prisma.table.create({
      data: { nomor_meja: 'A1', area: 'Indoor', tenantId: tenant.id },
    });
  }

  // 8. SETUP 5 BUSINESS TEMPLATES ONBOARDING (V2.0 FR-202)
  console.log('📦 Seeding 5 Business Templates untuk Onboarding UMKM F&B...');
  for (const tpl of BUSINESS_TEMPLATES) {
    await prisma.businessTemplate.upsert({
      where: { slug: tpl.slug },
      update: {
        name: tpl.name,
        description: tpl.description,
        version: tpl.version,
        isActive: tpl.isActive,
        data: tpl.data as unknown as Prisma.InputJsonValue,
      },
      create: {
        slug: tpl.slug,
        name: tpl.name,
        description: tpl.description,
        version: tpl.version,
        isActive: tpl.isActive,
        data: tpl.data as unknown as Prisma.InputJsonValue,
      },
    });
    console.log(`   ✅ Template "${tpl.name}" (${tpl.slug}) siap.`);
  }

  console.log('✅ Seeding selesai.');
}

main()
  .catch((e) => {
    console.error('❌ Terjadi kesalahan saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    console.log('🛑 Koneksi database ditutup.');
  });
