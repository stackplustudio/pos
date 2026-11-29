"use client";

import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import Link from "next/link";
import { Menu, ShoppingCart, ChefHat, ShieldCheck, LayoutGrid } from "lucide-react";
import { usePathname } from "next/navigation";

const moduleNames: Record<string, string> = {
  orders: "Transaksi", reports: "Laporan keuangan", expenses: "Pengeluaran", channels: "Channel penjualan",
  menus: "Menu & resep", categories: "Kategori", templates: "Template bisnis", kds: "Antrean dapur",
  tables: "Meja & QR", "pre-orders": "Pre-order", inventory: "Inventori", "purchase-list": "Daftar belanja",
  "purchase-orders": "Purchase order", suppliers: "Supplier", margins: "Margin menu", ledgers: "Kasbon & hutang",
  loyalty: "Loyalty & promo", discounts: "Diskon", audit: "Audit kasir", users: "Pegawai", settings: "Pengaturan",
  superadmin: "Administrasi platform",
};

interface StoredUser {
  name: string;
  email: string;
  role: string;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const moduleName = moduleNames[pathname.split("/")[2]] || "Ringkasan outlet";

  const [user, setUser] = useState<StoredUser | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        setUser(JSON.parse(userStr));
      } catch {
        // Abaikan error parse sesi lokal
      }
    }
  }, []);

  const isKitchenRole = user?.role === "DAPUR" || user?.role === "STAFF_DAPUR";

  return (
    <div className="flex h-dvh bg-brand-background text-brand-ink overflow-hidden font-sans">
      <a href="#workspace-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-brand-surface focus:p-4 focus:text-brand-primary">Lewati navigasi</a>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div id="workspace-shell" className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-brand-line bg-brand-surface px-4 md:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-brand-line-strong bg-brand-surface px-3 text-sm font-medium text-brand-ink-dark hover:bg-brand-surface-alt lg:hidden"
              aria-label="Buka menu navigasi"
              aria-expanded={sidebarOpen}
              aria-controls="app-navigation"
            >
              <Menu size={18} aria-hidden="true" />
              <span>Menu</span>
            </button>
            <div className="hidden sm:flex flex-col min-w-0">
              <span className="truncate text-xs font-semibold text-brand-ink-dark">
                {moduleName}
              </span>
              <span className="truncate text-[11px] text-brand-ink-muted">
                {user?.role === "SUPER_ADMIN"
                  ? "Manajemen Tenant & Template Global"
                  : isKitchenRole
                  ? "Antrean Pesanan & Stok Bahan"
                  : "Operasional outlet"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {user?.role === "SUPER_ADMIN" ? (
              <div className="inline-flex h-9 items-center gap-1.5 rounded-full border border-brand-line bg-brand-surface-alt px-3 text-xs font-semibold text-brand-ink-dark">
                <ShieldCheck size={14} className="text-brand-primary" aria-hidden="true" />
                <span>Super Admin</span>
              </div>
            ) : isKitchenRole ? (
              <Link
                href="/dashboard/kds"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-warning px-4 text-xs font-semibold text-white transition-colors duration-150 hover:opacity-90"
              >
                <ChefHat size={16} aria-hidden="true" />
                <span>Kitchen Display</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/dashboard/tables"
                  className="hidden md:inline-flex h-10 items-center gap-1.5 rounded-lg border border-brand-line bg-brand-surface px-3 text-xs font-medium text-brand-ink-dark hover:bg-brand-surface-alt transition-colors"
                >
                  <LayoutGrid size={14} className="text-brand-ink-muted" aria-hidden="true" />
                  <span>Meja &amp; QR</span>
                </Link>
                <Link
                  href="/pos"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-primary px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-brand-primary-dark active:scale-[0.98]"
                >
                  <ShoppingCart size={16} aria-hidden="true" />
                  <span>Buka Kasir (POS)</span>
                </Link>
              </>
            )}
          </div>
        </header>

        <main id="workspace-main" tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-5 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
