import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const tenants = await prisma.tenant.findMany();
  for (const t of tenants) {
    let slug = t.slug;
    if (!slug) {
      slug = t.nama_bisnis
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      await prisma.tenant.update({
        where: { id: t.id },
        data: { slug },
      });
      console.log(`✅ Tenant "${t.nama_bisnis}" updated slug => "${slug}"`);
    } else {
      console.log(`ℹ️ Tenant "${t.nama_bisnis}" already has slug "${slug}"`);
    }

    // Pastikan meja-meja memiliki qrToken unik
    const tables = await prisma.table.findMany({ where: { tenantId: t.id } });
    for (let i = 0; i < tables.length; i++) {
      const tbl = tables[i];
      if (!tbl.qrToken) {
        const qrToken = `meja-${tbl.nomor_meja.toLowerCase().replace(/[^a-z0-9]/g, '')}-${tbl.id.slice(-6)}`;
        await prisma.table.update({
          where: { id: tbl.id },
          data: { qrToken },
        });
        console.log(`   Meja ${tbl.nomor_meja} updated qrToken => "${qrToken}"`);
      }
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
