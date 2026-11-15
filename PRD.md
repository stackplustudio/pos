# PRD V2 — NusaKasir: POS + Inventory UMKM F&B

Nov 16, 2026 · @Budi Cahono

PRD V2 menambah 13 fitur di atas fondasi V1 tanpa mengubah alur kasir yang sudah ada, dibagi tiga rilis (V2.0, V2.1, V2.2). Fokusnya: pemilik menerima laporan lewat WhatsApp, setup resep jauh lebih cepat, laba bersih terlihat, dan kecurangan kasir bisa dilacak.

| Parameter | Data Proyek |
| --- | --- |
| **Produk** | NusaKasir (working title, sama dengan V1) |
| **Versi PRD** | v2.0, lanjutan PRD v1.0 (4 Juli 2026) |
| **Status** | Draft, menunggu review |
| **Klien / Partner** | Cafe Kinoe |
| **Lead Developer** | Budi Cahyono |
| **Junior / Implementer** | stackplustudio |
| **Target Tanggal Rilis** | 20 November 2026 (cakupan rilis perlu disepakati, lihat estimasi di bagian 7) |

## 1. Value & Tujuan Bisnis (Why & Value)

- **Problem Statement**: V1 sudah menyatukan kasir dan stok, tetapi pemilik masih harus membuka dashboard untuk tahu kondisi usaha. Setup resep/BOM memakan waktu berjam-jam sehingga calon user berhenti di onboarding. Pemilik belum melihat laba bersih (hanya laba kotor), belum bisa mengawasi kasir secara terukur, dan belum bisa menghitung untung per channel online (GoFood/GrabFood/ShopeeFood).
- **Solusi**: Tambah lapisan "pemilik tidak perlu buka aplikasi" lewat WhatsApp, template resep per jenis usaha, pencatatan biaya operasional, kontrol void/diskon per kasir, dan modul operasional ringan (self-order QR, daftar belanja, kasbon, pre-order, loyalty stamp). Semua berbasis aturan dan hitungan biasa, tanpa AI.
- **Business Metric (Target Keberhasilan)**:
  - Waktu setup awal tenant baru (sampai transaksi pertama) turun dari beberapa jam menjadi < 30 menit dengan template.
  - > 70% tenant aktif membuka laporan harian WhatsApp minimal 4 hari per minggu (diukur dari tombol/link di pesan).
  - > 50% tenant mengisi pengeluaran operasional minimal 1x per minggu dalam 60 hari pertama.
  - Churn bulanan tetap < 5% (target V1), dengan harapan turun setelah V2.0 rilis.
- **Tipe Tampilan**: Dashboard Web App (`apps/web` App Router + Tailwind v4 + Inter Font) untuk owner/manager, aplikasi Android POS untuk kasir (tetap dari V1), halaman publik ringan (`/o/[tenantSlug]/[tableToken]`) untuk self-order QR.

## 2. Matriks Pengguna & Hak Akses (RBAC)

Role V1 tetap dipakai. V2 hanya menambah satu role publik (`GUEST`, untuk self-order QR) dan akses ke modul baru. Matriks ini menjadi acuan `@Roles(...)` dan guard backend.

| Peran (Role) | Deskripsi | Akses Route Frontend (baru di V2) | Hak Akses Data Backend (baru di V2) |
| --- | --- | --- | --- |
| **SUPER\_ADMIN** | Tim internal SaaS | `/admin/templates/*`, `/admin/wa-usage` | CRUD `BusinessTemplate`; lihat pemakaian WhatsApp per tenant |
| **OWNER** | Pemilik bisnis | `/dashboard/expenses`, `/dashboard/channels`, `/dashboard/audit/cashier`, `/dashboard/purchase-list`, `/dashboard/receivables`, `/dashboard/preorders`, `/dashboard/loyalty`, `/dashboard/settings/whatsapp` | Full CRUD seluruh entitas V2 dalam tenant sendiri |
| **MANAGER** | Didelegasikan Owner | Sama dengan OWNER, kecuali `/dashboard/settings/whatsapp` | CRUD operasional; tidak bisa ubah pengaturan WhatsApp, template, atau langganan |
| **KASIR** | Operator POS | POS: pilih channel order, terima DP/pelunasan, catat kasbon, input stamp (via nomor HP) | Create order dan pembayaran; **tidak** bisa lihat laporan laba, audit kasir, atau pengeluaran |
| **STAFF\_DAPUR** | Dapur/KDS | KDS: terima order dari self-order QR | Read dan update status order |
| **GUEST** | Pelanggan di meja (belum login) | `/o/[tenantSlug]/[tableToken]` (halaman pesan) | Read menu aktif; POST order self-order dengan token meja yang valid dan rate limit |

### Akses per fitur V2

✅ Full · 🔶 Terbatas / butuh approval · ❌ Tidak ada

