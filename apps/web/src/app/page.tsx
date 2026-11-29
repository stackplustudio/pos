import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Check,
  Clock3,
  Laptop,
  Monitor,
  Smartphone,
  Store,
  Truck,
} from "lucide-react";

const platforms = [
  { name: "Windows", detail: "Browser Desktop", icon: Monitor },
  { name: "macOS", detail: "Browser Desktop", icon: Laptop },
  { name: "Android", detail: "Tablet & HP Kasir", icon: Smartphone },
  { name: "iOS", detail: "Browser Mobile", icon: Smartphone },
];

const capabilities = [
  {
    icon: Store,
    title: "Layar kasir fokus kecepatan",
    description:
      "Tombol sentuh minimal 44px, pilih channel order (langsung, GoFood, GrabFood, ShopeeFood), dan cetak struk atau kirim via WhatsApp.",
  },
  {
    icon: Boxes,
    title: "Resep BOM & stok bahan otomatis",
    description:
      "Setiap transaksi langsung memotong stok bahan baku sesuai takaran resep, lengkap dengan estimasi sisa stok dan daftar belanja supplier.",
  },
  {
    icon: BarChart3,
    title: "Kontrol laba bersih & anti-curang",
    description:
      "Catat pengeluaran operasional, pantau alert margin saat harga bahan naik, dan lacak void atau diskon kasir dengan PIN approval manager.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-brand-background text-brand-ink font-sans">
      <header className="sticky top-0 z-nav border-b border-brand-line bg-brand-surface">
        <nav
          aria-label="Navigasi utama"
          className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8"
        >
          <Link
            href="/"
            className="flex items-center gap-2.5 text-brand-ink-dark transition-colors hover:text-brand-primary"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-brand-primary text-white">
              <Store size={20} strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight text-brand-ink-dark">
              NusaKasir<span className="text-brand-primary">.</span>
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <a
              href="#fitur"
              className="hidden text-sm font-medium text-brand-ink-muted transition-colors hover:text-brand-primary sm:inline-flex"
            >
              Fitur
            </a>
            <a
              href="#perangkat"
              className="hidden text-sm font-medium text-brand-ink-muted transition-colors hover:text-brand-primary sm:inline-flex"
            >
              Perangkat
            </a>
            <Link
              href="/auth/login"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-primary-dark"
            >
              <span>Masuk</span>
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:px-8">
          <div className="max-w-xl">
            <h1 className="mb-4 text-3xl font-bold tracking-tight text-brand-ink-dark sm:text-5xl leading-[1.12]">
              Bisnis kuliner jalan,{" "}
              <span className="text-brand-primary">stok dan kasir tercatat.</span>
            </h1>
            <p className="mb-6 text-base leading-relaxed text-brand-ink-muted">
              Sistem POS dan inventori untuk UMKM F&amp;B Indonesia. Catat pesanan lebih cepat,
              pantau bahan baku otomatis dari resep, dan lihat laba bersih harian tanpa proses rumit.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/auth/login"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-6 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-primary-dark active:scale-[0.98]"
              >
                <span>Masuk ke aplikasi</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-brand-line-strong bg-brand-surface px-5 text-sm font-semibold text-brand-ink-dark transition-colors duration-150 hover:bg-brand-surface-alt"
              >
                Daftarkan outlet baru
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-brand-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <Check size={15} className="text-brand-primary" aria-hidden="true" />
                Layar kasir ramah sentuhan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check size={15} className="text-brand-primary" aria-hidden="true" />
                Pemotongan stok resep otomatis
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check size={15} className="text-brand-primary" aria-hidden="true" />
                Self-order QR &amp; struk WhatsApp
              </span>
            </div>
          </div>

          {/* Ilustrasi Alur Operasional */}
          <aside
            aria-label="Contoh ringkasan layar operasional NusaKasir"
            className="mx-auto w-full max-w-[480px] rounded-2xl border border-brand-line bg-brand-surface p-5 shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-brand-line pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-primary">
                  <Store size={18} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-brand-ink-dark">Contoh Ringkasan Outlet</p>
                  <p className="text-xs text-brand-ink-muted">Tampilan simulasi dashboard harian</p>
                </div>
              </div>
              <span className="rounded-full bg-brand-surface-alt px-2.5 py-0.5 text-[11px] font-medium text-brand-ink-muted">
                Simulasi
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-brand-line bg-brand-background p-3.5">
                <div>
                  <p className="text-xs text-brand-ink-muted">Alur Kasir &amp; Shift</p>
                  <p className="mt-0.5 text-sm font-semibold text-brand-ink-dark">
                    Transaksi Tunai, QRIS, Kasbon &amp; Channel Online
                  </p>
                </div>
                <Clock3 size={18} className="shrink-0 text-brand-primary" aria-hidden="true" />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-brand-line bg-brand-background p-3.5">
                <div>
                  <p className="text-xs text-brand-ink-muted">Kontrol Bahan Baku</p>
                  <p className="mt-0.5 text-sm font-semibold text-brand-ink-dark">
                    Estimasi sisa hari &amp; daftar belanja ke supplier
                  </p>
                </div>
                <Truck size={18} className="shrink-0 text-warning" aria-hidden="true" />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-brand-line bg-brand-surface-alt p-3.5">
                <div>
                  <p className="text-xs text-brand-ink-muted">Laporan Pemilik</p>
                  <p className="mt-0.5 text-sm font-semibold text-brand-ink-dark">
                    Laba bersih harian &amp; ringkasan otomatis WhatsApp
                  </p>
                </div>
                <BarChart3 size={18} className="shrink-0 text-success" aria-hidden="true" />
              </div>
            </div>
          </aside>
        </section>

        {/* Capabilities Section */}
        <section id="fitur" className="border-y border-brand-line bg-brand-surface py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-brand-ink-dark sm:text-3xl">
                Dirancang untuk pekerjaan harian di outlet kuliner
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-brand-ink-muted">
                Kasir fokus melayani pelanggan di depan meja, dapur menerima pesanan rapi, dan pemilik
                memantau stok serta keuntungan tanpa rekap manual.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {capabilities.map(({ icon: Icon, title, description }) => (
                <article
                  key={title}
                  className="flex flex-col rounded-xl border border-brand-line bg-brand-background p-6"
                >
                  <span className="mb-4 flex size-10 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-primary">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <h3 className="mb-2 text-base font-semibold text-brand-ink-dark">{title}</h3>
                  <p className="text-sm leading-relaxed text-brand-ink-muted">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Platform Section */}
        <section id="perangkat" className="py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-brand-ink-dark sm:text-3xl">
                  Berjalan di perangkat yang sudah ada di outlet
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-brand-ink-muted">
                Akses dari tablet kasir, laptop backoffice, maupun HP untuk stok opname.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {platforms.map(({ name, detail, icon: Icon }) => (
                <div
                  key={name}
                  className="flex items-center gap-3 rounded-xl border border-brand-line bg-brand-surface p-4"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-surface-alt text-brand-primary">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-brand-ink-dark">{name}</p>
                    <p className="text-xs text-brand-ink-muted">{detail}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-brand-line bg-brand-surface-alt p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="max-w-xl">
                <h3 className="text-xl font-bold tracking-tight text-brand-ink-dark">
                  Siap menjalankan operasional outlet hari ini?
                </h3>
                <p className="mt-1 text-sm text-brand-ink-muted">
                  Masuk ke akun outlet Anda atau buat akun bisnis baru dengan template menu siap pakai.
                </p>
              </div>
              <Link
                href="/auth/login"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-primary px-6 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-primary-dark"
              >
                <span>Masuk sekarang</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-brand-line bg-brand-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 text-xs text-brand-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <Link href="/" className="font-bold text-brand-ink-dark">
            NusaKasir<span className="text-brand-primary">.</span>
          </Link>
          <p>Sistem POS dan inventori UMKM F&amp;B Indonesia.</p>
          <p>© {new Date().getFullYear()} StackPlus Studio</p>
        </div>
      </footer>
    </div>
  );
}
