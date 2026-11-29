
# DESIGN.md — NusaKasir POS

> **Product:** NusaKasir POS
> **Product:** StackPlus Studio
> **Category:** Point of Sale & F&B Inventory Management
> **Design Direction:** Modern F&B Operations
> **Target Market:** Indonesian F&B SMEs
> **Reference:** `docs/ui.md` (UI System V3)

---

## 1. Design Vision

NusaKasir adalah sistem POS untuk membantu bisnis kuliner menjalankan operasional harian dengan lebih cepat, teratur, dan terkontrol.

Desain harus merepresentasikan aplikasi operasional bisnis yang praktis dan modern, bukan sekadar dashboard administrasi atau aplikasi kasir konvensional.

Karakter utama:

- **Fast:** Mendukung proses transaksi yang cepat dan minim hambatan.
- **Practical:** Mudah dipahami oleh kasir maupun pemilik usaha.
- **Reliable:** Memberikan kejelasan informasi transaksi dan stok.
- **Modern:** Memiliki tampilan SaaS yang profesional dan relevan.
- **Operational:** Berorientasi pada aktivitas bisnis sehari-hari.
- **Approachable:** Tidak rumit bagi pengguna UMKM dengan tingkat pengalaman teknologi yang beragam.

Prinsip utamanya adalah membuat teknologi bekerja di belakang operasional bisnis, sehingga pengguna dapat lebih fokus melayani pelanggan.

## 2. Brand Expression

NusaKasir harus memiliki identitas visual yang modern, ramah, dan profesional.

Ekspresi visual harus mencerminkan bisnis F&B yang dinamis tanpa membuat aplikasi terlihat seperti aplikasi konsumen atau sekadar website promosi restoran.

Identitas StackPlus tetap menjadi fondasi, sementara karakter NusaKasir dibangun melalui komposisi, hierarki informasi, dan pengalaman operasionalnya.

Arah visual:

- Clean dan modern.
- Praktis dan komunikatif.
- Profesional tetapi tidak kaku.
- Memiliki hierarki visual yang tegas.
- Mengutamakan keterbacaan dalam aktivitas operasional.
- Tidak bergantung pada dekorasi untuk menciptakan kesan modern.

## 3. Product Experience

NusaKasir memiliki beberapa konteks penggunaan utama.

### Cashier & Point of Sale

Ini merupakan pengalaman inti produk.

Karakter desain:

- Mengutamakan kecepatan transaksi.
- Mudah digunakan melalui layar sentuh.
- Produk dan kategori mudah ditemukan.
- Informasi pesanan dan total pembayaran terlihat jelas.
- Alur penambahan pesanan hingga pembayaran terasa langsung dan intuitif.
- Mengurangi interaksi yang tidak diperlukan saat melayani pelanggan.

Layar kasir harus menjadi area kerja utama, bukan dashboard yang dipenuhi informasi sekunder.

### Inventory & Recipe Management

Pengalaman untuk mengelola produk, bahan baku, dan resep.

Karakter desain:

- Informasi stok mudah dipantau.
- Hubungan antara produk, resep, dan bahan baku mudah dipahami.
- Status stok dan kebutuhan restock terlihat jelas.
- Pengelolaan data tetap terstruktur meskipun jumlah produk dan bahan bertambah.

### Sales & Business Monitoring

Pengalaman untuk memantau performa operasional bisnis.

Karakter desain:

- Ringkasan penjualan mudah dipahami.
- Informasi omzet dan transaksi memiliki prioritas yang jelas.
- Tren dan aktivitas bisnis mudah dipindai.
- Peringatan operasional tidak tenggelam dalam informasi lainnya.

### Shift & Outlet Operations

Pengalaman untuk mendukung aktivitas operasional kasir dan outlet.

Karakter desain:

- Status aktivitas mudah dikenali.
- Informasi shift dan transaksi mudah ditelusuri.
- Konteks outlet terlihat jelas.
- Aktivitas operasional tidak dibuat lebih rumit dari kebutuhan sebenarnya.

## 4. Visual Direction

### Layout & Composition

Komposisi antarmuka harus mengikuti kebutuhan setiap aktivitas.

Layar kasir membutuhkan pendekatan yang berorientasi pada transaksi dan interaksi cepat. Sementara itu, halaman inventori dan laporan membutuhkan pendekatan yang lebih terstruktur untuk membaca dan mengelola informasi.

Jangan memaksakan seluruh halaman menggunakan pola dashboard yang sama.

### Information Hierarchy

Informasi yang berkaitan langsung dengan transaksi harus memiliki prioritas visual tertinggi.

Pengguna harus dapat membedakan dengan cepat:

- Produk dan pesanan.
- Harga dan total pembayaran.
- Status transaksi.
- Kondisi stok.
- Informasi operasional.
- Ringkasan performa bisnis.

### Cross-Device Experience

NusaKasir digunakan melalui browser desktop, laptop, tablet kasir, dan perangkat mobile.

Pengalaman harus menyesuaikan konteks perangkat. Layar kasir perlu nyaman untuk interaksi sentuh, sedangkan halaman pengelolaan dan monitoring harus tetap mudah digunakan pada berbagai ukuran layar.

## 5. Experience Principles

1. **Speed over Complexity:** Aktivitas transaksi harus cepat dan tidak berbelit.
2. **Clarity over Decoration:** Informasi operasional harus lebih menonjol daripada ornamen.
3. **Touch-friendly by Design:** Interaksi kasir harus nyaman digunakan melalui layar sentuh.
4. **Operational Consistency:** Pengalaman antarfitur harus terasa sebagai satu sistem.
5. **Visible Feedback:** Setiap tindakan penting harus memberikan respons yang mudah dipahami.
6. **Data at a Glance:** Informasi penting harus mudah ditemukan dan dipindai.
7. **Simple for Everyone:** Antarmuka harus dapat dipahami oleh kasir dan pemilik usaha tanpa pengalaman teknis khusus.

## 6. Design Boundaries

Hindari:

- Tampilan dashboard SaaS generik.
- Layar kasir yang diperlakukan seperti halaman administrasi biasa.
- Alur transaksi dengan terlalu banyak langkah.
- Tombol dan kontrol yang tidak nyaman untuk layar sentuh.
- Penggunaan card secara berlebihan.
- Dekorasi visual yang mengganggu aktivitas kasir.
- Animasi yang memperlambat interaksi.
- Informasi penting yang tersembunyi di balik banyak navigasi.
- Komposisi seluruh halaman yang monoton.
- Tampilan yang terlalu ramai atau menyerupai aplikasi promosi F&B.

---

**Design Statement**

> NusaKasir is a modern F&B operations platform designed to make daily transactions faster, inventory easier to control, and business performance clearer.
