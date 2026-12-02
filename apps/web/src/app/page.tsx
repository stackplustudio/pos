import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Check,
  ChefHat,
  Clock3,
  Laptop,
  Monitor,
  QrCode,
  ShieldCheck,
  Smartphone,
  Truck,
  Banknote,
  ClipboardList,
  ReceiptText,
  UsersRound,
  WalletCards,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { DeviceShowcase } from "@/components/landing/DeviceShowcase";

const everydayTools = [
  { icon: ChefHat, title: "Antrean dapur", detail: "Ikuti status pesanan di Kitchen Display, dari menunggu sampai siap disajikan." },
  { icon: ClipboardList, title: "Pre-order dan pesanan meja", detail: "Catat pesanan terjadwal dan sediakan menu yang dapat diakses lewat QR meja." },
  { icon: Truck, title: "Pembelian dan pemasok", detail: "Buat daftar belanja, pesan bahan ke pemasok, lalu catat penerimaan barang." },
  { icon: WalletCards, title: "Kasbon dan pengeluaran", detail: "Catat piutang pelanggan, utang pemasok, dan biaya operasional outlet." },
  { icon: ReceiptText, title: "Struk dan riwayat transaksi", detail: "Buka kembali detail transaksi, cetak struk, atau bagikan tautan struk digital." },
  { icon: UsersRound, title: "Pegawai dan hak akses", detail: "Kelola akun tim sesuai peran, dengan otorisasi untuk tindakan kasir tertentu." },
];

const teamRoles = [
  { name: "Pemilik", task: "Lihat hasilnya, telusuri rinciannya.", detail: "Pantau penjualan, laba rugi, pengeluaran, dan audit aktivitas kasir dari ruang kerja outlet." },
  { name: "Manajer", task: "Siapkan outlet untuk shift berikutnya.", detail: "Kelola menu dan resep, cek stok bahan, lakukan opname, serta susun pembelian ke pemasok." },
  { name: "Kasir", task: "Fokus pada pesanan di depan Anda.", detail: "Pilih menu, catat pembayaran, bagikan struk, lalu cocokkan hasil penjualan saat menutup shift." },
  { name: "Tim dapur", task: "Ikuti pesanan yang perlu disiapkan.", detail: "Kitchen Display menyusun antrean pesanan agar pekerjaan dapur dapat diikuti dari satu layar." },
];

const platforms = [
  { name: "Windows", detail: "Browser desktop untuk kasir & backoffice", icon: Monitor },
  { name: "macOS", detail: "Browser desktop untuk manajemen outlet", icon: Laptop },
  { name: "Android", detail: "Tablet meja kasir & layar dapur", icon: Smartphone },
  { name: "iOS", detail: "Browser mobile untuk cek stok & laporan", icon: Smartphone },
];

