# StackPlus POS — Design Direction

Dokumen ini menjadi acuan visual, interaksi, dan copy untuk aplikasi StackPlus POS. Gunakan bersama komponen yang sudah ada; arah desain bukan alasan untuk membuat ulang alur produk yang bekerja.

Audit visual ini memakai gambar berikut sebagai referensi gaya, bukan untuk menyalin merek, konten, atau susunan halaman:

![Referensi gaya visual untuk StackPlus POS](./original-6d8c4ad6d535bf227ef7cc6a038eadd4.webp)

## 1. Identitas

**StackPlus POS terasa modern, tegas, dan mudah dipakai untuk bekerja.** Bahasa visualnya menggabungkan kontras charcoal dan putih, bidang abu-abu dingin yang lembut, aksen oranye yang terukur, sudut panel yang rapi, serta screenshot produk yang nyata. Dashboard tetap menjadi alat operasional; gaya landing page tidak dipaksakan ke alur kasir.

Karakter yang dicari:

- **Precise:** hierarchy jelas, label singkat, angka dan status mudah dipindai.
- **Inventive:** ada satu keputusan visual yang khas pada setiap layar, bukan tumpukan dekorasi.
- **Grounded:** visual dan copy berasal dari pekerjaan, data, dan aset StackPlus yang nyata.
- **Warm:** bahasa manusiawi, bantuan kontekstual, dan empty state yang membantu.
- **Confident:** primary action terlihat jelas tanpa membuat setiap elemen berteriak.

Tiga dial desain untuk menjaga konsistensi:

| Dial   | Nilai | Cara menerapkannya                                                                                |
| ------ | ----- | ------------------------------------------------------------------------------------------------- |
| Energy | 2/5   | Gunakan oranye untuk aksi utama dan state terpilih; biarkan data dan ruang putih mendominasi.    |
| Rhythm | 3/5   | Campurkan section editorial, list, table, dan card sesuai kebutuhan konten. Hindari grid seragam. |
| Motion | 2/5   | Animasi singkat untuk orientasi dan feedback. Tidak ada autoplay yang mengganggu pekerjaan.       |

## 2. Prinsip utama

### Content before decoration

Komposisi mengikuti informasi dan tugas pengguna. Jangan menambahkan section, badge, gradient, atau ilustrasi hanya untuk mengisi ruang. Sebelum memakai teknik visual, tulis tujuan fungsionalnya: hierarchy, grouping, orientation, feedback, atau brand recognition.

### One clear focal point

Setiap layar memiliki satu fokus utama. Landing page dapat memakai headline editorial. Dashboard memakai pekerjaan yang perlu dilakukan, seperti approval, transaksi, atau progress. Jangan memberi bobot visual yang sama pada semua card.

### Real evidence over claims

Gunakan project, screenshot, angka, nama, dan testimonial yang benar-benar tersedia. Jangan membuat statistik, logo klien, review, sertifikasi, atau hasil bisnis baru. Jika data belum ada, tampilkan keadaan kosong yang jujur dan arah tindakan yang jelas.

### Consistent tokens, flexible structure

Warna, type scale, spacing, border, focus state, dan motion harus konsisten. Layout boleh berubah mengikuti produk. Website agency tidak perlu dipaksakan menjadi layout dashboard, dan dashboard tidak perlu meniru hero marketing.

### Useful density

Produk operasional boleh padat, tetapi tidak boleh terasa sesak. Kelompokkan informasi berdasarkan keputusan yang dibuat pengguna. Sembunyikan detail sekunder di drawer, disclosure, atau detail view, bukan dengan mengecilkan teks sampai sulit dibaca.

## 3. Color system

Gunakan token berikut sebagai source of truth. Hindari nilai warna baru di tingkat komponen kecuali untuk status semantik yang tercantum di bawah.

### Core palette