| Fitur V2 | OWNER | MANAGER | KASIR | STAFF\_DAPUR | GUEST |
| --- | :-: | :-: | :-: | :-: | :-: |
| Laporan & struk WhatsApp (pengaturan) | ✅ | ❌ | ❌ | ❌ | ❌ |
| Kirim struk WhatsApp ke pelanggan | ✅ | ✅ | ✅ | ❌ | ❌ |
| Terapkan template onboarding | ✅ | ✅ | ❌ | ❌ | ❌ |
| Catat pengeluaran operasional | ✅ | ✅ | ❌ | ❌ | ❌ |
| Laporan laba bersih | ✅ | ✅ | ❌ | ❌ | ❌ |
| Order per channel online + komisi | ✅ | ✅ | ✅ (input order) | ❌ | ❌ |
| Laporan audit kasir (void/diskon/selisih) | ✅ | ✅ | ❌ | ❌ | ❌ |
| Approval via PIN manager | ✅ | ✅ | 🔶 (request only) | ❌ | ❌ |
| Self-order QR (pengaturan meja & QR) | ✅ | ✅ | ❌ | ❌ | ❌ |
| Self-order QR (memesan) | ❌ | ❌ | ❌ | ❌ | ✅ |
| Daftar belanja & kirim PO WhatsApp | ✅ | ✅ | ❌ | ❌ | ❌ |
| Estimasi sisa stok | ✅ | ✅ | ❌ | ❌ | ❌ |
| Stok opname via HP | ✅ | ✅ | ❌ | ❌ | ❌ |
| Alert margin & saran harga | ✅ | ✅ | ❌ | ❌ | ❌ |
| Kasbon pelanggan & hutang supplier | ✅ | ✅ | 🔶 (catat kasbon, tidak bisa hapus) | ❌ | ❌ |
| Pre-order & DP | ✅ | ✅ | ✅ | ❌ | ❌ |
| Loyalty stamp & broadcast promo | ✅ | ✅ | 🔶 (tambah stamp saja, tanpa broadcast) | ❌ | ❌ |

## 3. Ruang Lingkup (Scope Boundary)

### In-Scope (Wajib Dikerjakan)

**V2.0 "Bikin Owner Jatuh Cinta"**

1. **FR-201 Struk & laporan harian via WhatsApp**: struk digital ke pelanggan, ringkasan harian ke owner.
2. **FR-202 Template onboarding per jenis usaha**: menu + bahan baku + resep contoh siap pakai.
3. **FR-203 Pengeluaran operasional**: catat biaya rutin dan tampilkan laba bersih.
4. **FR-204 Order online manual per channel**: tipe order GoFood/GrabFood/ShopeeFood dengan harga channel dan komisi otomatis.
5. **FR-205 Kontrol anti-curang**: laporan void/diskon/selisih kas per kasir dan approval manager via PIN.

**V2.1 "Bikin Operasional Lancar"**

- **FR-206 Self-order QR di meja**: pelanggan pesan sendiri dan bayar QRIS.
- **FR-207 Daftar belanja otomatis**: dari stok menipis menjadi daftar belanja/PO, dikirim ke supplier via WhatsApp.
- **FR-208 Estimasi sisa stok**: "stok cukup ± N hari" dari rata-rata pemakaian.
- **FR-209 Stok opname via HP**: hitung cepat, tahan offline.

**V2.2 "Bikin Untung Naik"**

- **FR-210 Alert margin**: notifikasi saat harga bahan naik dan margin menu turun, plus saran harga jual.
- **FR-211 Kasbon pelanggan & hutang supplier**.
- **FR-212 Pre-order & DP**.
- **FR-213 Loyalty stamp & broadcast promo manual via WhatsApp**.

**Fondasi lintas fitur**: modul pengiriman WhatsApp (dipakai FR-201, 207, 213), modul biaya operasional (dipakai FR-203, 211).

### Out-of-Scope (Fase Berikutnya / Tidak Dikerjakan Sekarang)

- **Multi-outlet / cabang (V2.5)**: dipisah karena kerjanya besar (skema data, role per outlet, laporan gabungan, stok per outlet). Skema V1 sudah menyiapkan `outlet_id`.
- Integrasi API resmi GoFood/GrabFood/ShopeeFood (FR-204 menutup kebutuhan dasarnya secara manual).
- AI/ML forecasting dan chatbot analitik (FR-208 cukup rata-rata bergerak).
- Akuntansi penuh (jurnal, neraca) dan HRM/payroll lengkap.
- Loyalty bertingkat, membership tier, gamifikasi.
- Aplikasi iOS.
- Backlog Tier C (belum dijadwalkan): waste tracking dengan tanggal kedaluwarsa, menu engineering, mode "Lite" untuk HP RAM kecil, presensi karyawan sederhana.

## 4. Spesifikasi Fitur & Acceptance Criteria (BDD)

Setiap fitur punya kriteria penerimaan terukur format Given-When-Then. ID memakai nomor seri 2xx agar tidak bentrok dengan ID modul V1 (FR-AUTH, FR-POS, dst.).

### V2.0: Bikin Owner Jatuh Cinta

#### FR-201: Struk & Laporan Harian via WhatsApp

- **Prioritas**: Must Have (P0)
- **Kriteria Pengujian**:
  - **Skenario 1 (Sukses: struk ke pelanggan)**:
    - *Given* transaksi sudah lunas dan kasir mengisi nomor HP pelanggan `08123456789`.
    - *When* kasir menekan "Kirim struk WhatsApp".
    - *Then* backend menormalkan nomor ke `628123456789`, membuat antrian `WhatsAppMessage` berstatus `QUEUED`, UI kasir langsung kembali ke layar order (< 1 detik), dan pelanggan menerima pesan berisi link struk publik `/r/{token}` (token acak, kedaluwarsa 30 hari).
  - **Skenario 2 (Sukses: laporan harian owner)**:
    - *Given* Owner mengaktifkan laporan harian dengan jam kirim 21:00 (zona waktu tenant) dan nomor WhatsApp terverifikasi.
    - *When* jam kirim tercapai.
    - *Then* Owner menerima satu pesan berisi omzet hari ini, jumlah transaksi, laba kotor, pengeluaran hari ini, maksimal 5 bahan baku menipis, dan total selisih kas shift, plus link ke dashboard.
  - **Skenario 3 (Gagal: pengiriman bermasalah)**:
    - *Given* provider WhatsApp mengembalikan error atau nomor tidak valid.
    - *When* job pengiriman dijalankan.
    - *Then* sistem mengulang maksimal 3 kali dengan jeda bertambah, lalu menandai `FAILED`. Transaksi dan cetak struk thermal tidak terpengaruh.
  - **Skenario 4 (Akses)**:
    - *Given* user role `MANAGER`.
    - *When* mengubah pengaturan WhatsApp (`PATCH /settings/whatsapp`).
    - *Then* sistem menolak HTTP 403 (`RolesGuard`).

