"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  UtensilsCrossed,
  Store,
  QrCode,
  Coffee,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/axios";
import { ErrorState } from "@/components/ui/state-views";

interface MenuItem {
  id: string;
  nama: string;
  deskripsi?: string;
  harga_jual: number;
  foto?: string;
  kategori?: string;
  category?: {
    id: string;
    nama_kategori: string;
  };
  isAvailable: boolean;
}

interface TenantData {
  id: string;
  nama_bisnis: string;
  slug: string;
  pajak_persen: number;
}

export default function PublicMenuCatalogPage() {
  const params = useParams();
  const tenantSlug = params?.tenantSlug as string;

  const [tenant, setTenant] = useState<TenantData | null>(null);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const loadCatalog = useCallback(() => {
    if (!tenantSlug) return;
    setIsLoading(true);
    setErrorMsg("");
    api
      .get(`/o/${tenantSlug}`)
      .then((res) => {
        if (res.data) {
          setTenant({ ...res.data.tenant, nama_bisnis: res.data.tenant.nama_bisnis ?? res.data.tenant.nama, pajak_persen: res.data.tenant.pajak_persen ?? res.data.tenant.pajakPersen });
          const rawMenus = (res.data.menus || []).map((m: MenuItem) => ({
            ...m,
            category: m.category ?? (m.kategori ? { id: m.kategori, nama_kategori: m.kategori } : undefined),
            isAvailable: m.isAvailable !== false,
          }));
          setMenus(rawMenus);

          // Ekstrak daftar kategori unik
          const catSet = new Set<string>();
          rawMenus.forEach((m: MenuItem) => {
            if (m.category?.nama_kategori) catSet.add(m.category.nama_kategori);
          });
          setCategories(Array.from(catSet));
        }
      })
      .catch(() => {
        setErrorMsg("Katalog gagal dimuat. Coba lagi atau minta bantuan staf outlet untuk memeriksa tautan menu.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [tenantSlug]);

  useEffect(() => { loadCatalog(); }, [loadCatalog]);

  const formatRp = (num: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(num);

  const filteredMenus =
    activeCategory === "ALL"
      ? menus
      : menus.filter((m) => m.category?.nama_kategori === activeCategory);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-brand-background font-sans p-4">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-brand-primary-soft text-brand-primary animate-pulse">
          <UtensilsCrossed size={28} />
        </div>
        <p className="mt-4 text-sm font-medium text-brand-ink-dark">Memuat katalog menu publik…</p>
      </div>
    );
  }

  if (errorMsg || !tenant) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-brand-background font-sans p-6 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger mb-4">
          <Store size={28} />
        </div>
        <h1 className="text-xl font-bold text-brand-ink-dark">Outlet Tidak Ditemukan</h1>
        <ErrorState className="mt-4 max-w-md text-left" message={errorMsg || "Menu belum tersedia untuk outlet ini."} onRetry={loadCatalog} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-background font-sans text-brand-ink pb-16">
      {/* Header Outlet Hero */}
      <header className="sticky top-0 z-30 border-b border-brand-line bg-brand-surface/95 backdrop-blur-md px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-brand-primary text-white shadow-xs">
              <Store size={18} />
            </span>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-brand-ink-dark sm:text-base">
                {tenant.nama_bisnis}
              </h1>
              <span className="inline-flex items-center gap-1 text-[11px] text-brand-ink-muted">
                <span>Katalog Menu Digital Publik</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-semibold text-success">
              <CheckCircle2 size={12} />
              <span>Buka Sekarang</span>
            </span>
          </div>
        </div>
      </header>

      {/* Banner Informasi Pemesanan Meja */}
      <div className="mx-auto max-w-4xl px-4 pt-5 sm:px-6">
        <div className="flex items-start gap-3 rounded-xl border border-brand-line bg-brand-surface p-4 shadow-xs">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-primary">
            <QrCode size={20} />
          </div>
          <div>
            <h2 className="text-xs font-bold text-brand-ink-dark sm:text-sm">
              Ingin memesan langsung dari meja?
            </h2>
            <p className="mt-0.5 text-xs text-brand-ink-muted leading-relaxed">
              Pindai kode QR di meja untuk memilih menu dan mengirim pesanan ke kasir.
            </p>
          </div>
        </div>
      </div>

      {/* Filter Kategori */}
      <div className="mx-auto max-w-4xl px-4 pt-5 sm:px-6">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveCategory("ALL")}
            aria-pressed={activeCategory === "ALL"}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeCategory === "ALL"
                ? "bg-brand-primary text-white shadow-xs"
                : "border border-brand-line bg-brand-surface text-brand-ink-dark hover:bg-brand-surface-alt"
            }`}
          >
            Semua Menu ({menus.length})
          </button>
          {categories.map((cat) => {
            const count = menus.filter((m) => m.category?.nama_kategori === cat).length;
            const isSelected = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                aria-pressed={isSelected}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  isSelected
                    ? "bg-brand-primary text-white shadow-xs"
                    : "border border-brand-line bg-brand-surface text-brand-ink-dark hover:bg-brand-surface-alt"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid Katalog Menu */}
      <main className="mx-auto max-w-4xl px-4 pt-4 sm:px-6">
        {filteredMenus.length === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-brand-line bg-brand-surface p-6 text-center">
            <Coffee size={32} className="text-brand-ink-muted mb-2" />
            <p className="text-sm font-semibold text-brand-ink-dark">Belum ada menu pada kategori ini</p>
            <p className="mt-1 text-xs text-brand-ink-muted">Pilih kategori lain untuk melihat daftar hidangan.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMenus.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-brand-line bg-brand-surface p-4 shadow-xs transition-colors hover:border-brand-primary"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-brand-ink-dark leading-snug">
                      {item.nama}
                    </h3>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        item.isAvailable
                          ? "bg-success-soft text-success"
                          : "bg-danger-soft text-danger"
                      }`}
                    >
                      {item.isAvailable ? (
                        <>
                          <CheckCircle2 size={10} />
                          <span>Tersedia</span>
                        </>
                      ) : (
                        <>
                          <XCircle size={10} />
                          <span>Habis</span>
                        </>
                      )}
                    </span>
                  </div>

                  {item.deskripsi && (
                    <p className="mt-1 text-xs text-brand-ink-muted line-clamp-2">
                      {item.deskripsi}
                    </p>
                  )}

                  {item.category?.nama_kategori && (
                    <span className="mt-2 inline-block rounded bg-brand-surface-alt px-2 py-0.5 text-[10px] font-medium text-brand-ink-muted">
                      {item.category.nama_kategori}
                    </span>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-brand-line flex items-center justify-between">
                  <span className="text-sm font-bold text-brand-primary tabular-nums">
                    {formatRp(item.harga_jual)}
                  </span>
                  <span className="text-[11px] text-brand-ink-muted">
                    {tenant.pajak_persen ? `+Pajak ${tenant.pajak_persen}%` : "Harga Bersih"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Footer Branding */}
      <footer className="mx-auto mt-12 max-w-4xl px-4 text-center text-xs text-brand-ink-muted sm:px-6">
        <p>
          Didukung oleh <span className="font-semibold text-brand-ink-dark">NusaKasir</span> · Solusi POS &amp; Inventory UMKM F&amp;B Nusantara
        </p>
      </footer>
    </div>
  );
}