| Token            | Hex         | Peran                                                                  |
| ---------------- | ----------- | ---------------------------------------------------------------------- |
| Token                  | Hex         | Peran                                                                  |
| ---------------------- | ----------- | ---------------------------------------------------------------------- |
| `brand-background`     | `#F7F8FA`   | Canvas aplikasi dan latar halaman operasional.                        |
| `brand-surface`        | `#FFFFFF`   | Card, panel, navigation, dan form container.                           |
| `brand-surface-alt`    | `#F2F4F7`   | Header tabel, toolbar, selected row, dan area pembanding.              |
| `brand-line`           | `#E3E6EB`   | Border, divider, dan garis tabel.                                      |
| `brand-line-strong`    | `#838B98`   | Outline kontrol dengan kontras minimal 3:1 pada surface terang.      |
| `brand-ink`            | `#434750`   | Body copy, metadata, dan label sekunder.                               |
| `brand-ink-dark`       | `#17191E`   | Heading, value penting, dan teks utama.                                |
| `brand-primary`        | `#C84A0C`   | CTA utama, route aktif, focus ring, dan highlight yang perlu ditemukan.|
| `brand-primary-dark`   | `#A83B08`   | Hover atau pressed state CTA.                                          |
| `brand-primary-soft`   | `#FFF0E7`   | Selected state dan penanda oranye berintensitas rendah.                |
| `brand-inverse`        | `#17181C`   | Bidang gelap untuk showcase atau CTA publik, bukan canvas dashboard.   |
| `brand-ink-on-inverse` | `#F7F7F5`   | Heading dan copy pada bidang gelap.                                    |

Dashboard dan alur kasir memakai canvas terang. Charcoal dipakai pada showcase yang memang memerlukan kontras brand; oranye tidak menjadi warna latar besar atau dekorasi berulang.

### Semantic status colors

Status memiliki arti, bukan dekorasi. Gunakan bersama label atau icon, jangan hanya mengandalkan warna.

| Status  | Nilai rekomendasi | Contoh                                          |
| ------- | ----------------- | ----------------------------------------------- |
| Success | `#247A4A` / `#E9F6ED` | Saved, paid, approved, completed.               |
| Warning | `#A65B0A` / `#FFF4DD` | Needs review, approaching limit, pending input. |
| Danger  | `#C43A32` / `#FCEDEA` | Failed, rejected, destructive confirmation.     |
| Info    | `#245D8E` / `#EAF2F8` | Informational hint atau system update.          |

Jangan membuat rainbow chart. Dalam satu chart, gunakan satu warna utama, accent untuk pembanding, dan semantic colors hanya untuk status.

## 4. Typography

Gunakan **Inter** melalui variable font yang sudah tersedia pada root layout. Gunakan font yang sama untuk body, heading, tabel, form, dan navigasi agar hirarki terasa konsisten; bedakan level lewat ukuran, weight, dan jarak, bukan dengan menambah keluarga font.

| Level           | Ukuran awal                      | Weight   | Penggunaan                                                   |
| --------------- | -------------------------------- | -------- | ------------------------------------------------------------ |
| Display         | `clamp(3rem, 7vw, 7rem)`       | 600      | Hero atau halaman campaign dengan satu headline utama.       |
| Page title      | `clamp(2.5rem, 5vw, 5rem)`     | 600      | Judul halaman publik atau product module.                    |
| Section title   | `clamp(1.75rem, 3vw, 3.75rem)` | 600      | Pembuka section yang memerlukan hierarchy kuat.              |
| Card title      | `1.25rem–1.5rem`              | 600      | Nama layanan, plan, atau object utama.                       |
| Body            | `1rem`                         | 400–500 | Copy yang dibaca terus-menerus. Line-height sekitar `1.6`. |
| Meta            | `0.75rem–0.875rem`            | 600–700 | Status, category, year, timestamp, dan helper.               |
| Editorial label | `0.68rem`                      | 700      | Uppercase dengan letter spacing, hanya untuk orientasi.      |

Rules:

- Heading memakai tracking sedikit rapat; body memakai line-height lapang.
- Jangan memakai uppercase untuk paragraph atau kalimat panjang.
- Satu heading menyampaikan satu gagasan. Hindari headline yang hanya berisi buzzword.
- Jangan menggunakan monospace sebagai gaya teknologi kecuali data memang berupa kode, ID, atau log.
- Pastikan wrapping tetap masuk akal pada 320px dan saat font diperbesar.

## 5. Layout dan spacing

### Marketing and public pages