#### FR-202: Template Onboarding per Jenis Usaha

- **Prioritas**: Must Have (P0)
- **Kriteria Pengujian**:
  - **Skenario 1 (Sukses)**:
    - *Given* Owner baru berada di wizard setup dan memilih template "Kedai Kopi".
    - *When* menekan "Terapkan Template".
    - *Then* sistem menyalin kategori, menu, bahan baku (stok awal 0), dan resep ke tenant dalam satu transaksi database, lalu menampilkan toast hijau `"Template berhasil diterapkan"`. Semua data bisa diedit setelahnya.
  - **Skenario 2 (HPP belum lengkap)**:
    - *Given* template diterapkan dan harga beli bahan baku belum diisi.
    - *When* Owner membuka daftar menu.
    - *Then* kolom HPP menampilkan "belum lengkap" (bukan angka palsu) sampai harga beli semua bahan di resep terisi.
  - **Skenario 3 (Duplikat)**:
    - *Given* template yang sama sudah pernah diterapkan.
    - *When* Owner menerapkannya lagi.
    - *Then* item dengan nama sama dilewati, hanya item baru yang ditambahkan, dan sistem menampilkan jumlah item yang dilewati.
  - **Catatan**: minimal 5 template di rilis awal (kedai kopi, ayam geprek, warteg, bakso/mie, cafe snack). Super Admin mengelola template di `/admin/templates`.

#### FR-203: Pengeluaran Operasional & Laba Bersih

- **Prioritas**: Must Have (P0)
- **Kriteria Pengujian**:
  - **Skenario 1 (Sukses)**:
    - *Given* Owner membuka `/dashboard/expenses`.
    - *When* menyimpan pengeluaran kategori "Listrik", Rp850.000, tanggal 5 Desember.
    - *Then* data tersimpan, toast `"Pengeluaran dicatat"`, dan laporan laba bersih periode tersebut = laba kotor dikurangi total pengeluaran.
  - **Skenario 2 (Berulang)**:
    - *Given* pengeluaran "Sewa" ditandai ulangi bulanan setiap tanggal 1.
    - *When* tanggal 1 bulan berikutnya tercapai.
    - *Then* sistem membuat entri pengeluaran baru otomatis dengan nominal yang sama (bisa diedit).
  - **Skenario 3 (Tanpa hitung ganda)**:
    - *Given* kasir mencatat kas keluar (petty cash) saat shift (FR-SHIFT-05).
    - *When* laporan laba bersih dihitung.
    - *Then* kas keluar itu muncul sebagai pengeluaran kategori "Petty cash" tepat satu kali.
  - **Skenario 4 (Akses)**:
    - *Given* user role `KASIR`.
    - *When* mengakses `GET /expenses`.
    - *Then* sistem menolak HTTP 403.

#### FR-204: Order Online Manual per Channel

- **Prioritas**: Should Have (P1)
- **Kriteria Pengujian**:
  - **Skenario 1 (Harga channel)**:
    - *Given* Owner mengatur channel "GoFood" dengan komisi 20% dan harga khusus untuk menu "Kopi Susu" Rp22.000 (harga normal Rp18.000).
    - *When* kasir membuat order bertipe "GoFood" berisi 1 Kopi Susu.
    - *Then* harga item = Rp22.000, order menyimpan `channel = GOFOOD`, `commissionAmount = 4.400`, dan pendapatan bersih Rp17.600.
  - **Skenario 2 (Bukan kas laci)**:
    - *Given* order channel online dibayar lewat platform.
    - *When* kasir menutup shift.
    - *Then* order itu tidak dihitung sebagai tunai di laci pada rekonsiliasi kas, tetapi tetap masuk omzet dan memotong stok sesuai resep.
  - **Skenario 3 (Laporan)**:
    - *Given* ada order dari 3 channel dalam satu periode.
    - *When* Owner membuka laporan per channel.
    - *Then* tampil omzet, komisi, HPP, dan laba bersih per channel.

#### FR-205: Kontrol Anti-Curang & Approval PIN Manager

- **Prioritas**: Must Have (P0)
- **Kriteria Pengujian**:
  - **Skenario 1 (Laporan audit)**:
    - *Given* periode 30 hari dengan beberapa kasir.
    - *When* Owner membuka `/dashboard/audit/cashier`.
    - *Then* tampil per kasir: jumlah dan nilai void, jumlah dan nilai diskon manual, jumlah shift dengan selisih kas. Kasir ditandai merah bila rasio void > 3% dari jumlah transaksinya atau selisih kas ≠ 0 terjadi ≥ 3 kali (ambang bisa diubah Owner).
  - **Skenario 2 (Approval PIN)**:
    - *Given* kasir menerapkan diskon di atas batas atau void transaksi yang sudah lunas.
    - *When* sistem meminta PIN dan Manager/Owner memasukkan PIN yang benar.
    - *Then* aksi dijalankan dan `AuditLog` mencatat kasir, approver, alasan, dan waktu.
  - **Skenario 3 (Gagal: PIN salah)**:
    - *Given* PIN approval salah 3 kali berturut-turut di satu perangkat.
    - *When* percobaan ke-4 dikirim.
    - *Then* backend menolak HTTP 429 dan perangkat terkunci untuk approval selama 5 menit.
  - **Skenario 4 (Akses)**:
    - *Given* user role `KASIR`.
    - *When* mengakses `GET /audit/cashier`.
    - *Then* sistem menolak HTTP 403.

