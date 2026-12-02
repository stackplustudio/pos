"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  ShoppingCart,
  Plus,
  Minus,
  CheckCircle2,
  AlertCircle,
  QrCode,
  ChevronRight,
  X,
} from "lucide-react";
import { api } from "@/lib/axios";
import { ModalSurface } from "@/components/ui/modal-surface";
import toast from "react-hot-toast";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/state-views";

interface MenuItem {
  id: string;
  nama: string;
  deskripsi?: string;
  harga_jual: number;
  foto?: string;
  kategori?: string;
  isAvailable: boolean;
}

interface SelfOrderData {
  tenant: {
    nama: string;
    slug: string;
    pajakPersen: number;
  };
  table: {
    id: string;
    nomorMeja: string;
    area?: string;
  };
  menus: MenuItem[];
}

export default function SelfOrderPage() {
  const params = useParams();
  const tenantSlug = params?.tenantSlug as string;
  const tableToken = params?.tableToken as string;

  const [data, setData] = useState<SelfOrderData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Cart state: menuItemId -> quantity
  const [cart, setCart] = useState<Record<string, number>>({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASHIER" | "QRIS">("CASHIER");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState<{
    orderId: string;
    subtotal: number;
    pajak: number;
    total: number;
    paymentMethod: string;
    status: string;
    nomorMeja?: string;
    qrisUrl?: string | null;
  } | null>(null);

  // Active category filter
  const [activeCategory, setActiveCategory] = useState<string>("ALL");

  const loadMenu = useCallback(() => {
    if (!tenantSlug || !tableToken) return;
    setIsLoading(true);
    setErrorMsg("");
    api
      .get(`/o/${tenantSlug}/${tableToken}`)
      .then((res) => {
        setData(res.data);
      })
      .catch(() => {
        setErrorMsg("Menu meja gagal dimuat. Coba lagi atau minta bantuan staf outlet untuk memeriksa kode QR.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [tenantSlug, tableToken]);

  useEffect(() => { loadMenu(); }, [loadMenu]);

  const updateCart = (menuItemId: string, delta: number) => {
    const cur = cart[menuItemId] || 0;
    const next = cur + delta;
    if (next <= 0) {
      const copy = { ...cart };
      delete copy[menuItemId];
      setCart(copy);
    } else {
      setCart({ ...cart, [menuItemId]: next });
    }
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  if (isLoading) {
    return (
      <main className="min-h-dvh bg-brand-background flex items-center justify-center p-4">
        <LoadingState label="Memuat menu meja..." />
      </main>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl p-6 text-center shadow-sm border border-slate-200 space-y-3">
          <AlertCircle className="size-12 text-rose-500 mx-auto" />
          <h1 className="text-lg font-semibold text-brand-ink-dark">Menu meja belum dapat dibuka</h1>
          <ErrorState message={errorMsg || "Menu meja belum tersedia. Minta bantuan staf outlet."} onRetry={loadMenu} />
        </div>
      </div>
    );
  }

  // Categories
  const categories = Array.from(
    new Set(data.menus.map((m) => m.kategori).filter(Boolean)),
  );
  const filteredMenus =
    activeCategory === "ALL"
      ? data.menus
      : data.menus.filter((m) => m.kategori === activeCategory);

  // Cart calculation
  const cartItems = Object.entries(cart).map(([menuId, qty]) => {
    const menu = data.menus.find((m) => m.id === menuId)!;
    return { menu, qty, subtotal: menu.harga_jual * qty };
  });

  const cartSubtotal = cartItems.reduce((sum, item) => sum + item.subtotal, 0);
  const taxRate = (data.tenant.pajakPersen || 0) / 100;
  const cartTax = Math.round(cartSubtotal * taxRate);
  const cartTotal = cartSubtotal + cartTax;
  const totalCartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  const handleSubmitOrder = async () => {
    if (cartItems.length === 0) return;

    setSubmitError("");
    setIsSubmitting(true);
    try {
      const res = await api.post(
        `/o/${tenantSlug}/${tableToken}/order`,
        {
          customerName: customerName.trim() || undefined,
          paymentMethod,
          items: cartItems.map((c) => ({
            menuItemId: c.menu.id,
            qty: c.qty,
          })),
        },
      );

      setOrderSuccess(res.data);
      setCart({});
      setIsCartOpen(false);
      toast.success("Pesanan berhasil dikirim ke dapur & kasir!");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const message = error.response?.data?.message || "Pesanan belum terkirim. Periksa koneksi, lalu coba kirim kembali. Pilihan menu Anda tetap tersimpan.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (orderSuccess) {
    return (
      <div className="min-h-screen bg-slate-50 py-10 px-4 flex flex-col items-center justify-center font-sans">
        <div className="max-w-sm w-full bg-white rounded-2xl p-6 text-center shadow-md border border-slate-200 space-y-4">
          <div className="size-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 size={32} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-brand-ink-dark">Pesanan diterima</h1>
            <p className="text-xs text-slate-500 mt-1">
              Pesanan untuk <strong>Meja {data.table.nomorMeja}</strong> telah masuk ke antrean dapur.
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-left space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">No. Order:</span>
              <span className="font-mono font-bold text-slate-800">
                #{orderSuccess.orderId?.slice(-6).toUpperCase()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Total Pembayaran:</span>
              <span className="font-bold text-emerald-700 tabular-nums">
                {formatRupiah(orderSuccess.total)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Metode Bayar:</span>
              <span className="font-semibold text-slate-700">
                {orderSuccess.paymentMethod === "QRIS" ? "QRIS" : "Bayar di Kasir"}
              </span>
            </div>
          </div>

          {orderSuccess.paymentMethod === "CASHIER" ? (
            <p className="text-xs text-slate-500 bg-amber-50 border border-amber-200 p-3 rounded-lg text-amber-900">
              Silakan lakukan pembayaran langsung di kasir atau saat selesai makan.
            </p>
          ) : (
            <p className="text-xs text-slate-500 bg-emerald-50 border border-emerald-200 p-3 rounded-lg text-emerald-900">
              Silakan selesaikan pembayaran QRIS pada kasir atau staf outlet kami.
            </p>
          )}

          <button
            onClick={() => setOrderSuccess(null)}
            className="w-full h-10 rounded-xl bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900 transition-colors"
          >
            Pesan Menu Tambahan
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="guest-workspace min-h-dvh bg-brand-background pb-24 font-sans">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 bg-brand-surface border-b border-brand-line px-4 py-3">
        <div className="max-w-md mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-primary block">
                Pesan dari meja
            </span>
            <h1 className="text-base font-bold text-slate-900 leading-tight">
              {data.tenant.nama}
            </h1>
          </div>
          <div className="bg-brand-primary-soft text-brand-primary-dark px-3 py-1 rounded-full text-xs font-bold border border-brand-primary/20 flex items-center gap-1.5">
            <QrCode size={13} />
            <span>Meja {data.table.nomorMeja}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-md mx-auto px-4 pt-4 space-y-4">
        {/* Category Pills */}
          <div role="group" aria-label="Filter kategori menu" className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveCategory("ALL")}
            aria-pressed={activeCategory === "ALL"}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              activeCategory === "ALL"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
            }`}
          >
            Semua Menu
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat!)}
              aria-pressed={activeCategory === cat}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                activeCategory === cat
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Menu Items List */}
        <div className="space-y-3">
          <h2 className="sr-only">Pilihan menu meja</h2>
          {filteredMenus.length === 0 && <EmptyState icon={<ShoppingCart size={24} aria-hidden="true" />} title="Menu belum tersedia" description="Minta bantuan staf outlet untuk melihat menu yang dapat dipesan." />}
          {filteredMenus.map((menu) => {
            const qty = cart[menu.id] || 0;
            return (
              <div
                key={menu.id}
                className={`bg-white rounded-xl p-3.5 border transition-all ${
                  menu.isAvailable
                    ? "border-slate-200 shadow-2xs"
                    : "border-slate-200/60 opacity-60 bg-slate-50/50"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{menu.nama}</h3>
                      {!menu.isAvailable && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                          Habis
                        </span>
                      )}
                    </div>
                    {menu.deskripsi && (
                      <p className="text-xs text-slate-500 line-clamp-2">{menu.deskripsi}</p>
                    )}
                    <div className="text-xs font-bold text-slate-800 tabular-nums pt-1">
                      {formatRupiah(menu.harga_jual)}
                    </div>
                  </div>

                  {/* Add / Qty Controls */}
                  <div className="shrink-0 pt-1">
                    {!menu.isAvailable ? (
                      <span className="text-[11px] text-slate-400 font-medium italic">Tidak Tersedia</span>
                    ) : qty === 0 ? (
                      <button
                        onClick={() => updateCart(menu.id, 1)}
                        aria-label={`Tambahkan ${menu.nama} ke pesanan`}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-brand-primary text-white text-xs font-semibold hover:bg-brand-primary-dark transition-colors"
                      >
                        <Plus size={14} />
                        Tambah
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg border border-slate-200">
                        <button
                          onClick={() => updateCart(menu.id, -1)}
                          aria-label={`Kurangi ${menu.nama}`}
                          className="size-6 rounded-md bg-white flex items-center justify-center text-slate-700 shadow-2xs"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="text-xs font-bold text-slate-800 min-w-4 text-center tabular-nums">
                          {qty}
                        </span>
                        <button
                          onClick={() => updateCart(menu.id, 1)}
                          aria-label={`Tambahkan ${menu.nama} ke pesanan`}
                          className="size-6 rounded-md bg-white flex items-center justify-center text-slate-700 shadow-2xs"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Floating Cart Bar */}
      {totalCartCount > 0 && !isCartOpen && (
          <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] inset-x-4 max-w-md mx-auto z-30">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full h-12 rounded-2xl bg-brand-primary text-white px-4 flex items-center justify-between shadow-lg hover:bg-brand-primary-dark transition-all active:scale-98"
          >
            <div className="flex items-center gap-2.5">
              <span className="size-6 rounded-full bg-white text-brand-primary text-xs font-bold flex items-center justify-center">
                {totalCartCount}
              </span>
                <span className="text-sm font-semibold">Lihat pesanan</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
              <span>{formatRupiah(cartTotal)}</span>
              <ChevronRight size={16} />
            </div>
          </button>
        </div>
      )}

      {/* Cart Drawer / Bottom Sheet */}
      {isCartOpen && (
        <ModalSurface title="Ringkasan pesanan meja" onClose={() => setIsCartOpen(false)}>
            <div aria-busy={isSubmitting} className="w-full max-w-md bg-brand-surface rounded-2xl max-h-[85dvh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <ShoppingCart size={18} className="text-brand-primary" />
                <h3 className="text-sm font-bold text-slate-900">
                  Ringkasan Pesanan (Meja {data.table.nomorMeja})
                </h3>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                aria-label="Tutup ringkasan pesanan"
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Items List */}
              <div className="space-y-3">
                  {cartItems.length === 0 && (
                    <EmptyState icon={<ShoppingCart size={24} aria-hidden="true" />} title="Pesanan masih kosong" description="Tutup ringkasan ini, lalu tambahkan menu yang ingin dipesan." />
                  )}
                {cartItems.map(({ menu, qty, subtotal }) => (
                  <div key={menu.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
                    <div className="col-span-2 min-w-0">
                      <div className="font-semibold text-slate-800">{menu.nama}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {formatRupiah(menu.harga_jual)}
                      </div>
                    </div>
                    <div className="flex w-fit items-center gap-2 bg-brand-surface-alt p-1 rounded-lg border border-brand-line">
                      <button
                        onClick={() => updateCart(menu.id, -1)}
                        aria-label={`Kurangi ${menu.nama}`}
                        className="size-5 rounded bg-white flex items-center justify-center text-slate-700"
                      >
                        <Minus size={11} />
                      </button>
                      <span className="text-xs font-bold text-slate-800 min-w-3 text-center tabular-nums">
                        {qty}
                      </span>
                      <button
                        onClick={() => updateCart(menu.id, 1)}
                        aria-label={`Tambah ${menu.nama}`}
                        className="size-5 rounded bg-white flex items-center justify-center text-slate-700"
                      >
                        <Plus size={11} />
                      </button>
                    </div>
                    <div className="font-semibold text-slate-800 tabular-nums w-20 text-right">
                      {formatRupiah(subtotal)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Form Input Pelanggan & Pembayaran */}
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div>
                  <label htmlFor="guest-customer-name" className="block text-sm font-medium text-brand-ink mb-1.5">
                    Nama Pemesan (Opsional)
                  </label>
                  <input
                    id="guest-customer-name"
                      name="name"
                      autoComplete="name"
                      disabled={isSubmitting}
                    type="text"
                      placeholder="Nama Anda"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-800 outline-none focus:border-brand-primary"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Pilihan Metode Pembayaran
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("CASHIER")}
                      aria-pressed={paymentMethod === "CASHIER"}
                      className={`p-2.5 rounded-lg border text-xs font-semibold transition-all ${
                        paymentMethod === "CASHIER"
                          ? "border-brand-primary bg-brand-primary-soft text-brand-primary-dark"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      Bayar di Kasir
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("QRIS")}
                      aria-pressed={paymentMethod === "QRIS"}
                      className={`p-2.5 rounded-lg border text-xs font-semibold transition-all ${
                        paymentMethod === "QRIS"
                          ? "border-brand-primary bg-brand-primary-soft text-brand-primary-dark"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      Bayar QRIS
                    </button>
                  </div>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="pt-3 border-t border-slate-200 text-xs space-y-1.5">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal:</span>
                  <span className="tabular-nums">{formatRupiah(cartSubtotal)}</span>
                </div>
                {cartTax > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>Pajak ({data.tenant.pajakPersen}%):</span>
                    <span className="tabular-nums">{formatRupiah(cartTax)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-slate-900 text-sm pt-1 border-t border-slate-100">
                  <span>Total Tagihan:</span>
                  <span className="text-brand-primary tabular-nums">
                    {formatRupiah(cartTotal)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50">
                {submitError && <p role="alert" className="mb-3 rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger-dark">{submitError}</p>}
                <button
                  onClick={handleSubmitOrder}
                  aria-busy={isSubmitting}
                disabled={isSubmitting || cartItems.length === 0}
                className="w-full h-11 rounded-xl bg-brand-primary text-white text-xs font-bold hover:bg-brand-primary-dark transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? "Mengirim Pesanan..." : "Konfirmasi & Kirim Pesanan"}
              </button>
            </div>
          </div>
        </ModalSurface>
      )}
    </div>
  );
}
