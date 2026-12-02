# Verifikasi UI StackPlus POS

Branch: `pos-redesign`. Pemeriksaan: 3 Desember 2026.

Implementasi melanjutkan perubahan lokal yang sudah tersedia. Acuan visual adalah [DESIGN.md](./DESIGN.md) dan empat stylesheet aplikasi. Endpoint, payload transaksi, autentikasi, pembagian peran, dan routing dipertahankan.

## Cakupan

Seluruh 35 halaman frontend diperiksa:

| Kelompok | Halaman |
| --- | --- |
| Publik dan akun | Landing, login, registrasi, callback Google, katalog outlet, pemesanan QR meja, struk digital |
| Kasir | POS, termasuk keranjang desktop/mobile dan dialog bersama |
| Operasional | Ringkasan outlet, kategori, menu/resep, inventori, opname, antrean dapur, transaksi, pre-order, daftar belanja, pesanan pembelian, pemasok, meja/QR, template |
| Pengelolaan | Audit kasir, channel, diskon, pengeluaran, kasbon/utang, stempel/promo, margin, laporan, pengaturan outlet, WhatsApp, superadmin, daftar/tambah/edit pegawai |

Komponen bersama mencakup logo, navigasi, tombol, input, pilihan, kartu, dialog, serta state pemuatan/kegagalan. Logo berasal dari aset asli di [image](./image/); varian publik hanya dipangkas pada ruang transparan dan diperkecil. Screenshot landing berasal dari dashboard aplikasi dengan fixture demo kosong.

Satu penyesuaian token memiliki alasan aksesibilitas: outline lama `#B8C0CC` menghasilkan kontras 1,83:1 terhadap putih. `#838B98` menghasilkan 3,44:1 terhadap putih dan 3,12:1 terhadap surface alternatif. Warna utama dan identitas tetap mengikuti panduan.

## Pemeriksaan otomatis dan browser

- `pnpm --filter web typecheck`: lulus.
- `pnpm --filter web lint`: lulus tanpa warning.
- `pnpm --filter web test`: 7 pengujian lulus, meliputi format tanggal dan perhitungan HPP.
- `pnpm --filter web build`: build produksi lulus.
- Chrome headless: 34 route aplikasi dan landing diperiksa. Route aplikasi diuji pada lebar 320, 768, dan 1440 piksel; tidak ada exception JavaScript atau kebocoran lebar dokumen. Tab dan tabel tetap memakai scroll container lokal.
- Preferensi reduced motion diaktifkan pada pemeriksaan browser.

| Interaksi | Hasil |
| --- | --- |
| Ringkasan penjualan ketika layanan margin gagal | Angka yang berhasil dimuat tetap terlihat |
| Login kosong | Validasi native menolak pengiriman |
| Tombol kata sandi | Tipe input dan state tombol berubah |
| Registrasi | Autofill organisasi tersedia dan validasi kosong berjalan |
| Menu mobile | Fokus masuk ke navigasi; konten belakang inert |
| Escape menu mobile | Menu menutup dan fokus kembali ke pemicu |
| Tambah kategori | Dialog native terbuka dan validasi field berjalan |
| Escape dialog kategori | Dialog menutup |
| Editor item PO pada 320px | Tidak meluap; input bahan, jumlah, dan harga berlabel |
| Tab komisi | Panel dan state pilihan berubah |
| Sidebar desktop | Dapat diciutkan dan diperluas |
| Keranjang POS mobile | Menu ditambahkan dan keranjang terbuka |
| Data pelanggan POS | Label nama dan telepon terlihat |
| Pemesanan QR | Menu ditambahkan dan ringkasan terbuka |

## Gate Anti-Slop

- Hard gate: lulus dalam cakupan browser di atas; kontrol native, fokus, validasi, dan state gagal diperiksa. Klaim jam buka dan privasi tanpa sumber dihapus.
- Purpose gate: canvas terang mendukung pekerjaan operasional; charcoal membedakan bagian publik; oranye menandai aksi dan pilihan. Logo dan screenshot menjadi bukti produk.
- Identitas: arah Energy 2/5, Rhythm 3/5, Motion 2/5 mengikuti panduan. Tabel, daftar, panel, dan formulir mengikuti tugas pengguna.
- Kualitas: build, lint, typecheck, pengujian unit, pemeriksaan viewport, dan 14 pemeriksaan interaksi lulus.

## Batas verifikasi

Request browser menggunakan fixture terisolasi, termasuk respons gagal 503 dan data demo. Pemeriksaan ini memverifikasi perilaku frontend, bukan integrasi backend atau transaksi nyata. Login Google eksternal, pengiriman WhatsApp, pembayaran QRIS nyata, printer fisik, dan perubahan database produksi tidak dijalankan.

Peringatan Next.js mengenai konvensi `middleware` yang deprecated sudah ada sebelumnya. Konvensi autentikasi tersebut tidak diubah pada pekerjaan UI ini.