- Gunakan canvas maksimum sekitar `1440px`.
- Padding horizontal: sekitar `20px` pada mobile, `32px` pada tablet, `48px` pada desktop.
- Gunakan grid 12 kolom hanya ketika hubungan antar kolom memang penting. Section sederhana boleh memakai one-column flow.
- Variasikan ritme: editorial split, list dengan divider, image frame, dan grid. Jangan membuat semua section menjadi judul tengah lalu card tiga kolom.
- Background berganti karena fungsi section berbeda, bukan sebagai pola selang-seling otomatis.
- Untuk halaman showcase, gunakan bidang charcoal sebagai pembuka atau CTA penutup; section informatif tetap terang dengan panel abu-abu dingin.
- Hero boleh memakai komposisi editorial dan satu screenshot produk di dalam frame device. Jangan menyalin logo, teks, testimonial, statistik, atau struktur section dari gambar referensi.

### Product applications

- Utamakan task shell: top bar atau sidebar ringkas, page title, context/filter row, content region, lalu secondary actions.
- Navigation aktif memakai `primary` atau `accent` secara terukur. Jangan memberi background accent pada seluruh sidebar.
- Konten data memakai `surface` dan `surface-alt`; canvas tetap memiliki ruang bernapas.
- Table, kanban, timeline, dan form dipilih berdasarkan pekerjaan pengguna. Jangan memaksa semua data masuk ke card.
- Saat mobile, table yang tidak dapat direflow harus berada dalam scroll container dengan label yang jelas. Jangan membuat seluruh halaman bocor horizontal.
- Dashboard memakai warna netral terang agar angka, status, dan pekerjaan utama terbaca lama. Pilih satu aksi primer oranye per kelompok tugas.

### Spacing scale

Gunakan skala yang konsisten: `4, 8, 12, 16, 24, 32, 48, 64, 96`. Jarak besar membedakan kelompok informasi; jarak kecil mengikat label dengan value. Jangan memberi padding yang sama untuk setiap komponen.

## 6. Surfaces, borders, and shape

- Default card radius: `16px` (`rounded-2xl` pada Tailwind).
- Radius lebih besar hanya untuk image frame atau hero container yang memang menjadi satu bidang visual.
- Button, input, dan tab boleh rounded, tetapi tidak semua elemen harus pill.
- Gunakan border `line` sebagai struktur. Shadow hanya untuk elevasi yang benar-benar diperlukan, seperti popover atau drag target.
- Hindari glassmorphism, blur, glow, grid background, dan gradient sebagai default. Pakai hanya jika menjelaskan layer, depth, atau fokus tertentu.
- Warna `accent` dipakai pada detail yang ingin ditemukan mata: focus, progress, selected marker, atau satu bagian headline.

## 7. Iconography

- Gunakan **Lucide React** untuk aksi dan konsep antarmuka: search, filter, edit, calendar, check, upload, menu, dan navigation.
- Gunakan **react-icons** hanya untuk brand atau social mark yang tidak tersedia di Lucide, seperti Instagram, LinkedIn, dan TikTok.
- Icon harus memiliki label yang terlihat atau accessible name. Icon-only button wajib memiliki `aria-label` dan target minimal `44px`.
- Jangan memakai icon sparkle, robot, diamond, atau lightning sebagai hiasan AI tanpa makna produk yang jelas.
- Jangan mencampur banyak style icon dalam satu control group.

## 8. Imagery and assets

Gunakan aset yang sudah dimiliki StackPlus dari `public/images` dan asset brand yang sudah tersedia. Pilih gambar berdasarkan peran:

- Foto studio dan tim: trust, process, culture, dan about.
- Mockup device: project, case study, dan proof of work.
- Screenshot produk: onboarding atau feature explanation yang benar-benar merepresentasikan produk.
- Logo: lockup terkontrol, tidak dipakai sebagai dekorasi berulang.

Rules gambar:

