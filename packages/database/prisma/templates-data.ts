export interface TemplateRecipeItem {
  ingredientName: string;
  jumlah_takaran: number;
  note?: string;
}

export interface TemplateMenuItem {
  name: string;
  categoryName: string;
  harga_jual: number;
  targetMarginBps?: number;
  recipes: TemplateRecipeItem[];
}

export interface TemplateIngredient {
  name: string;
  satuan: string;
  stok_minimum: number;
  harga_beli_terakhir: number | null;
  parLevel?: number;
}

export interface TemplateCategory {
  name: string;
}

export interface BusinessTemplateData {
  categories: TemplateCategory[];
  ingredients: TemplateIngredient[];
  menuItems: TemplateMenuItem[];
}

export interface BusinessTemplateSeed {
  slug: string;
  name: string;
  description: string;
  version: number;
  isActive: boolean;
  data: BusinessTemplateData;
}

export const BUSINESS_TEMPLATES: BusinessTemplateSeed[] = [
  {
    slug: 'kedai-kopi',
    name: 'Kedai Kopi & Coffee Shop',
    description: 'Template operasional lengkap untuk kedai kopi: menu espresso-based, manual brew, non-coffee, beserta resep takaran standar dan bahan baku dasar.',
    version: 1,
    isActive: true,
    data: {
      categories: [
        { name: 'Espresso Based' },
        { name: 'Signature Coffee' },
        { name: 'Non-Coffee' },
        { name: 'Camilan Kopi' },
      ],
      ingredients: [
        { name: 'Biji Kopi House Blend (Espresso)', satuan: 'gr', stok_minimum: 1000, harga_beli_terakhir: null, parLevel: 5000 },
        { name: 'Susu Fresh Milk UHT', satuan: 'ml', stok_minimum: 5000, harga_beli_terakhir: null, parLevel: 20000 },
        { name: 'Sirup Gula Aren Cair', satuan: 'ml', stok_minimum: 1000, harga_beli_terakhir: null, parLevel: 5000 },
        { name: 'Kental Manis', satuan: 'gr', stok_minimum: 1000, harga_beli_terakhir: null, parLevel: 3000 },
        { name: 'Bubuk Matcha Premium', satuan: 'gr', stok_minimum: 500, harga_beli_terakhir: null, parLevel: 2000 },
        { name: 'Bubuk Cokelat Murni', satuan: 'gr', stok_minimum: 500, harga_beli_terakhir: null, parLevel: 2000 },
        { name: 'Biji Kopi Arabica Single Origin', satuan: 'gr', stok_minimum: 500, harga_beli_terakhir: null, parLevel: 2000 },
        { name: 'Cup 16oz + Tutup + Sedotan', satuan: 'pcs', stok_minimum: 100, harga_beli_terakhir: null, parLevel: 500 },
      ],
      menuItems: [
        {
          name: 'Americano / Long Black',
          categoryName: 'Espresso Based',
          harga_jual: 18000,
          targetMarginBps: 7000,
          recipes: [
            { ingredientName: 'Biji Kopi House Blend (Espresso)', jumlah_takaran: 18, note: 'estimasi double shot' },
            { ingredientName: 'Cup 16oz + Tutup + Sedotan', jumlah_takaran: 1 },
          ],
        },
        {
          name: 'Caffe Latte',
          categoryName: 'Espresso Based',
          harga_jual: 24000,
          targetMarginBps: 6000,
          recipes: [
            { ingredientName: 'Biji Kopi House Blend (Espresso)', jumlah_takaran: 18, note: 'estimasi double shot' },
            { ingredientName: 'Susu Fresh Milk UHT', jumlah_takaran: 180, note: 'estimasi steaming' },
            { ingredientName: 'Cup 16oz + Tutup + Sedotan', jumlah_takaran: 1 },
          ],
        },
        {
          name: 'Es Kopi Susu Gula Aren',
          categoryName: 'Signature Coffee',
          harga_jual: 22000,
          targetMarginBps: 6500,
          recipes: [
            { ingredientName: 'Biji Kopi House Blend (Espresso)', jumlah_takaran: 18, note: 'estimasi double shot' },
            { ingredientName: 'Susu Fresh Milk UHT', jumlah_takaran: 120, note: 'estimasi' },
            { ingredientName: 'Sirup Gula Aren Cair', jumlah_takaran: 25, note: 'estimasi' },
            { ingredientName: 'Cup 16oz + Tutup + Sedotan', jumlah_takaran: 1 },
          ],
        },
        {
          name: 'Matcha Latte Dingin',
          categoryName: 'Non-Coffee',
          harga_jual: 25000,
          targetMarginBps: 5500,
          recipes: [
            { ingredientName: 'Bubuk Matcha Premium', jumlah_takaran: 15, note: 'estimasi takaran' },
            { ingredientName: 'Susu Fresh Milk UHT', jumlah_takaran: 150, note: 'estimasi' },
            { ingredientName: 'Sirup Gula Aren Cair', jumlah_takaran: 15, note: 'estimasi' },
            { ingredientName: 'Cup 16oz + Tutup + Sedotan', jumlah_takaran: 1 },
          ],
        },
        {
          name: 'Chocolate Signature Ice',
          categoryName: 'Non-Coffee',
          harga_jual: 23000,
          targetMarginBps: 6000,
          recipes: [
            { ingredientName: 'Bubuk Cokelat Murni', jumlah_takaran: 20, note: 'estimasi takaran' },
            { ingredientName: 'Susu Fresh Milk UHT', jumlah_takaran: 140, note: 'estimasi' },
            { ingredientName: 'Kental Manis', jumlah_takaran: 20, note: 'estimasi' },
            { ingredientName: 'Cup 16oz + Tutup + Sedotan', jumlah_takaran: 1 },
          ],
        },
        {
          name: 'Manual Brew V60 Arabica',
          categoryName: 'Espresso Based',
          harga_jual: 26000,
          targetMarginBps: 7500,
          recipes: [
            { ingredientName: 'Biji Kopi Arabica Single Origin', jumlah_takaran: 15, note: 'estimasi rasio 1:15' },
            { ingredientName: 'Cup 16oz + Tutup + Sedotan', jumlah_takaran: 1 },
          ],
        },
      ],
    },
  },
  {
    slug: 'ayam-geprek',
    name: 'Ayam Geprek & Fried Chicken',
    description: 'Template bisnis olahan ayam cepat saji & geprek: potongan ayam marinasi, tepung bumbu, aneka varian sambal, paket nasi, dan minuman pelengkap.',
    version: 1,
    isActive: true,
    data: {
      categories: [
        { name: 'Paket Geprek' },
        { name: 'A La Carte Ayam' },
        { name: 'Aneka Sambal' },
        { name: 'Minuman' },
      ],
      ingredients: [
        { name: 'Ayam Potong Marinasi (Parting 8)', satuan: 'potong', stok_minimum: 20, harga_beli_terakhir: null, parLevel: 100 },
        { name: 'Tepung Crispy Bumbu', satuan: 'gr', stok_minimum: 2000, harga_beli_terakhir: null, parLevel: 10000 },
        { name: 'Minyak Goreng Sawit', satuan: 'ml', stok_minimum: 5000, harga_beli_terakhir: null, parLevel: 25000 },
        { name: 'Beras Medium / Premium', satuan: 'gr', stok_minimum: 5000, harga_beli_terakhir: null, parLevel: 25000 },
        { name: 'Cabai Rawit Merah', satuan: 'gr', stok_minimum: 500, harga_beli_terakhir: null, parLevel: 3000 },
        { name: 'Bawang Putih', satuan: 'gr', stok_minimum: 300, harga_beli_terakhir: null, parLevel: 2000 },
        { name: 'Keju Mozarella Parut', satuan: 'gr', stok_minimum: 250, harga_beli_terakhir: null, parLevel: 1500 },
        { name: 'Teh Celup Celup Kemasan', satuan: 'kantong', stok_minimum: 50, harga_beli_terakhir: null, parLevel: 200 },
        { name: 'Gula Pasir', satuan: 'gr', stok_minimum: 1000, harga_beli_terakhir: null, parLevel: 5000 },
        { name: 'Kotak / Box Takeaway Kemasan', satuan: 'pcs', stok_minimum: 50, harga_beli_terakhir: null, parLevel: 300 },
      ],
      menuItems: [
        {
          name: 'Paket Geprek Original + Nasi + Es Teh',
          categoryName: 'Paket Geprek',
          harga_jual: 22000,
          targetMarginBps: 5000,
          recipes: [
            { ingredientName: 'Ayam Potong Marinasi (Parting 8)', jumlah_takaran: 1, note: 'estimasi 1 potong' },
            { ingredientName: 'Tepung Crispy Bumbu', jumlah_takaran: 50, note: 'estimasi penepungan' },
            { ingredientName: 'Minyak Goreng Sawit', jumlah_takaran: 30, note: 'estimasi susut goreng' },
            { ingredientName: 'Beras Medium / Premium', jumlah_takaran: 80, note: 'estimasi 1 porsi nasi matang 150gr' },
            { ingredientName: 'Cabai Rawit Merah', jumlah_takaran: 20, note: 'estimasi sambal lv 1-3' },
            { ingredientName: 'Bawang Putih', jumlah_takaran: 5, note: 'estimasi' },
            { ingredientName: 'Teh Celup Celup Kemasan', jumlah_takaran: 1 },
            { ingredientName: 'Gula Pasir', jumlah_takaran: 15 },
            { ingredientName: 'Kotak / Box Takeaway Kemasan', jumlah_takaran: 1 },
          ],
        },
        {
          name: 'Paket Geprek Keju Mozarella + Nasi',
          categoryName: 'Paket Geprek',
          harga_jual: 28000,
          targetMarginBps: 4500,
          recipes: [
            { ingredientName: 'Ayam Potong Marinasi (Parting 8)', jumlah_takaran: 1 },
            { ingredientName: 'Tepung Crispy Bumbu', jumlah_takaran: 50 },
            { ingredientName: 'Minyak Goreng Sawit', jumlah_takaran: 30 },
            { ingredientName: 'Beras Medium / Premium', jumlah_takaran: 80 },
            { ingredientName: 'Cabai Rawit Merah', jumlah_takaran: 20 },
            { ingredientName: 'Keju Mozarella Parut', jumlah_takaran: 35, note: 'estimasi torching' },
            { ingredientName: 'Kotak / Box Takeaway Kemasan', jumlah_takaran: 1 },
          ],
        },
        {
          name: 'Ayam Geprek Sambal Korek (Ala Carte)',
          categoryName: 'A La Carte Ayam',
          harga_jual: 16000,
          targetMarginBps: 5000,
          recipes: [
            { ingredientName: 'Ayam Potong Marinasi (Parting 8)', jumlah_takaran: 1 },
            { ingredientName: 'Tepung Crispy Bumbu', jumlah_takaran: 50 },
            { ingredientName: 'Minyak Goreng Sawit', jumlah_takaran: 30 },
            { ingredientName: 'Cabai Rawit Merah', jumlah_takaran: 25 },
            { ingredientName: 'Bawang Putih', jumlah_takaran: 5 },
          ],
        },
        {
          name: 'Es Teh Manis Jumbo',
          categoryName: 'Minuman',
          harga_jual: 5000,
          targetMarginBps: 7000,
          recipes: [
            { ingredientName: 'Teh Celup Celup Kemasan', jumlah_takaran: 1 },
            { ingredientName: 'Gula Pasir', jumlah_takaran: 25 },
          ],
        },
      ],
    },
  },
  {
    slug: 'warteg',
    name: 'Warteg Modern & Rumah Makan Rames',
    description: 'Template rumah makan rames/warteg serba guna: olahan lauk hewani, aneka sayuran tumis, tahu/tempe, telur balado, sambal terasi, dan nasi rames.',
    version: 1,
    isActive: true,
    data: {
      categories: [
        { name: 'Lauk Utama' },
        { name: 'Sayur & Tumisan' },
        { name: 'Lauk Pelengkap' },
        { name: 'Minuman Tradisional' },
      ],
      ingredients: [
        { name: 'Ikan Tongkol Segar', satuan: 'gr', stok_minimum: 1000, harga_beli_terakhir: null, parLevel: 5000 },
        { name: 'Daging Ayam Pejantan / Broiler', satuan: 'gr', stok_minimum: 1000, harga_beli_terakhir: null, parLevel: 6000 },
        { name: 'Telur Ayam Negeri', satuan: 'butir', stok_minimum: 30, harga_beli_terakhir: null, parLevel: 150 },
        { name: 'Tempe Kedelai Balok', satuan: 'papan', stok_minimum: 5, harga_beli_terakhir: null, parLevel: 25 },
        { name: 'Tahu Putih Segar', satuan: 'potong', stok_minimum: 20, harga_beli_terakhir: null, parLevel: 100 },
        { name: 'Kacang Panjang Segar', satuan: 'gr', stok_minimum: 500, harga_beli_terakhir: null, parLevel: 3000 },
        { name: 'Beras Ramos Super', satuan: 'gr', stok_minimum: 5000, harga_beli_terakhir: null, parLevel: 50000 },
        { name: 'Minyak Goreng', satuan: 'ml', stok_minimum: 3000, harga_beli_terakhir: null, parLevel: 20000 },
        { name: 'Bumbu Racik Balado Merah', satuan: 'gr', stok_minimum: 500, harga_beli_terakhir: null, parLevel: 3000 },
      ],
      menuItems: [
        {
          name: 'Nasi Rames Komplit (Ayam + Sayur + Orek)',
          categoryName: 'Lauk Utama',
          harga_jual: 24000,
          targetMarginBps: 4500,
          recipes: [
            { ingredientName: 'Beras Ramos Super', jumlah_takaran: 90, note: 'estimasi 1 porsi nasi' },
            { ingredientName: 'Daging Ayam Pejantan / Broiler', jumlah_takaran: 120, note: 'estimasi 1 potong' },
            { ingredientName: 'Tempe Kedelai Balok', jumlah_takaran: 0.1, note: 'estimasi 1 porsi orek' },
            { ingredientName: 'Kacang Panjang Segar', jumlah_takaran: 40, note: 'estimasi 1 sendok sayur' },
            { ingredientName: 'Minyak Goreng', jumlah_takaran: 20 },
          ],
        },
        {
          name: 'Tongkol Balado Pedas Manis',
          categoryName: 'Lauk Utama',
          harga_jual: 12000,
          targetMarginBps: 5000,
          recipes: [
            { ingredientName: 'Ikan Tongkol Segar', jumlah_takaran: 100, note: 'estimasi 1 iris' },
            { ingredientName: 'Bumbu Racik Balado Merah', jumlah_takaran: 25 },
            { ingredientName: 'Minyak Goreng', jumlah_takaran: 15 },
          ],
        },
        {
          name: 'Telur Balado Buah',
          categoryName: 'Lauk Pelengkap',
          harga_jual: 6000,
          targetMarginBps: 4000,
          recipes: [
            { ingredientName: 'Telur Ayam Negeri', jumlah_takaran: 1 },
            { ingredientName: 'Bumbu Racik Balado Merah', jumlah_takaran: 20 },
            { ingredientName: 'Minyak Goreng', jumlah_takaran: 10 },
          ],
        },
        {
          name: 'Orek Tempe Manis Gurih (1 Porsi)',
          categoryName: 'Sayur & Tumisan',
          harga_jual: 4000,
          targetMarginBps: 5500,
          recipes: [
            { ingredientName: 'Tempe Kedelai Balok', jumlah_takaran: 0.2, note: 'estimasi 1/5 papan' },
            { ingredientName: 'Minyak Goreng', jumlah_takaran: 10 },
          ],
        },
      ],
    },
  },
  {
    slug: 'bakso-mie',
    name: 'Bakso Sapi & Mie Ayam Nusantara',
    description: 'Template usaha bakso kuah dan mie ayam wonogiri/jakarta: bakso halus/urat, tetelan kuah, mie basah khusus, ayam kecap cincang, sawi, dan pangsit.',
    version: 1,
    isActive: true,
    data: {
      categories: [
        { name: 'Varian Bakso' },
        { name: 'Mie Ayam' },
        { name: 'Topping & Ekstra' },
        { name: 'Minuman' },
      ],
      ingredients: [
        { name: 'Bakso Sapi Halus Siap Saji', satuan: 'butir', stok_minimum: 100, harga_beli_terakhir: null, parLevel: 500 },
        { name: 'Bakso Sapi Urat Besar', satuan: 'butir', stok_minimum: 50, harga_beli_terakhir: null, parLevel: 250 },
        { name: 'Mie Basah Telur Khusus Mie Ayam', satuan: 'porsi', stok_minimum: 30, harga_beli_terakhir: null, parLevel: 200 },
        { name: 'Daging Ayam Cincang Bumbu Semur', satuan: 'gr', stok_minimum: 1000, harga_beli_terakhir: null, parLevel: 5000 },
        { name: 'Kaldu Kuah Sapi Bumbu Lengkap', satuan: 'ml', stok_minimum: 5000, harga_beli_terakhir: null, parLevel: 30000 },
        { name: 'Kulit Pangsit Goreng Crispy', satuan: 'lembar', stok_minimum: 50, harga_beli_terakhir: null, parLevel: 300 },
        { name: 'Sawi Manis / Caisim Segar', satuan: 'gr', stok_minimum: 1000, harga_beli_terakhir: null, parLevel: 5000 },
        { name: 'Bawang Goreng Tabur', satuan: 'gr', stok_minimum: 250, harga_beli_terakhir: null, parLevel: 1500 },
        { name: 'Mangkok Takeaway Kertas', satuan: 'pcs', stok_minimum: 50, harga_beli_terakhir: null, parLevel: 200 },
      ],
      menuItems: [
        {
          name: 'Bakso Super Komplit (Urat + Halus)',
          categoryName: 'Varian Bakso',
          harga_jual: 25000,
          targetMarginBps: 5000,
          recipes: [
            { ingredientName: 'Bakso Sapi Urat Besar', jumlah_takaran: 1, note: 'estimasi' },
            { ingredientName: 'Bakso Sapi Halus Siap Saji', jumlah_takaran: 3, note: 'estimasi' },
            { ingredientName: 'Kaldu Kuah Sapi Bumbu Lengkap', jumlah_takaran: 300, note: 'estimasi 1 mangkok kuah' },
            { ingredientName: 'Sawi Manis / Caisim Segar', jumlah_takaran: 30 },
            { ingredientName: 'Bawang Goreng Tabur', jumlah_takaran: 5 },
            { ingredientName: 'Mangkok Takeaway Kertas', jumlah_takaran: 1 },
          ],
        },
        {
          name: 'Mie Ayam Bakso Spesial Pangsit',
          categoryName: 'Mie Ayam',
          harga_jual: 22000,
          targetMarginBps: 5500,
          recipes: [
            { ingredientName: 'Mie Basah Telur Khusus Mie Ayam', jumlah_takaran: 1, note: 'estimasi 1 porsi gulung' },
            { ingredientName: 'Daging Ayam Cincang Bumbu Semur', jumlah_takaran: 45, note: 'estimasi 1 sendok topping' },
            { ingredientName: 'Bakso Sapi Halus Siap Saji', jumlah_takaran: 2 },
            { ingredientName: 'Kulit Pangsit Goreng Crispy', jumlah_takaran: 2 },
            { ingredientName: 'Sawi Manis / Caisim Segar', jumlah_takaran: 25 },
            { ingredientName: 'Mangkok Takeaway Kertas', jumlah_takaran: 1 },
          ],
        },
        {
          name: 'Mie Ayam Jamur Original',
          categoryName: 'Mie Ayam',
          harga_jual: 17000,
          targetMarginBps: 5500,
          recipes: [
            { ingredientName: 'Mie Basah Telur Khusus Mie Ayam', jumlah_takaran: 1 },
            { ingredientName: 'Daging Ayam Cincang Bumbu Semur', jumlah_takaran: 45 },
            { ingredientName: 'Kulit Pangsit Goreng Crispy', jumlah_takaran: 1 },
            { ingredientName: 'Sawi Manis / Caisim Segar', jumlah_takaran: 25 },
            { ingredientName: 'Mangkok Takeaway Kertas', jumlah_takaran: 1 },
          ],
        },
        {
          name: 'Pangsit Goreng Renyah (Isi 5)',
          categoryName: 'Topping & Ekstra',
          harga_jual: 8000,
          targetMarginBps: 6500,
          recipes: [
            { ingredientName: 'Kulit Pangsit Goreng Crispy', jumlah_takaran: 5 },
          ],
        },
      ],
    },
  },
  {
    slug: 'cafe-snack',
    name: 'Cafe Bites, Pastry & Snack House',
    description: 'Template cafe santai & pastry: kentang goreng bumbu, chicken wings, roti panggang/sandwich, pastry butter croissant, dan minuman artisan.',
    version: 1,
    isActive: true,
    data: {
      categories: [
        { name: 'Snacks & Bites' },
        { name: 'Pastry & Toast' },
        { name: 'Mocktail & Refreshers' },
      ],
      ingredients: [
        { name: 'Kentang Beku French Fries Shoestring', satuan: 'gr', stok_minimum: 2000, harga_beli_terakhir: null, parLevel: 10000 },
        { name: 'Sayap Ayam Potong Segar', satuan: 'potong', stok_minimum: 30, harga_beli_terakhir: null, parLevel: 150 },
        { name: 'Saus Barbeque Smokey', satuan: 'ml', stok_minimum: 500, harga_beli_terakhir: null, parLevel: 2500 },
        { name: 'Croissant Butter Dough (Frozen)', satuan: 'pcs', stok_minimum: 20, harga_beli_terakhir: null, parLevel: 100 },
        { name: 'Roti Tawar Gandum Khusus Toast', satuan: 'lembar', stok_minimum: 30, harga_beli_terakhir: null, parLevel: 150 },
        { name: 'Smoked Beef Slice', satuan: 'lembar', stok_minimum: 40, harga_beli_terakhir: null, parLevel: 200 },
        { name: 'Keju Cheddar Slice', satuan: 'lembar', stok_minimum: 30, harga_beli_terakhir: null, parLevel: 150 },
        { name: 'Sirup Leci Artisan', satuan: 'ml', stok_minimum: 500, harga_beli_terakhir: null, parLevel: 2500 },
        { name: 'Air Soda Berkarbonasi', satuan: 'ml', stok_minimum: 2000, harga_beli_terakhir: null, parLevel: 10000 },
        { name: 'Minyak Goreng Deep Fry', satuan: 'ml', stok_minimum: 5000, harga_beli_terakhir: null, parLevel: 25000 },
      ],
      menuItems: [
        {
          name: 'French Fries Truffle Herb',
          categoryName: 'Snacks & Bites',
          harga_jual: 24000,
          targetMarginBps: 6000,
          recipes: [
            { ingredientName: 'Kentang Beku French Fries Shoestring', jumlah_takaran: 150, note: 'estimasi 1 bowl' },
            { ingredientName: 'Minyak Goreng Deep Fry', jumlah_takaran: 25, note: 'estimasi serap minyak' },
          ],
        },
        {
          name: 'Spicy BBQ Chicken Wings (4 Pcs)',
          categoryName: 'Snacks & Bites',
          harga_jual: 32000,
          targetMarginBps: 5500,
          recipes: [
            { ingredientName: 'Sayap Ayam Potong Segar', jumlah_takaran: 4 },
            { ingredientName: 'Saus Barbeque Smokey', jumlah_takaran: 40 },
            { ingredientName: 'Minyak Goreng Deep Fry', jumlah_takaran: 30 },
          ],
        },
        {
          name: 'Butter Croissant Warm Bake',
          categoryName: 'Pastry & Toast',
          harga_jual: 22000,
          targetMarginBps: 6500,
          recipes: [
            { ingredientName: 'Croissant Butter Dough (Frozen)', jumlah_takaran: 1, note: 'estimasi 1 bake' },
          ],
        },
        {
          name: 'Club Sandwich Smoked Beef & Cheese',
          categoryName: 'Pastry & Toast',
          harga_jual: 30000,
          targetMarginBps: 5000,
          recipes: [
            { ingredientName: 'Roti Tawar Gandum Khusus Toast', jumlah_takaran: 3 },
            { ingredientName: 'Smoked Beef Slice', jumlah_takaran: 2 },
            { ingredientName: 'Keju Cheddar Slice', jumlah_takaran: 2 },
          ],
        },
        {
          name: 'Lychee Sparkling Mocktail',
          categoryName: 'Mocktail & Refreshers',
          harga_jual: 25000,
          targetMarginBps: 7000,
          recipes: [
            { ingredientName: 'Sirup Leci Artisan', jumlah_takaran: 35 },
            { ingredientName: 'Air Soda Berkarbonasi', jumlah_takaran: 180 },
          ],
        },
      ],
    },
  },
];