### V2.1: Bikin Operasional Lancar

#### FR-206: Self-Order QR di Meja

- **Prioritas**: Should Have (P1)
- **Kriteria Pengujian**:
  - **Skenario 1 (Sukses)**:
    - *Given* meja 5 punya QR berisi `/o/{tenantSlug}/{tableToken}` dan menu "Es Teh" berstatus habis (86'd).
    - *When* pelanggan scan QR dan membuka halaman tanpa login.
    - *Then* menu aktif tampil, "Es Teh" tampil nonaktif dan tidak bisa dipesan, dan pelanggan bisa memilih "Bayar di kasir" atau "Bayar QRIS sekarang".
  - **Skenario 2 (Order masuk)**:
    - *Given* pelanggan mengirim order dari meja 5.
    - *When* order diterima server.
    - *Then* order tampil di POS kasir dan KDS dengan label "Meja 5 · Self-order", stok bahan dipotong sesuai resep, dan harga dihitung ulang oleh server (harga dari client diabaikan).
  - **Skenario 3 (QRIS)**:
    - *Given* pelanggan memilih QRIS dan membayar.
    - *When* webhook payment gateway diterima dengan signature valid.
    - *Then* order berstatus `PAID` dan dikirim ke KDS. Webhook yang sama diterima dua kali tidak membuat pembayaran ganda (idempotent).
  - **Skenario 4 (Gagal: penyalahgunaan)**:
    - *Given* `tableToken` tidak valid atau satu meja mengirim > 10 order dalam 10 menit.
    - *When* request dikirim.
    - *Then* backend menolak dengan HTTP 404 (token invalid) atau HTTP 429 (`ThrottlerGuard`).

#### FR-207: Daftar Belanja Otomatis

- **Prioritas**: Should Have (P1)
- **Kriteria Pengujian**:
  - **Skenario 1 (Sukses)**:
    - *Given* stok ayam 2 kg, stok minimum 5 kg, target stok (`parLevel`) 12 kg, supplier default "Pak Joko".
    - *When* Owner membuka `/dashboard/purchase-list`.
    - *Then* ayam muncul di grup "Pak Joko" dengan saran beli 10 kg (target dikurangi stok saat ini), jumlah bisa diedit.
  - **Skenario 2 (Kirim ke supplier)**:
    - *Given* daftar belanja untuk satu supplier berisi 4 item.
    - *When* Owner menekan "Kirim via WhatsApp".
    - *Then* WhatsApp terbuka (link `wa.me` ke nomor supplier) dengan teks daftar item dan jumlah sudah terisi, dan daftar berstatus `SENT`. Tidak ada biaya pesan karena dikirim dari WhatsApp Owner sendiri.
  - **Skenario 3 (Barang datang)**:
    - *Given* daftar berstatus `SENT`.
    - *When* Owner menekan "Terima barang" dan mengisi jumlah serta harga beli aktual.
    - *Then* sistem membuat stok masuk (FR-INV-03), menambah stok, dan memperbarui harga beli terakhir bahan.

#### FR-208: Estimasi Sisa Stok

- **Prioritas**: Should Have (P1)
- **Kriteria Pengujian**:
  - **Skenario 1 (Sukses)**:
    - *Given* rata-rata pemakaian ayam 7 hari terakhir 3 kg per hari penjualan dan stok saat ini 6 kg.
    - *When* Owner membuka daftar bahan baku.
    - *Then* kolom estimasi menampilkan "cukup ± 2 hari". Hanya hari yang punya minimal 1 transaksi ikut dihitung.
  - **Skenario 2 (Data kurang)**:
    - *Given* tenant baru dengan data penjualan < 3 hari.
    - *When* daftar bahan dibuka.
    - *Then* kolom menampilkan "data belum cukup", bukan angka tebakan.
  - **Skenario 3 (Di laporan WhatsApp)**:
    - *Given* laporan harian aktif (FR-201).
    - *When* pesan dibuat.
    - *Then* maksimal 3 bahan dengan estimasi paling pendek dicantumkan.

#### FR-209: Stok Opname via HP

- **Prioritas**: Should Have (P1)
- **Kriteria Pengujian**:
  - **Skenario 1 (Sukses)**:
    - *Given* Manager memulai sesi opname dari HP dan menghitung 20 bahan.
    - *When* sinyal hilang di tengah proses.
    - *Then* isian tersimpan di perangkat sebagai draft dan tidak hilang, dikirim otomatis saat online.
  - **Skenario 2 (Konfirmasi)**:
    - *Given* semua bahan terisi dan ada 3 bahan berselisih.
    - *When* Manager menekan "Konfirmasi".
    - *Then* sistem membuat `StockMovement` bertipe `OPNAME` hanya untuk bahan berselisih, stok sistem disamakan dengan stok fisik, dan `AuditLog` mencatat user dan waktu.
  - **Skenario 3 (Ada transaksi saat opname)**:
    - *Given* ada penjualan setelah sesi opname dimulai.
    - *When* konfirmasi ditekan.
    - *Then* sistem menampilkan peringatan dan meminta Manager memastikan hitungan sebelum lanjut.
  - **Skenario 4 (Akses)**:
    - *Given* user role `KASIR`.
    - *When* membuat sesi opname.
    - *Then* sistem menolak HTTP 403.

### V2.2: Bikin Untung Naik

#### FR-210: Alert Margin & Saran Harga Jual

- **Prioritas**: Should Have (P1)
- **Definisi**: margin = (harga jual − HPP) ÷ harga jual. Target margin default 40%, bisa diubah global atau per menu.
- **Kriteria Pengujian**:
  - **Skenario 1 (Harga bahan naik)**:
    - *Given* harga beli ayam naik dari Rp32.000/kg menjadi Rp38.000/kg lewat stok masuk.
    - *When* sistem menghitung ulang HPP menu yang memakai ayam.
    - *Then* menu yang marginnya jatuh di bawah target masuk daftar "Margin Turun", Owner menerima notifikasi dashboard, dan menu itu muncul di laporan harian WhatsApp (maksimal 3 menu terburuk).
  - **Skenario 2 (Saran harga)**:
    - *Given* HPP menu Rp12.000 dan target margin 40%.
    - *When* Owner membuka detail menu.
    - *Then* harga saran = Rp12.000 ÷ (1 − 0,4) = Rp20.000 (dibulatkan ke atas ke kelipatan Rp500). Harga jual baru hanya berubah setelah Owner menekan "Terapkan", dan riwayat perubahan harga tersimpan.
  - **Skenario 3 (HPP belum lengkap)**:
    - *Given* resep memuat bahan tanpa harga beli.
    - *When* sistem menghitung margin.
    - *Then* menu dilewati dan ditandai "HPP belum lengkap", tidak masuk alert.

#### FR-211: Kasbon Pelanggan & Hutang Supplier

- **Prioritas**: Should Have (P1)
- **Kriteria Pengujian**:
  - **Skenario 1 (Kasbon pelanggan)**:
    - *Given* kasir memilih metode pembayaran "Kasbon" dan memilih pelanggan "Bu Ani" (nama + No. HP wajib).
    - *When* transaksi disimpan.
    - *Then* order dicatat lunas secara operasional, saldo piutang Bu Ani bertambah sebesar total order, dan nominal itu tidak dihitung sebagai tunai di laci saat tutup shift.
  - **Skenario 2 (Bayar cicilan)**:
    - *Given* saldo piutang Bu Ani Rp150.000.
    - *When* kasir mencatat pembayaran tunai Rp100.000.
    - *Then* saldo menjadi Rp50.000, uang masuk ke kas laci pada shift berjalan, dan riwayat pembayaran tampil.
  - **Skenario 3 (Batas kasbon)**:
    - *Given* Owner mengatur batas kasbon Rp200.000 per pelanggan.
    - *When* transaksi baru membuat saldo melewati batas.
    - *Then* sistem meminta approval PIN Manager/Owner (FR-205).
  - **Skenario 4 (Hutang supplier)**:
    - *Given* stok masuk dicatat dengan opsi "Bayar nanti".
    - *When* disimpan.
    - *Then* hutang supplier bertambah. Pelunasannya dicatat sebagai arus kas dan **tidak** dihitung sebagai pengeluaran laba bersih, karena biaya bahan sudah masuk lewat HPP.
  - **Skenario 5 (Akses)**:
    - *Given* user role `KASIR`.
    - *When* menghapus atau mengubah catatan kasbon (`DELETE /receivables/:id`).
    - *Then* sistem menolak HTTP 403.

#### FR-212: Pre-Order & DP

- **Prioritas**: Should Have (P1)
- **Kriteria Pengujian**:
  - **Skenario 1 (Buat pre-order)**:
    - *Given* pelanggan memesan 50 nasi kotak untuk diambil Jumat pukul 11:00 dan membayar DP Rp500.000.
    - *When* kasir menyimpan pre-order dengan nama dan No. HP pelanggan.
    - *Then* order berstatus `PREORDER`, DP tercatat sebagai pembayaran parsial, dan order muncul di Daftar Pre-order urut tanggal ambil. Stok belum dipotong.
  - **Skenario 2 (Pelunasan)**:
    - *Given* pre-order dengan total Rp1.250.000 dan DP Rp500.000.
    - *When* pelanggan mengambil pesanan dan kasir menekan "Lunasi".
    - *Then* sistem menagih sisa Rp750.000, mencetak struk, memotong stok sesuai resep, dan mengubah status menjadi `SELESAI`.
  - **Skenario 3 (Kebutuhan bahan)**:
    - *Given* ada pre-order 7 hari ke depan.
    - *When* Owner membuka "Kebutuhan Bahan".
    - *Then* sistem menampilkan total bahan yang dibutuhkan (dari resep) dibanding stok saat ini, dan pre-order besok masuk ringkasan WhatsApp harian.
  - **Skenario 4 (Batal)**:
    - *Given* pre-order dibatalkan pelanggan.
    - *When* kasir memilih "Batalkan".
    - *Then* sistem meminta pilihan DP "hangus" atau "dikembalikan". Pengembalian DP butuh approval PIN (FR-205) dan tercatat di `AuditLog`.

#### FR-213: Loyalty Stamp & Broadcast Promo Manual

- **Prioritas**: Nice to Have (P2)
- **Kriteria Pengujian**:
  - **Skenario 1 (Stamp bertambah)**:
    - *Given* Owner mengatur 1 stamp per pembelian minimal Rp25.000 dan 8 stamp = 1 minuman gratis.
    - *When* kasir memasukkan No. HP pelanggan dan transaksi lunas senilai Rp30.000.
    - *Then* stamp pelanggan bertambah 1 dan tampil di struk.
  - **Skenario 2 (Klaim reward)**:
    - *Given* pelanggan punya 8 stamp.
    - *When* kasir membuka transaksinya.
    - *Then* muncul tombol "Klaim gratis" yang memberi diskon 100% pada 1 item minuman, mengurangi 8 stamp, dan tercatat di `AuditLog`.
  - **Skenario 3 (Void)**:
    - *Given* transaksi yang menambah stamp di-void.
    - *When* void disetujui.
    - *Then* stamp dari transaksi itu dikurangi.
  - **Skenario 4 (Broadcast hanya opt-in)**:
    - *Given* pelanggan A memberi persetujuan promo (opt-in) dan pelanggan B tidak.
    - *When* Owner menyiapkan broadcast.
    - *Then* hanya pelanggan A masuk daftar penerima. Sistem menyiapkan teks dan tautan `wa.me` per penerima (20 per halaman), dikirim manual dari WhatsApp Owner. Pelanggan yang meminta berhenti ditandai opt-out dan tidak muncul lagi.

## 5. Rancangan Entitas Data (Prisma Schema Preview)

Model di bawah ditambahkan ke `packages/database/prisma/schema.prisma`. Aturan umum: semua tabel baru membawa `tenantId` dan index-nya (tenant isolation), uang disimpan `Int` Rupiah bulat, persentase disimpan basis point (2000 = 20%) agar tidak ada float, dan relasi `@relation` mengikuti pola schema V1 saat implementasi.

```prisma
// ===== Enum baru =====
enum OrderChannel   { DIRECT GOFOOD GRABFOOD SHOPEEFOOD }
enum OrderSource    { POS SELF_ORDER }
enum MessageType    { RECEIPT DAILY_REPORT }
enum MessageStatus  { QUEUED SENT FAILED }
enum ExpenseSource  { MANUAL PETTY_CASH RECURRING }
enum ListStatus     { DRAFT SENT RECEIVED }
enum OpnameStatus   { DRAFT CONFIRMED }
enum LedgerType     { CHARGE PAYMENT }
enum StampReason    { EARN REDEEM VOID }

// ===== V2.0 =====
model WhatsAppMessage {
  id                String        @id @default(cuid())
  tenantId          String
  type              MessageType
  toPhone           String        // format 628xxx
  orderId           String?
  body              String
  status            MessageStatus @default(QUEUED)
  attempts          Int           @default(0)
  providerMessageId String?
  error             String?
  createdAt         DateTime      @default(now())
  sentAt            DateTime?

  @@index([tenantId, status])
  @@index([tenantId, createdAt])
}

model ReceiptLink {
  id        String   @id @default(cuid())
  tenantId  String
  orderId   String   @unique
  token     String   @unique // acak, tidak bisa ditebak
  expiresAt DateTime

  @@index([tenantId])
}

model BusinessTemplate {
  id          String   @id @default(cuid())
  slug        String   @unique // kedai-kopi, ayam-geprek, ...
  name        String
  description String?
  data        Json     // kategori, menu, bahan baku, resep
  version     Int      @default(1)
  isActive    Boolean  @default(true)
  updatedAt   DateTime @updatedAt
}

model Expense {
  id          String        @id @default(cuid())
  tenantId    String
  category    String        // Listrik, Sewa, Gaji, Gas, Petty cash, ...
  amount      Int
  note        String?
  spentAt     DateTime
  source      ExpenseSource @default(MANUAL)
  shiftId     String?       // terisi jika dari petty cash shift
  recurringDay Int?         // 1-28, null = tidak berulang
  createdById String
  createdAt   DateTime      @default(now())

  @@index([tenantId, spentAt])
  @@index([tenantId, category])
}

model ChannelConfig {
  id            String       @id @default(cuid())
  tenantId      String
  channel       OrderChannel
  commissionBps Int          @default(0) // 2000 = 20%
  isActive      Boolean      @default(true)

  @@unique([tenantId, channel])
}

model ChannelPrice {
  id         String       @id @default(cuid())
  tenantId   String
  channel    OrderChannel
  menuItemId String
  price      Int

  @@unique([tenantId, channel, menuItemId])
}

// ===== V2.1 =====
model PurchaseList {
  id         String     @id @default(cuid())
  tenantId   String
  supplierId String
  status     ListStatus @default(DRAFT)
  createdAt  DateTime   @default(now())
  sentAt     DateTime?

  @@index([tenantId, status])
}

model PurchaseListItem {
  id             String  @id @default(cuid())
  purchaseListId String
  ingredientId   String
  qty            Decimal @db.Decimal(14, 3)

  @@index([purchaseListId])
}

model StockOpnameSession {
  id          String        @id @default(cuid())
  tenantId    String
  status      OpnameStatus  @default(DRAFT)
  startedById String
  startedAt   DateTime      @default(now())
  confirmedAt DateTime?

  @@index([tenantId, status])
}

model StockOpnameItem {
  id           String  @id @default(cuid())
  sessionId    String
  ingredientId String
  systemQty    Decimal @db.Decimal(14, 3) // snapshot saat sesi dimulai
  physicalQty  Decimal @db.Decimal(14, 3)

  @@unique([sessionId, ingredientId])
}

// ===== V2.2 =====
model MenuPriceHistory {
  id          String   @id @default(cuid())
  tenantId    String
  menuItemId  String
  oldPrice    Int
  newPrice    Int
  changedById String
  reason      String?  // mis. "Saran margin"
  createdAt   DateTime @default(now())

  @@index([tenantId, menuItemId])
}

model CustomerLedger {   // kasbon pelanggan; saldo = SUM(CHARGE) - SUM(PAYMENT)
  id         String     @id @default(cuid())
  tenantId   String
  customerId String
  type       LedgerType
  amount     Int
  orderId    String?
  shiftId    String?
  createdAt  DateTime   @default(now())

  @@index([tenantId, customerId])
}

model SupplierLedger {   // hutang supplier, pola sama
  id         String     @id @default(cuid())
  tenantId   String
  supplierId String
  type       LedgerType
  amount     Int
  stockInId  String?
  createdAt  DateTime   @default(now())

  @@index([tenantId, supplierId])
}

model LoyaltyProgram {
  id              String  @id @default(cuid())
  tenantId        String  @unique
  minSpend        Int     // minimal belanja per 1 stamp
  stampsForReward Int
  rewardNote      String
  isActive        Boolean @default(true)
}

model LoyaltyStamp {     // ledger; saldo = SUM(delta)
  id         String      @id @default(cuid())
  tenantId   String
  customerId String
  orderId    String?
  delta      Int
  reason     StampReason
  createdAt  DateTime    @default(now())

  @@index([tenantId, customerId])
}
```

### Perubahan pada model V1 (semua nullable atau punya default, aman untuk data lama)

| Model V1 | Kolom baru | Dipakai oleh |
| --- | --- | --- |
| `Tenant` | `slug String @unique`, `waReportEnabled Boolean`, `waReportHour Int`, `ownerWaPhone String?` | FR-201, FR-206 |
| `User` | `approvalPinHash String?` (hash bcrypt, hanya OWNER/MANAGER) | FR-205 |
| `Order` | `channel OrderChannel @default(DIRECT)`, `source OrderSource @default(POS)`, `commissionAmount Int @default(0)`, `pickupAt DateTime?` (status baru `PREORDER`) | FR-204, 206, 212 |
| `Payment` | `kind` (`FULL`, `DP`), metode baru `KASBON` dan `PLATFORM` | FR-204, 211, 212 |
| `Table` | `qrToken String @unique` | FR-206 |
| `Ingredient` | `parLevel Decimal?`, `defaultSupplierId String?` | FR-207 |
| `Supplier` | `waPhone String?` | FR-207 |
| `MenuItem` | `targetMarginBps Int?` | FR-210 |
| `Customer` | `creditLimit Int?`, `marketingConsent Boolean @default(false)`, `consentAt DateTime?`, `optedOutAt DateTime?` | FR-211, 213 |
| `AuditLog` | `approverId String?` | FR-205 |
| `StockMovement` | tipe `OPNAME` memakai `sessionId` sebagai referensi | FR-209 |

## 6. Standar Non-Fungsional (NFR)

- **Keamanan**: Wajib lolos `pnpm test:e2e` (SQLi, IDOR, Mass Assignment) dan `pnpm lint`. Setiap endpoint baru punya test akses lintas tenant (user tenant A tidak bisa membaca atau mengubah data tenant B) dan test per role sesuai matriks bagian 2.
- **Endpoint publik (self-order & struk)**: `/o/*` dan `/r/*` tanpa login wajib memakai token acak tak terduga, `ThrottlerGuard`, dan validasi DTO ketat. Harga, total, dan diskon selalu dihitung server; field harga dari client ditolak atau diabaikan (cegah mass assignment/price tampering). Halaman struk publik tidak menampilkan No. HP pelanggan penuh.
- **Approval PIN**: PIN disimpan sebagai hash bcrypt, percobaan salah dibatasi 3x lalu kunci 5 menit, setiap penggunaan tercatat di `AuditLog`.
- **WhatsApp**: pengiriman lewat antrian berbasis tabel `WhatsAppMessage` dengan worker terjadwal (tanpa broker tambahan), retry maksimal 3x, dan kegagalan pengiriman tidak boleh menggagalkan transaksi. Nomor HP tidak ditulis penuh di log aplikasi.
- **Privasi Data (UU PDP)**: No. HP pelanggan hanya dipakai sesuai tujuan. Broadcast promo hanya ke pelanggan opt-in, dan opt-out harus berlaku langsung. Tenant bisa menghapus data pelanggan atas permintaan.
- **Offline**: Stok opname via HP menyimpan draft lokal dan sinkron saat online. Fitur yang butuh server (self-order, laporan WhatsApp) tidak wajib jalan offline, tetapi kasir POS tetap bisa transaksi seperti V1.
- **Testing Coverage**: Unit tests wajib mencapai minimal **> 70%** line coverage (`pnpm test:cov`). Perhitungan uang (komisi channel, laba bersih, saran harga, saldo kasbon, estimasi stok) wajib punya unit test dengan angka contoh dari bagian 4.
- **Performa**: Waktu respon API p95 < 300 ms pada pengujian beban k6 (`pnpm perf:smoke`). Laporan agregat (laba bersih, audit kasir, per channel) untuk periode 30 hari p95 < 1,5 detik. Halaman self-order terbuka < 3 detik di jaringan seluler lambat.
- **UI**: Mengikuti token `docs/ui.md`, font Inter, tombol rounded pill, feedback `react-hot-toast` (tanpa `alert()`). Teks pesan WhatsApp dan struk berbahasa Indonesia sederhana, Rupiah tanpa desimal.

## 7. Rencana Rilis & Milestone

Estimasi awal dalam hari kerja sejak rilis dimulai, perlu dikonfirmasi Lead Developer sebelum jadwal dikunci. Tiga rilis berjalan berurutan; V2.1 mulai setelah V2.0 lolos QA.

| Milestone | Deliverable | Estimasi | Check Validasi |
| --- | --- | --- | --- |
| **V2.0-M1: Inisiasi & DB** | Schema Prisma V2.0 (WhatsApp, template, expense, channel) + migration + seed 5 template | Hari ke-3 | `pnpm db:push && pnpm db:generate` |
| **V2.0-M2: Backend API** | Modul NestJS: whatsapp, templates, expenses, channels, audit; guard RBAC, approval PIN, unit test | Hari ke-9 | `pnpm test:cov > 70%` |
| **V2.0-M3: Frontend & POS** | Halaman pengaturan WhatsApp, wizard template, pengeluaran, laporan laba bersih/channel/audit kasir; tombol kirim struk dan PIN di POS | Hari ke-14 | `pnpm build && pnpm typecheck` |
| **V2.0-M4: QA & Handover** | Playwright test, security check, deploy staging | Hari ke-17 | CI GitHub Actions Green ✅ |
| **V2.1-M1: Inisiasi & DB** | Schema Prisma V2.1 (purchase list, opname, QR token) + migration | Hari ke-2 | `pnpm db:push && pnpm db:generate` |
| **V2.1-M2: Backend API** | Modul self-order publik + webhook QRIS idempotent, purchase-list, estimasi stok, opname; unit test | Hari ke-8 | `pnpm test:cov > 70%` |
| **V2.1-M3: Frontend & POS** | Halaman `/o/[tenantSlug]/[tableToken]`, cetak QR meja, daftar belanja, opname mobile (draft offline) | Hari ke-13 | `pnpm build && pnpm typecheck` |
| **V2.1-M4: QA & Handover** | Playwright + e2e keamanan endpoint publik (rate limit, price tampering), deploy staging | Hari ke-15 | CI GitHub Actions Green ✅ |
| **V2.2-M1: Inisiasi & DB** | Schema Prisma V2.2 (price history, ledger, loyalty) + migration | Hari ke-2 | `pnpm db:push && pnpm db:generate` |
| **V2.2-M2: Backend API** | Modul margin, receivables, preorders, loyalty; unit test perhitungan uang | Hari ke-8 | `pnpm test:cov > 70%` |
| **V2.2-M3: Frontend & POS** | Halaman margin, kasbon & hutang, pre-order, loyalty; metode bayar kasbon dan input stamp di POS | Hari ke-13 | `pnpm build && pnpm typecheck` |
| **V2.2-M4: QA & Handover** | Playwright test, security check, deploy staging | Hari ke-15 | CI GitHub Actions Green ✅ |

### Keputusan (sebelumnya Pertanyaan Terbuka)

| Topik | Keputusan | Alasan |
| --- | --- | --- |
| **Provider WhatsApp** | Pakai WhatsApp Business Cloud API resmi, dibungkus interface `WhatsAppProvider` supaya provider bisa diganti tanpa ubah modul lain. Jika akun belum siap saat rilis, struk dikirim lewat link `wa.me` dulu. | Jalur resmi menghindari risiko nomor bisnis diblokir. Pesan otomatis di luar jendela percakapan wajib memakai template yang disetujui Meta, jadi pengajuan template dimulai sejak V2.0-M1. |
| **Biaya pesan WhatsApp** | Masuk paket langganan dengan kuota bulanan per tenant. Laporan harian owner tidak memotong kuota (1 pesan per hari). Struk pelanggan memotong kuota, dan saat kuota habis tombol otomatis beralih ke link `wa.me` (gratis). Angka kuota ditentukan setelah harga provider diketahui. | Biaya variabel terkendali, owner tidak pernah kehilangan fitur kirim struk. |
| **Approval PIN saat POS offline** | Divalidasi dengan hash PIN yang tersimpan terenkripsi di perangkat, entri ditandai `approvedOffline = true`, dan muncul di laporan audit kasir (FR-205) untuk ditinjau saat sinkron. | Kasir tidak berhenti melayani saat internet putus, dan owner tetap punya jejak yang bisa dicek. |
| **Penyusun template resep** | Tim internal Stack Plus menyusun 5 template awal. Template kafe dan kedai kopi divalidasi bersama Cafe Kinoe sebagai pilot. Semua harga beli di template dikosongkan, dan takaran ditandai "estimasi" sampai owner mengonfirmasi. | Takaran harus nyata, tidak mengarang angka. Pilot di klien pertama mempercepat validasi. |
| **Pembagian paket** | **Dasar**: semua fitur V1 + FR-202, 203, 205, 207, 208, 209, 210. **Plus**: Dasar + FR-201 (WhatsApp otomatis), 204, 206 (self-order QR), 211, 212, 213. Fitur diatur lewat flag paket di `Subscription`, nominal harga ditentukan tim bisnis. | Fitur yang bikin adopsi dan kontrol (template, laba bersih, anti-curang) ada di paket dasar. Fitur yang punya biaya variabel (WhatsApp API, QRIS self-order) ada di paket atas. |

### Asumsi

- Biaya bahan baku tidak dihitung ulang sebagai pengeluaran di laba bersih karena sudah masuk HPP; hutang dan pembelian bahan hanya muncul sebagai arus kas.
- Komisi channel online dihitung dari subtotal item sebelum pajak dan service charge.
- Multi-outlet (V2.5) tidak mengubah desain V2: semua data baru tetap di bawah `tenantId`, sehingga `outletId` bisa ditambahkan tanpa migrasi besar.
- Backlog Tier C (waste tracking, menu engineering, mode Lite, presensi) dijadwalkan setelah data pemakaian V2.0 terkumpul.