- Setiap gambar memiliki alt text yang menjelaskan isi atau fungsi, bukan sekadar nama file.
- Gunakan `object-cover` hanya ketika crop memang disengaja; gunakan `object-contain` untuk logo dan UI screenshot yang perlu utuh.
- Loading indicator hanya muncul saat gambar benar-benar menunggu. Bila remote image gagal, gunakan fallback lokal yang relevan atau empty state yang jujur.
- Jangan menampilkan skeleton sebagai product screenshot.
- Untuk mockup laptop atau device POS, ambil screenshot dari dashboard yang benar-benar ada. Pertahankan rasio dan isi layar dengan `object-contain`; jangan menggambar ulang UI atau mengganti data produk dengan angka klaim.
- Gunakan data demo atau samarkan identitas pelanggan, outlet, dan transaksi sebelum screenshot dipublikasikan.
- Jangan menambahkan gambar hanya untuk menutup ruang kosong. Setiap aset baru harus punya fungsi yang jelas dan sumber yang dapat diverifikasi.

## 9. Component patterns for StackPlus products

### POS

Optimalkan kecepatan transaksi dan penggunaan touch. Pencarian produk, keranjang, pembayaran, shift, dan feedback stok harus lebih menonjol daripada informasi sekunder. Tombol checkout dan payment memiliki target besar, feedback sukses singkat, dan tidak menggunakan animasi yang menahan alur kasir. Gunakan oranye pada aksi utama dan status aktif, bukan pada setiap kartu atau navigasi.

Screenshot dashboard yang dimasukkan ke mockup laptop harus berasal dari halaman aplikasi aktual. Ambil pada viewport desktop yang representatif, gunakan data demo/sanitized, dan jangan menambahkan card, chart, atau metrik yang tidak tersedia di produk.

## 10. Interaction, loading, and motion

### Card swipe

Gunakan card swipe hanya saat kartu memang merupakan pilihan atau rangkaian yang wajar untuk dibandingkan, seperti team rail, package comparison, portfolio gallery, atau related projects.

- Mobile: horizontal scroll dengan `scroll-snap`, gap yang jelas, dan card pertama terlihat penuh.
- Desktop: kembali ke grid atau layout yang dapat dipindai tanpa swipe.
- Beri hint singkat seperti “Swipe to compare packages” hanya pada mobile dan hanya ketika area benar-benar dapat digeser.
- Semua card tetap dapat dicapai dengan keyboard. Swipe tidak boleh menjadi satu-satunya cara mengakses konten.
- Jangan autoplay card atau carousel yang memindahkan fokus pengguna.

Preview perangkat landing muncul langsung setelah headline utama. Screenshot dashboard aktual memakai bezel laptop, tablet, dan ponsel tanpa panel atau kotak pembungkus; hanya satu perangkat terlihat pada satu waktu. Autoplay berinterval 6 detik memiliki kontrol jeda berupa ikon, tidak memindahkan fokus, dan berhenti saat hover, fokus keyboard, tab tersembunyi, atau preview berada di luar viewport. Preferensi reduced motion menonaktifkan autoplay dan transisi; indikator pilihan dan navigasi keyboard tetap tersedia. Swipe manual menghentikan autoplay sampai pengunjung memilih untuk memutarnya lagi. Deskripsi perangkat, resolusi layar, penghitung slide, dan panel ringkasan modul tidak ditampilkan di hero.

### Comet outline

Comet outline adalah indikator loading khas StackPlus. Gunakan hanya untuk request atau image yang sedang menunggu:

- image preview yang belum selesai dimuat;
- fetch package setelah category berubah;
- route atau data state yang memang belum siap.

Sembunyikan comet segera setelah state `ready`, `error`, atau `empty`. Jangan menampilkan comet pada tab yang tidak melakukan request, pada static content, atau sebagai decoration. Sediakan `role="status"`, `aria-live="polite"`, dan `aria-busy="true"` pada container loading.

### Motion

- Transition default: sekitar `150–300ms`, gunakan untuk perubahan state dan hover.
- Reveal dipakai dengan hemat untuk membantu orientasi, bukan untuk setiap element.
- Jangan menggunakan bounce, parallax, spinning icon tanpa arti, atau animasi pada semua card.
- Hormati `prefers-reduced-motion`. Ketika aktif, hentikan marquee, orbit comet, reveal, dan scroll behavior yang tidak perlu.

## 11. Forms, tables, and state design

### Forms

- Label selalu terlihat dan berada dekat field.
- Field minimal `44px` tinggi, memiliki focus ring yang jelas, dan tidak bergantung pada placeholder.
- Validasi ditampilkan dekat field yang bermasalah, dengan bahasa yang memberi langkah perbaikan.
- Submit state harus membedakan `idle`, `sending`, `success`, dan `error`.
- Jangan menghapus input pengguna ketika request gagal.