const workflowStages = [
  {
    step: "01",
    title: "Kasir melayani pesanan & pembayaran",
    detail:
      "Pilih menu, catat pesanan langsung atau dari aplikasi pesan-antar, lalu terima pembayaran tunai, QRIS, atau kasbon.",
  },
  {
    step: "02",
    title: "Pesanan masuk ke Kitchen Display & Meja QR",
    detail:
      "Pelanggan bisa memindai QR meja untuk melihat menu atau memesan mandiri, sementara dapur memantau antrean masak secara real-time.",
  },
  {
    step: "03",
    title: "Stok bahan baku terpotong sesuai resep",
    detail:
      "Takaran bahan terhubung ke setiap menu. Stok berkurang saat transaksi selesai, sehingga kebutuhan belanja dapat dipantau.",
  },
  {
    step: "04",
    title: "Pemilik memantau margin, audit & laba bersih",
    detail:
      "Pengeluaran harian, perubahan harga beli bahan, serta void atau diskon kasir tercatat dengan PIN otorisasi manager.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen min-w-0 bg-brand-background text-brand-ink font-sans [overflow-wrap:anywhere]">
      <header className="sticky top-0 z-nav border-b border-brand-line bg-brand-surface">
        <nav
          aria-label="Navigasi utama"
          className="mx-auto flex min-h-16 max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-2 sm:px-8 lg:px-12"
        >
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-lg focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            <BrandLogo variant="light" priority className="max-w-full [&_img]:h-auto [&_img]:max-w-[154px]" />
          </Link>

          <div className="flex items-center gap-2 sm:gap-6">
            <a
              href="#alur-kerja"
              className="hidden min-h-11 items-center text-sm font-medium text-brand-ink-muted transition-colors hover:text-brand-primary md:inline-flex"
            >
              Alur kerja
            </a>
            <a
              href="#fitur"
              className="hidden min-h-11 items-center text-sm font-medium text-brand-ink-muted transition-colors hover:text-brand-primary sm:inline-flex"
            >
              Fitur
            </a>
            <a
              href="#perangkat"
              className="hidden min-h-11 items-center text-sm font-medium text-brand-ink-muted transition-colors hover:text-brand-primary sm:inline-flex"
            >
              Perangkat
            </a>
            <a href="#pembayaran" className="hidden min-h-11 items-center text-sm font-medium text-brand-ink-muted transition-colors hover:text-brand-primary lg:inline-flex">Pembayaran</a>
            <a href="#untuk-siapa" className="hidden min-h-11 items-center text-sm font-medium text-brand-ink-muted transition-colors hover:text-brand-primary xl:inline-flex">Untuk tim</a>
            <Link
              href="/auth/login"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-primary-dark"
            >
              <span className="sm:hidden">Masuk</span>
              <span className="hidden sm:inline">Masuk ke outlet</span>
            </Link>
          </div>
        </nav>
      </header>

      <main id="main-content">
        <section className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:px-12 lg:py-20 [&>*]:min-w-0">
          <div className="max-w-2xl">
            <h1 className="text-[clamp(2.25rem,4.5vw,3.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-brand-ink-dark">
              Kasir cepat di meja,{" "}
              <span className="text-brand-primary">stok dapur ikut tercatat.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-[1.6] text-brand-ink">
              StackPlus POS menyatukan layar kasir, antrean dapur, pemotongan stok bahan baku dari
              resep, serta laporan laba bersih harian untuk bisnis kuliner.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/auth/login"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-6 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-primary-dark"
              >
                <span>Masuk ke akun outlet</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-brand-line-strong bg-brand-surface px-5 text-sm font-semibold text-brand-ink-dark transition-colors duration-150 hover:bg-brand-surface-alt"
              >
                Daftarkan outlet baru
              </Link>
            </div>
            <ul className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-brand-ink-muted">
              <li className="inline-flex items-center gap-1.5">
                <Check size={15} className="text-brand-primary" aria-hidden="true" />
                <span>Kasir untuk tablet dan desktop</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Check size={15} className="text-brand-primary" aria-hidden="true" />
                <span>Stok terpotong sesuai resep</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Check size={15} className="text-brand-primary" aria-hidden="true" />
                <span>Pesan lewat QR, bagikan struk digital</span>
              </li>
            </ul>
          </div>

          <aside
            aria-label="Ringkasan alur operasional StackPlus POS"
            className="mx-auto w-full max-w-[520px] rounded-2xl border border-brand-line bg-brand-surface p-5 shadow-card sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-line pb-4">
              <div>
                <p className="text-sm font-semibold text-brand-ink-dark">
                  Ruang Kerja Outlet StackPlus POS
                </p>
                <p className="text-xs text-brand-ink-muted">
                  Empat modul yang berjalan serempak setiap shift
                </p>
              </div>
              <span className="rounded-md bg-brand-surface-alt px-2.5 py-1 text-xs font-medium text-brand-ink">
                Operasional
              </span>
            </div>

            <div className="mt-4 divide-y divide-brand-line">
              <div className="flex items-start justify-between gap-4 py-3.5 first:pt-1">
                <div>
                  <p className="text-xs font-medium text-brand-ink-muted">Kasir &amp; Shift</p>
                  <p className="mt-0.5 text-sm font-semibold text-brand-ink-dark">
                    Transaksi Tunai, QRIS, Kasbon &amp; Channel Online
                  </p>
                </div>
                <Clock3 size={18} className="mt-0.5 shrink-0 text-brand-primary" aria-hidden="true" />
              </div>

              <div className="flex items-start justify-between gap-4 py-3.5">
                <div>
                  <p className="text-xs font-medium text-brand-ink-muted">Dapur &amp; Meja QR</p>
                  <p className="mt-0.5 text-sm font-semibold text-brand-ink-dark">
                    Kitchen Display antrean masak &amp; order meja mandiri
                  </p>
                </div>
                <ChefHat size={18} className="mt-0.5 shrink-0 text-brand-ink-dark" aria-hidden="true" />
              </div>

              <div className="flex items-start justify-between gap-4 py-3.5">
                <div>
                  <p className="text-xs font-medium text-brand-ink-muted">Inventori Bahan Baku</p>
                  <p className="mt-0.5 text-sm font-semibold text-brand-ink-dark">
                    Estimasi sisa stok, stok opname &amp; PO supplier
                  </p>
                </div>
                <Truck size={18} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
              </div>

              <div className="flex items-start justify-between gap-4 py-3.5 last:pb-1">
                <div>
                  <p className="text-xs font-medium text-brand-ink-muted">Kontrol Pemilik</p>
                  <p className="mt-0.5 text-sm font-semibold text-brand-ink-dark">
                    Laporan laba bersih, alert margin &amp; audit void kasir
                  </p>
                </div>
                <BarChart3 size={18} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
              </div>
            </div>
          </aside>
        </section>

        <DeviceShowcase />

        <section
          id="alur-kerja"
          className="scroll-mt-16 bg-brand-inverse py-16 text-brand-ink-on-inverse sm:py-20"
        >
          <div className="mx-auto grid max-w-[1440px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16 lg:px-12">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-brand-ink-muted-on-inverse">
                Alur Operasional
              </p>
              <h2 className="mt-3 text-[clamp(1.75rem,3vw,2.75rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-brand-ink-on-inverse">
                Dari meja kasir ke stok bahan baku tanpa rekap ulang.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-[1.6] text-brand-ink-muted-on-inverse">
                Setiap peran di outlet bekerja dari sumber data yang sama: kasir mencatat penjualan,
                dapur memproses pesanan, dan pemilik memantau margin serta kas shift.
              </p>
            </div>

            <ol className="divide-y divide-white/12 border-y border-white/12">
              {workflowStages.map((stage) => (
                <li
                  key={stage.step}
                  className="grid gap-2 py-5 sm:grid-cols-[64px_1fr] sm:items-start sm:gap-4"
                >
                  <span className="text-sm font-semibold tabular-nums text-brand-primary-soft">
                    {stage.step}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-brand-ink-on-inverse">
                      {stage.title}
                    </h3>
                    <p className="mt-1 text-sm leading-[1.6] text-brand-ink-muted-on-inverse">
                      {stage.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="fitur" className="scroll-mt-16 border-b border-brand-line bg-brand-surface py-16 sm:py-20">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-brand-ink-muted">
                Fitur unggulan
              </p>
              <h2 className="mt-2 text-[clamp(1.75rem,3vw,2.75rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-brand-ink-dark">
                Dirancang untuk pekerjaan harian di outlet kuliner
              </h2>
              <p className="mt-3 text-base leading-[1.6] text-brand-ink">
                Kasir fokus melayani pelanggan, dapur menerima pesanan rapi, dan pemilik memantau
                keuntungan tanpa spreadsheet terpisah.
              </p>
            </div>

            <article className="mt-10 grid gap-6 rounded-2xl border border-brand-line bg-brand-background p-6 sm:p-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-primary-dark">
                  <QrCode size={16} aria-hidden="true" />
                  <span>Kasir, Multi-Channel &amp; Meja QR</span>
                </div>
                <h3 className="mt-3 text-xl font-semibold text-brand-ink-dark sm:text-2xl">
                  Selesaikan pesanan, teruskan pekerjaan berikutnya.
                </h3>
                <p className="mt-2.5 max-w-2xl text-sm leading-[1.6] text-brand-ink">
                  Catat pesanan langsung maupun dari aplikasi pesan-antar, pilih metode pembayaran,
                  dan simpan kasbon pelanggan. Setelah transaksi selesai, cetak struk atau kirimkan
                  tautannya lewat WhatsApp.
                </p>
              </div>
              <div className="rounded-xl border border-brand-line bg-brand-surface p-4 text-xs text-brand-ink">
                <p className="font-semibold text-brand-ink-dark">Cakupan alur kasir</p>
                <ul className="mt-2.5 space-y-2 text-brand-ink-muted">
                  <li className="flex items-center gap-2">
                    <Check size={14} className="shrink-0 text-brand-primary" aria-hidden="true" />
                    <span>Buka dan tutup shift dengan pencatatan modal awal</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="shrink-0 text-brand-primary" aria-hidden="true" />
                    <span>Pesan mandiri lewat QR meja langsung masuk KDS</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className="shrink-0 text-brand-primary" aria-hidden="true" />
                    <span>Tautan struk digital publik yang siap dibagikan</span>
                  </li>
                </ul>
              </div>
            </article>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <article className="flex flex-col justify-between rounded-2xl border border-brand-line bg-brand-surface p-6 sm:p-8">
                <div>
                  <span className="inline-flex size-10 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-primary-dark">
                    <Boxes size={20} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-brand-ink-dark">
                    Resep menu dan pembelian bahan baku
                  </h3>
                  <p className="mt-2 text-sm leading-[1.6] text-brand-ink">
                    Hubungkan setiap menu dengan komposisi bahan baku. Saat stok menipis, buat
                    daftar belanja atau Purchase Order ke supplier langsung dari halaman inventori.
                  </p>
                </div>
                <p className="mt-5 border-t border-brand-line pt-3 text-xs font-medium text-brand-ink-muted">
                  Termasuk fitur stok opname dan penyesuaian stok fisik.
                </p>
              </article>

              <article className="flex flex-col justify-between rounded-2xl border border-brand-line bg-brand-surface p-6 sm:p-8">
                <div>
                  <span className="inline-flex size-10 items-center justify-center rounded-lg bg-brand-surface-alt text-brand-ink-dark">
                    <ShieldCheck size={20} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-brand-ink-dark">
                    Pantau keuntungan dan aktivitas kasir
                  </h3>
                  <p className="mt-2 text-sm leading-[1.6] text-brand-ink">
                    Pantau alert margin ketika harga bahan naik, catat biaya operasional outlet,
                    serta lacak void dan diskon kasir dengan otorisasi PIN manager.
                  </p>
                </div>
                <p className="mt-5 border-t border-brand-line pt-3 text-xs font-medium text-brand-ink-muted">
                  Dilengkapi pembagian hak akses Owner, Manager, Kasir, dan Dapur.
                </p>
              </article>
            </div>

            <div className="mt-12 border-t border-brand-line pt-8">
              <h3 className="text-lg font-semibold text-brand-ink-dark">Pekerjaan lain tetap mendapat tempat.</h3>
              <div className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
                {everydayTools.map(({ icon: Icon, title, detail }) => (
                  <div key={title} className="flex items-start gap-3">
                    <Icon size={20} className="mt-0.5 shrink-0 text-brand-primary-dark" aria-hidden="true" />
                    <div>
                      <h4 className="text-sm font-semibold text-brand-ink-dark">{title}</h4>
                      <p className="mt-1.5 text-sm leading-relaxed text-brand-ink-muted">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="pembayaran" className="scroll-mt-16 border-b border-brand-line py-16 sm:py-20">
          <div className="mx-auto grid max-w-[1440px] gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:px-12">
            <div>
              <p className="text-xs font-semibold text-brand-primary-dark">Pembayaran</p>
              <h2 className="mt-3 text-[clamp(1.75rem,3vw,2.75rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-brand-ink-dark">Cara bayar boleh berbeda. Pencatatannya tetap rapi.</h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-brand-ink">Pilih metode sesuai transaksi. Tunai, QRIS outlet, dan kasbon tersedia dalam alur kasir yang sama, sehingga riwayat pembayaran mudah ditelusuri.</p>
            </div>
            <div>
              <dl className="divide-y divide-brand-line border-y border-brand-line">
                {[
                  { icon: Banknote, name: "Tunai", detail: "Masukkan uang yang diterima dan lihat kembalian sebelum transaksi diselesaikan." },
                  { icon: QrCode, name: "QRIS outlet", detail: "Pelanggan memindai kode merchant outlet. Kasir memeriksa dana yang masuk sebelum mengonfirmasi pembayaran." },
                  { icon: WalletCards, name: "Kasbon", detail: "Hubungkan transaksi dengan pelanggan agar piutang dan pelunasannya dapat dicatat." },
                ].map(({ icon: Icon, name, detail }) => (
                  <div key={name} className="flex gap-4 py-5">
                    <Icon size={22} className="mt-0.5 shrink-0 text-brand-primary-dark" aria-hidden="true" />
                    <div><dt className="font-semibold text-brand-ink-dark">{name}</dt><dd className="mt-1 text-sm leading-relaxed text-brand-ink-muted">{detail}</dd></div>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-xs leading-relaxed text-brand-ink-muted"><strong className="font-semibold text-brand-ink">Tentang payment gateway:</strong> QRIS saat ini memakai kode merchant outlet dan konfirmasi kasir. Verifikasi pembayaran otomatis melalui payment gateway belum tersedia.</p>
            </div>
          </div>
        </section>

        <section id="untuk-siapa" className="scroll-mt-16 bg-brand-surface py-16 sm:py-20">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            <div className="grid gap-5 lg:grid-cols-2 lg:gap-16">
              <div>
                <p className="text-xs font-semibold text-brand-primary-dark">Untuk tim di balik setiap pesanan</p>
                <h2 className="mt-3 text-[clamp(1.75rem,3vw,2.75rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-brand-ink-dark">Dari kasir sampai pemilik, ada pekerjaan yang saling terhubung.</h2>
              </div>
              <p className="max-w-lg self-end text-sm leading-relaxed text-brand-ink">Untuk usaha kuliner yang mengelola pesanan, resep, dan bahan baku—mulai dari kedai, kafe, sampai rumah makan. Setiap anggota tim memakai alur yang sesuai dengan pekerjaannya.</p>
            </div>
            <div className="mt-10 grid border-t border-brand-line sm:grid-cols-2 lg:grid-cols-4">
              {teamRoles.map(({ name, task, detail }) => (
                <article key={name} className="border-b border-brand-line py-6 sm:pr-7 lg:py-8">
                  <p className="text-xs font-semibold text-brand-primary-dark">{name}</p>
                  <h3 className="mt-3 max-w-xs text-lg font-semibold leading-snug text-brand-ink-dark">{task}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-brand-ink-muted">{detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="perangkat" className="scroll-mt-16 py-16 sm:py-20">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-brand-ink-muted">
                  Perangkat
                </p>
                <h2 className="mt-2 text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-brand-ink-dark">
                  Berjalan di perangkat yang sudah ada di outlet
                </h2>
                <p className="mt-3 max-w-md text-sm leading-[1.6] text-brand-ink">
                  Akses melalui browser modern dari tablet kasir, laptop backoffice, maupun ponsel
                  saat melakukan stok opname di gudang.
                </p>
              </div>

              <div className="divide-y divide-brand-line rounded-2xl border border-brand-line bg-brand-surface">
                {platforms.map(({ name, detail, icon: Icon }) => (
                  <div
                    key={name}
                    className="flex items-center justify-between gap-4 px-5 py-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-surface-alt text-brand-ink-dark">
                        <Icon size={18} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-brand-ink-dark">{name}</p>
                        <p className="text-xs text-brand-ink-muted">{detail}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-14 grid gap-6 border-t border-brand-line pt-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
              <div>
                <p className="text-xs font-semibold text-brand-primary-dark">Sebelum mulai</p>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-brand-ink-dark">Beberapa hal yang perlu diketahui.</h2>
              </div>
              <div className="divide-y divide-brand-line">
                {[
                  { question: "Apakah harus memasang aplikasi?", answer: "Tidak perlu memasang aplikasi terpisah. StackPlus POS diakses melalui browser modern. Pastikan perangkat terhubung ke internet untuk memuat dan menyimpan data outlet." },
                  { question: "Apa yang disiapkan untuk outlet baru?", answer: "Daftarkan akun bisnis, lalu siapkan menu dan resep, stok awal bahan baku, serta akun tim. Template menu dan resep tersedia untuk membantu pengaturan awal." },
                  { question: "Apakah preview ini memakai data pelanggan?", answer: "Tidak. Preview menampilkan outlet demo yang baru dibuat, dengan penjualan dan transaksi nol. Tidak ada data pelanggan asli dalam tangkapan layar." },
                ].map(({ question, answer }) => (
                  <details key={question} className="group py-4 first:pt-0">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-5 rounded-lg text-sm font-semibold text-brand-ink-dark [&::-webkit-details-marker]:hidden"><span>{question}</span><span aria-hidden="true" className="shrink-0 text-lg font-normal text-brand-primary-dark group-open:hidden">+</span><span aria-hidden="true" className="hidden shrink-0 text-lg font-normal text-brand-primary-dark group-open:inline">−</span></summary>
                    <p className="pb-1 pt-2 text-sm leading-relaxed text-brand-ink-muted">{answer}</p>
                  </details>
                ))}
              </div>
            </div>

            <div className="mt-12 flex flex-col justify-between gap-6 rounded-2xl bg-brand-inverse p-6 text-brand-ink-on-inverse sm:p-10 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <BrandLogo variant="inverse" className="mb-4 max-w-full [&_img]:h-auto [&_img]:max-w-[154px]" />
                <h2 className="text-2xl font-semibold tracking-tight text-brand-ink-on-inverse sm:text-3xl">
                  Siap menjalankan operasional outlet hari ini?
                </h2>
                <p className="mt-2 text-sm leading-[1.6] text-brand-ink-muted-on-inverse">
                  Masuk ke akun outlet yang sudah terdaftar atau buat akun bisnis baru dengan
                  template menu dan resep siap pakai.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
                <Link
                  href="/auth/login"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-6 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-primary-dark"
                >
                  <span>Masuk ke outlet</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link
                  href="/auth/register"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/20 bg-transparent px-5 text-sm font-semibold text-brand-ink-on-inverse transition-colors duration-150 hover:bg-white/10"
                >
                  Daftarkan outlet baru
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-brand-line bg-brand-surface py-8">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-12">
          <div className="flex flex-col gap-2">
            <Link href="/" className="inline-flex w-fit items-center">
              <BrandLogo variant="light" className="max-w-full [&_img]:h-auto [&_img]:max-w-[154px]" />
            </Link>
            <p className="text-xs text-brand-ink-muted">
              Sistem kasir dan kontrol inventori bisnis F&amp;B dari StackPlus Studio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-brand-ink [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
            <a href="#alur-kerja" className="hover:text-brand-primary">
              Alur kerja
            </a>
            <a href="#fitur" className="hover:text-brand-primary">
              Fitur
            </a>
            <a href="#pembayaran" className="hover:text-brand-primary">Pembayaran</a>
            <a href="#untuk-siapa" className="hover:text-brand-primary">Untuk siapa</a>
            <a href="#perangkat" className="hover:text-brand-primary">
              Perangkat
            </a>
            <Link href="/auth/login" className="hover:text-brand-primary">
              Masuk
            </Link>
            <Link href="/auth/register" className="hover:text-brand-primary">
              Daftar Outlet
            </Link>
          </div>

          <p className="text-xs text-brand-ink-muted">
            © {new Date().getFullYear()} StackPlus Studio
          </p>
        </div>
      </footer>
    </div>
  );
}
