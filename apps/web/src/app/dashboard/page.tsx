"use client";

import { useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  ReceiptText,
  ArrowRight,
  RefreshCw,
  Clock,
  Coffee,
  Package,
  ShoppingCart,
  AlertTriangle,
  LayoutTemplate,
  TrendingDown,
  CalendarDays,
  BookOpen,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/axios";
import { useRouter } from "next/navigation";
import { formatRupiah, formatDateId } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/state-views";

interface Metrics {
  omzet: number;
  transaksi: number;
  rataRata: number;
}

interface StoredUser {
  name: string;
  email: string;
  role: string;
}

interface RecentOrder {
  id: string;
  tipe: string;
  channel?: string;
  status: string;
  total: number;
  metode_bayar: string;
  createdAt: string;
  table?: { nomor_meja: string } | null;
}

interface LowStockItem {
  id: string;
  nama: string;
  satuan: string;
  stok_saat_ini: number;
  stok_minimum: number;
}

interface MarginAlert {
  menuItemId: string;
  nama: string;
  currentMarginBps: number;
  targetMarginBps: number;
}

interface ActiveShift {
  id: string;
  modal_awal: number;
  waktu_buka: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [userData, setUserData] = useState<StoredUser | null>(null);
  const [metrics, setMetrics] = useState<Metrics>({
    omzet: 0,
    transaksi: 0,
    rataRata: 0,
  });
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [lowStockItems, setLowStockItems] = useState<LowStockItem[]>([]);
  const [marginAlerts, setMarginAlerts] = useState<MarginAlert[]>([]);
  const [activeShift, setActiveShift] = useState<ActiveShift | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [metricsAvailable, setMetricsAvailable] = useState(false);

  const fetchOwnerOverview = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const [summaryRes, ordersRes, ingredientsRes, marginsRes] =
        await Promise.allSettled([
          api.get("/analytics/summary"),
          api.get("/orders"),
          api.get("/ingredients"),
          api.get("/margins/alerts"),
        ]);

      if (summaryRes.status === "fulfilled") {
        setMetrics(summaryRes.value.data);
        setMetricsAvailable(true);
      } else {
        setMetricsAvailable(false);
        setLoadError("Sebagian ringkasan penjualan gagal dimuat.");
      }
      if ([ordersRes, ingredientsRes, marginsRes].some((result) => result.status === "rejected")) {
        setLoadError("Sebagian informasi operasional gagal dimuat. Coba perbarui ringkasan.");
      }

      if (ordersRes.status === "fulfilled" && Array.isArray(ordersRes.value.data)) {
        setRecentOrders(ordersRes.value.data.slice(0, 5));
      }

      if (
        ingredientsRes.status === "fulfilled" &&
        Array.isArray(ingredientsRes.value.data)
      ) {
        const low = ingredientsRes.value.data.filter(
          (item: LowStockItem) =>
            Number(item.stok_saat_ini) <= Number(item.stok_minimum)
        );
        setLowStockItems(low.slice(0, 5));
      }

      if (marginsRes.status === "fulfilled" && Array.isArray(marginsRes.value.data?.alerts)) {
        setMarginAlerts(marginsRes.value.data.alerts.slice(0, 4));
      }
    } catch {
      setLoadError("Gagal memuat ringkasan operasional outlet.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchCashierShift = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get("/shifts/active");
      setActiveShift(res.data || null);
    } catch {
      setActiveShift(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr) {
      setIsLoading(false);
      return;
    }

    try {
      const user: StoredUser = JSON.parse(userStr);
      if (user.role === "SUPER_ADMIN") {
        router.push("/dashboard/superadmin");
        return;
      }
      if (user.role === "DAPUR" || user.role === "STAFF_DAPUR") {
        router.push("/dashboard/kds");
        return;
      }

      setUserData(user);

      if (user.role === "KASIR") {
        fetchCashierShift();
      } else {
        fetchOwnerOverview();
      }
    } catch {
      setIsLoading(false);
    }
  }, [router, fetchOwnerOverview, fetchCashierShift]);

  const todayFormatted = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  // Portal Kasir: fokus buka shift & masuk layar transaksi
  if (userData?.role === "KASIR") {
    return (
      <div className="mx-auto max-w-4xl space-y-6 font-sans">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark sm:text-3xl">
              Halo, {userData.name}
            </h1>
            <p className="mt-1 text-sm text-brand-ink-muted">{todayFormatted}</p>
          </div>
          <Badge variant={!isLoading && activeShift ? "success" : "warning"}>
            {isLoading ? "Memeriksa shift..." : activeShift ? "Shift kasir aktif" : "Shift belum dibuka"}
          </Badge>
        </div>

        <section className="rounded-2xl border border-brand-line bg-brand-surface p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-brand-ink-dark">
                Siap melayani transaksi
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-brand-ink-muted">
                {activeShift
                  ? `Shift dibuka sejak ${formatDateId(activeShift.waktu_buka, { withTime: true })} dengan modal awal ${formatRupiah(activeShift.modal_awal)}.`
                  : "Buka shift kasir dan input modal kas laci awal langsung dari layar POS."}
              </p>
            </div>
            <Link
              href="/pos"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2.5 rounded-lg bg-brand-primary px-6 text-base font-semibold text-white transition-colors hover:bg-brand-primary-dark active:scale-[0.98]"
            >
              <ShoppingCart size={20} aria-hidden="true" />
              <span>Buka Layar Kasir</span>
            </Link>
          </div>
        </section>

        <section aria-label="Pintasan operasional kasir" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href="/dashboard/pre-orders"
            className="flex items-center justify-between rounded-xl border border-brand-line bg-brand-surface p-4 transition-colors hover:border-brand-primary hover:bg-brand-surface-alt"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-primary">
                <CalendarDays size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-brand-ink-dark">Pre-Order &amp; DP</p>
                <p className="text-xs text-brand-ink-muted">Pelunasan pesanan</p>
              </div>
            </div>
            <ArrowRight size={16} className="text-brand-ink-muted" aria-hidden="true" />
          </Link>

          <Link
            href="/dashboard/ledgers"
            className="flex items-center justify-between rounded-xl border border-brand-line bg-brand-surface p-4 transition-colors hover:border-brand-primary hover:bg-brand-surface-alt"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-lg bg-warning-soft text-warning">
                <BookOpen size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-brand-ink-dark">Kasbon Pelanggan</p>
                <p className="text-xs text-brand-ink-muted">Catat cicilan masuk</p>
              </div>
            </div>
            <ArrowRight size={16} className="text-brand-ink-muted" aria-hidden="true" />
          </Link>

          <Link
            href="/dashboard/menus"
            className="flex items-center justify-between rounded-xl border border-brand-line bg-brand-surface p-4 transition-colors hover:border-brand-primary hover:bg-brand-surface-alt"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-lg bg-success-soft text-success">
                <Coffee size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-brand-ink-dark">Katalog Menu</p>
                <p className="text-xs text-brand-ink-muted">Cek status tersedia</p>
              </div>
            </div>
            <ArrowRight size={16} className="text-brand-ink-muted" aria-hidden="true" />
          </Link>
        </section>
      </div>
    );
  }

  // Overview Bisnis untuk Owner & Manager
  return (
    <div className="workspace space-y-6 font-sans">
      <div className="workspace-header">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark sm:text-3xl">
            Ringkasan Operasional
          </h1>
          <p className="mt-1 text-sm text-brand-ink-muted">{todayFormatted}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchOwnerOverview}
            disabled={isLoading}
          >
            <RefreshCw
              size={14}
              className={isLoading ? "motion-safe:animate-spin text-brand-primary" : ""}
              aria-hidden="true"
            />
            <span>Perbarui</span>
          </Button>
          <Link
            href="/pos"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-primary px-4 text-compact font-semibold text-white transition-colors hover:bg-brand-primary-dark"
          >
            <ShoppingCart size={15} aria-hidden="true" />
            <span>Buka Kasir</span>
          </Link>
        </div>
      </div>

      {loadError && (
        <ErrorState message={loadError} onRetry={fetchOwnerOverview} />
      )}

      {/* Hierarki KPI: Omzet sebagai fokus utama, Transaksi & Rata-rata sebagai konteks */}
      <section
        aria-label="Performa penjualan hari ini"
        aria-busy={isLoading}
        className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr_1fr]"
      >
        <div className="rounded-xl border border-brand-line bg-brand-surface p-5">
          <p className="text-xs font-medium text-brand-ink-muted">
            Omzet penjualan hari ini
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-brand-ink-dark tabular-nums">
            {isLoading ? (
              <span className="inline-block h-9 w-44 animate-pulse rounded bg-brand-surface-alt" />
            ) : (
              !metricsAvailable ? "Belum tersedia" : formatRupiah(metrics.omzet)
            )}
          </p>
          <p className="mt-2 text-xs text-brand-ink-muted">
            Akumulasi transaksi selesai hari ini
          </p>
        </div>

        <div className="rounded-xl border border-brand-line bg-brand-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-brand-ink-muted">Jumlah transaksi</p>
            <ReceiptText size={16} className="text-brand-ink-muted" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-brand-ink-dark tabular-nums">
            {isLoading ? (
              <span className="inline-block h-8 w-24 animate-pulse rounded bg-brand-surface-alt" />
            ) : (
              !metricsAvailable ? "Belum tersedia" : `${metrics.transaksi} transaksi`
            )}
          </p>
          <Link
            href="/dashboard/orders"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-primary hover:underline"
          >
            <span>Lihat riwayat transaksi</span>
            <ArrowRight size={12} aria-hidden="true" />
          </Link>
        </div>

        <div className="rounded-xl border border-brand-line bg-brand-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-brand-ink-muted">Rata-rata per transaksi</p>
            <TrendingUp size={16} className="text-brand-ink-muted" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-brand-ink-dark tabular-nums">
            {isLoading ? (
              <span className="inline-block h-8 w-28 animate-pulse rounded bg-brand-surface-alt" />
            ) : (
              !metricsAvailable ? "Belum tersedia" : formatRupiah(metrics.rataRata)
            )}
          </p>
          <Link
            href="/dashboard/reports"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-primary hover:underline"
          >
            <span>Laporan laba rugi</span>
            <ArrowRight size={12} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Kolom Utama: Transaksi Terbaru (kiri) + Peringatan Operasional & Pintasan (kanan) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Transaksi Terbaru */}
        <section className="rounded-xl border border-brand-line bg-brand-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-line px-5 py-4">
            <h2 className="text-base font-semibold text-brand-ink-dark">
              Aktivitas Transaksi Terbaru
            </h2>
            <Link
              href="/dashboard/orders"
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              Semua transaksi
            </Link>
          </div>

          {isLoading ? (
            <div className="divide-y divide-brand-line p-5">
              {[1, 2, 3].map((n) => (
                <div key={n} className="flex items-center justify-between py-3">
                  <div className="h-4 w-40 animate-pulse rounded bg-brand-surface-alt" />
                  <div className="h-4 w-24 animate-pulse rounded bg-brand-surface-alt" />
                </div>
              ))}
            </div>
          ) : loadError && recentOrders.length === 0 ? (
            <p className="p-5 text-sm text-brand-ink-muted">Riwayat transaksi belum tersedia. Perbarui ringkasan untuk mencoba lagi.</p>
          ) : recentOrders.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<ReceiptText size={24} aria-hidden="true" />}
                title="Belum ada transaksi"
                description="Transaksi yang dibuat dari layar kasir atau self-order akan tampil di sini."
                action={
                  <Link
                    href="/pos"
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-primary px-4 text-compact font-semibold text-white hover:bg-brand-primary-dark"
                  >
                    Buka layar kasir
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-brand-line">
              {recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-brand-ink-dark">
                        #{order.id.slice(-6).toUpperCase()}
                      </span>
                      <Badge
                        size="sm"
                        variant={
                          order.status === "CANCELLED"
                            ? "danger"
                            : order.status === "COMPLETED"
                            ? "success"
                            : "warning"
                        }
                      >
                        {({ NEW: "Baru", PROCESSING: "Dimasak", READY: "Siap disajikan", COMPLETED: "Selesai", CANCELLED: "Dibatalkan" } as Record<string, string>)[order.status] || order.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-brand-ink-muted">
                      {order.channel && order.channel !== "DIRECT"
                        ? order.channel
                        : order.tipe}{" "}
                      {order.table?.nomor_meja ? `· Meja ${order.table.nomor_meja}` : ""} ·{" "}
                      {formatDateId(order.createdAt, { withTime: true })}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-brand-ink-dark tabular-nums">
                      {formatRupiah(order.total)}
                    </p>
                    <p className="text-[11px] text-brand-ink-muted">{order.metode_bayar}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Peringatan Operasional + Pintasan */}
        <div className="space-y-6">
          {/* Peringatan Stok & Margin */}
          <section className="rounded-xl border border-brand-line bg-brand-surface">
            <div className="flex items-center justify-between border-b border-brand-line px-5 py-4">
              <h2 className="text-base font-semibold text-brand-ink-dark">
                Perlu Perhatian
              </h2>
              <Badge variant={isLoading || loadError || lowStockItems.length + marginAlerts.length > 0 ? "warning" : "success"} size="sm">
                {isLoading ? "Memeriksa..." : loadError ? "Belum terverifikasi" : `${lowStockItems.length + marginAlerts.length} item`}
              </Badge>
            </div>

            <div className="divide-y divide-brand-line">
              {isLoading ? <p role="status" className="p-5 text-sm text-brand-ink-muted">Memeriksa stok dan margin...</p> : loadError ? <p className="p-5 text-sm text-brand-ink-muted">Informasi stok dan margin belum dapat dipastikan. Coba perbarui ringkasan.</p> : lowStockItems.length === 0 && marginAlerts.length === 0 ? (
                <div className="px-5 py-6 text-center text-xs text-brand-ink-muted">
                  {loadError ? "Kondisi stok dan margin belum dapat diperiksa. Perbarui ringkasan untuk mencoba lagi." : "Tidak ada peringatan stok atau margin dari data yang tersedia."}
                </div>
              ) : (
                <>
                  {lowStockItems.map((item) => (
                    <Link
                      key={item.id}
                      href="/dashboard/purchase-list"
                      className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-brand-surface-alt"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AlertTriangle
                          size={16}
                          className="shrink-0 text-warning"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-brand-ink-dark">
                            Stok menipis: {item.nama}
                          </p>
                          <p className="text-[11px] text-brand-ink-muted tabular-nums">
                            Sisa {item.stok_saat_ini} {item.satuan} (min. {item.stok_minimum})
                          </p>
                        </div>
                      </div>
                      <ArrowRight size={14} className="shrink-0 text-brand-ink-muted" aria-hidden="true" />
                    </Link>
                  ))}

                  {marginAlerts.map((alert) => (
                    <Link
                      key={alert.menuItemId}
                      href="/dashboard/margins"
                      className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-brand-surface-alt"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TrendingDown
                          size={16}
                          className="shrink-0 text-danger"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-brand-ink-dark">
                            Margin turun: {alert.nama}
                          </p>
                          <p className="text-[11px] text-brand-ink-muted tabular-nums">
                            Aktual {(alert.currentMarginBps / 100).toFixed(1)}% (target{" "}
                            {(alert.targetMarginBps / 100).toFixed(1)}%)
                          </p>
                        </div>
                      </div>
                      <ArrowRight size={14} className="shrink-0 text-brand-ink-muted" aria-hidden="true" />
                    </Link>
                  ))}
                </>
              )}
            </div>
          </section>

          {/* Pintasan Pekerjaan Umum */}
          <section className="rounded-xl border border-brand-line bg-brand-surface p-5">
            <h2 className="mb-3 text-sm font-semibold text-brand-ink-dark">
              Pintasan Operasional
            </h2>
            <div className="space-y-2">
              <Link
                href="/dashboard/templates"
                className="flex items-center justify-between rounded-lg border border-brand-line px-3.5 py-2.5 text-xs font-medium text-brand-ink-dark transition-colors hover:bg-brand-surface-alt"
              >
                <span className="flex items-center gap-2.5">
                  <LayoutTemplate size={16} className="text-brand-primary" aria-hidden="true" />
                  Terapkan Template Menu &amp; Resep
                </span>
                <ArrowRight size={14} className="text-brand-ink-muted" aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard/inventory"
                className="flex items-center justify-between rounded-lg border border-brand-line px-3.5 py-2.5 text-xs font-medium text-brand-ink-dark transition-colors hover:bg-brand-surface-alt"
              >
                <span className="flex items-center gap-2.5">
                  <Package size={16} className="text-brand-primary" aria-hidden="true" />
                  Periksa stok dan estimasi pemakaian
                </span>
                <ArrowRight size={14} className="text-brand-ink-muted" aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard/expenses"
                className="flex items-center justify-between rounded-lg border border-brand-line px-3.5 py-2.5 text-xs font-medium text-brand-ink-dark transition-colors hover:bg-brand-surface-alt"
              >
                <span className="flex items-center gap-2.5">
                  <Clock size={16} className="text-brand-primary" aria-hidden="true" />
                  Catat Pengeluaran Operasional
                </span>
                <ArrowRight size={14} className="text-brand-ink-muted" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