### Tables and filters

- Tampilkan kolom yang membantu keputusan utama terlebih dahulu.
- Gunakan alignment konsisten untuk angka, tanggal, status, dan action.
- Filter aktif harus terlihat dan dapat dihapus satu per satu.
- Empty, loading, error, dan populated state harus memiliki layout yang sengaja dibuat.
- Pagination, sorting, dan filter harus memiliki accessible name dan state yang bisa dibaca screen reader.

### State copy

Gunakan copy yang spesifik:

- Empty: jelaskan apa yang belum ada dan action berikutnya.
- Loading: sebutkan apa yang sedang dimuat.
- Error: jelaskan bahwa request gagal dan berikan retry atau jalur alternatif.
- Success: jelaskan perubahan yang sudah diterima sistem.

## 12. Copywriting and SEO

- Tulis dengan kata kerja konkret dan sebutkan objeknya.
- Pertahankan konten bisnis yang benar. Rapikan struktur, grammar, dan hierarchy tanpa mengubah fakta.
- Hindari “seamless”, “revolutionary”, “next-generation”, “powerful”, “unlock”, dan frasa promosi lain jika tidak menambah informasi.
- Hindari CTA generik. “Review package scope”, “Book a 30-minute call”, atau “Send project enquiry” lebih jelas daripada “Get Started”.
- Satu page title, satu H1, lalu H2 berdasarkan kelompok informasi.
- Metadata, canonical, Open Graph, JSON-LD, dan alt text harus sesuai isi halaman. Jangan memasukkan claim yang tidak muncul di produk.
- Jika produk ditujukan untuk Indonesia, gunakan Bahasa Indonesia yang natural. Jika interface memakai English, konsistenkan istilah domain dan jangan mencampur bahasa tanpa alasan.

## 13. Accessibility and quality bar

Sebelum selesai, pastikan:

- contrast teks dan control dapat dibaca pada dark dan light surface;
- focus keyboard terlihat pada semua link, button, tab, input, dan disclosure;
- target sentuh minimal `44 x 44px` dengan jarak yang cukup;
- tidak ada horizontal overflow pada 320px, tablet, atau desktop;
- hover memiliki padanan tap dan tidak menyembunyikan fungsi penting;
- heading hierarchy dan landmark semantic masuk akal;
- loading, error, success, dan empty state dapat dipahami tanpa warna saja;
- reduced motion tetap nyaman;
- semua aksi benar-benar bekerja atau tidak ditampilkan.

## 14. Anti Slop gate untuk AI

Sebelum menulis UI baru, jawab secara singkat:

1. Apa pekerjaan pengguna di layar ini?
2. Informasi apa yang harus menjadi fokus pertama?
3. Mengapa layout, warna, icon, atau motion ini diperlukan?
4. Data dan copy mana yang menjadi bukti nyata?
5. Bagaimana layar ini bekerja saat loading, empty, error, mobile, keyboard-only, dan reduced motion?

Tolak hasil yang hanya terdiri dari hero generik, gradient biru-ungu, bento grid, tiga pricing card, badge “AI Powered”, testimonial palsu, statistik rekaan, icon dekoratif, atau section yang dibuat untuk mengisi template. StackPlus boleh memakai teknik tersebut jika konteks produk membutuhkannya dan alasan penggunaannya dapat dijelaskan.

## 15. Implementation reference

Token warna dan kontrol berada di `apps/web/src/app/tokens.css`; mapping Tailwind dan shadcn ada di `apps/web/src/app/globals.css`. Aturan dasar ada di `apps/web/src/app/base.css`, sedangkan anatomi halaman operasional ada di `apps/web/src/app/workspace.css`.

Komponen POS yang menjadi acuan perilaku meliputi `Button`, `Input`, `Card`, `ModalSurface`, `LoadingState`, `ErrorState`, dan `ConfirmAction` di `apps/web/src/components/ui/`.

Saat menambah komponen baru, gunakan token dan pola di atas terlebih dahulu. Buat variasi hanya ketika kebutuhan konten atau task pengguna memang berbeda.
