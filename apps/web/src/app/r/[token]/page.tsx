"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/axios";
import { ErrorState, LoadingState } from "@/components/ui/state-views";
import { BrandLogo } from "@/components/BrandLogo";

interface ReceiptData {
  order: {
    id: string;
    total: number;
    subtotal?: number;
    diskon?: number;
    pajak?: number;
    tipe: string;
    status: string;
    channel: string;
    createdAt: string;
    orderItems: Array<{
      qty: number;
      harga: number;
      menuItem: { nama: string };
    }>;
    tenant: {
      nama_bisnis: string;
      footer_struk?: string;
    };
  };
  expiresAt: string;
}

export default function PublicReceiptPage() {
  const params = useParams();
  const token = params?.token as string;

  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadReceipt = useCallback(() => {
    if (!token) return;
    setIsLoading(true);
    setIsError(false);
    setErrorMessage("");
    api
      .get(`/r/${token}`)
      .then((res) => {
        setReceipt(res.data);
      })
      .catch(() => {
        setIsError(true);
        setErrorMessage("Struk gagal dimuat, tautannya tidak ditemukan, atau masa berlakunya sudah habis. Coba lagi atau minta struk kepada staf outlet.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [token]);

  useEffect(() => { loadReceipt(); }, [loadReceipt]);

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
        <LoadingState label="Memuat struk digital..." />
      </main>
    );
  }

  if (isError || !receipt) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl p-6 text-center shadow-sm border border-slate-200 space-y-3">
          <AlertCircle className="size-12 text-rose-500 mx-auto" />
          <h1 className="text-lg font-semibold text-brand-ink-dark">Struk tidak tersedia</h1>
            <ErrorState message={errorMessage || "Struk belum tersedia. Coba lagi atau minta tautan struk kepada staf outlet."} onRetry={loadReceipt} />
          <p className="text-[11px] text-brand-ink-muted pt-2 border-t border-brand-line">
              Struk digital StackPlus POS
          </p>
        </div>
      </div>
    );
  }

  const { order } = receipt;
  const orderDate = new Date(order.createdAt);
  const isCancelled = order.status === "CANCELLED";

  return (
    <main className="min-h-dvh bg-brand-background py-8 px-4 flex flex-col items-center justify-center font-sans">
      {/* Paper-receipt Card */}
        <div className="w-full max-w-sm bg-brand-surface rounded-2xl border border-brand-line overflow-hidden">
        {/* Top Header */}
        <div className="p-6 text-center border-b border-dashed border-slate-200 space-y-2">
          <div className={`size-12 rounded-full flex items-center justify-center mx-auto ${isCancelled ? "bg-danger-soft text-danger-dark" : "bg-success-soft text-success"}`}>
            {isCancelled ? <XCircle size={24} aria-hidden="true" /> : <CheckCircle2 size={24} aria-hidden="true" />}
          </div>
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${isCancelled ? "bg-danger-soft text-danger-dark" : "bg-success-soft text-success"}`}>
            {isCancelled ? "Transaksi dibatalkan" : "Transaksi tercatat"}
          </span>
          <h1 className="text-lg font-extrabold text-brand-ink-dark tracking-tight pt-1">
            {order.tenant?.nama_bisnis || "Outlet StackPlus POS"}
          </h1>
          <p className="text-[11px] text-slate-400">
              Struk transaksi digital
          </p>
        </div>

        {/* Transaction Metadata */}
        <div className="p-4 bg-slate-50/70 border-b border-dashed border-slate-200 text-xs text-slate-600 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-400">No. Order:</span>
            <span className="font-mono font-medium text-slate-800">
              #{order.id.slice(-8).toUpperCase()}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Tanggal:</span>
            <span>
              {orderDate.toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Waktu:</span>
            <span>
              {orderDate.toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
                timeZoneName: "short",
              })}{" "}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-brand-ink-muted">Channel:</span>
            <span className="font-semibold text-brand-ink-dark">{!order.channel || order.channel === "DIRECT" ? "Langsung" : order.channel}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-brand-ink-muted">Layanan:</span>
            <span>{order.tipe === "DINE_IN" ? "Makan di tempat" : "Bawa pulang"}</span>
          </div>
        </div>

        {/* Purchased Items List */}
        <div className="p-5 border-b border-dashed border-slate-200">
            <h2 className="text-sm font-semibold text-brand-ink-dark mb-3">
            Rincian Pesanan
            </h2>
          <div className="space-y-3">
            {order.orderItems?.map((item, idx) => (
                <div key={idx} className="flex flex-wrap justify-between items-start gap-3 text-sm">
                  <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="font-medium text-slate-800">
                    {item.menuItem?.nama || "Item Menu"}
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {item.qty} × {formatRupiah(item.harga)}
                  </div>
                </div>
                <div className="font-semibold text-slate-800 tabular-nums">
                  {formatRupiah(item.qty * item.harga)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Total Summary */}
        <div className="p-5 bg-slate-50/50 space-y-2">
          {order.subtotal !== undefined && <div className="flex justify-between text-sm text-brand-ink-muted">
            <span>Subtotal:</span>
            <span className="tabular-nums font-medium">
              {formatRupiah(order.subtotal)}
            </span>
          </div>}
          {!!order.diskon && <div className="flex justify-between text-sm text-brand-ink-muted"><span>Diskon:</span><span className="tabular-nums">-{formatRupiah(order.diskon)}</span></div>}
          {order.pajak !== undefined && <div className="flex justify-between text-sm text-brand-ink-muted"><span>Pajak:</span><span className="tabular-nums">{formatRupiah(order.pajak)}</span></div>}
          <div className="flex justify-between items-center text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
            <span>Total Pembayaran:</span>
              <span className="text-lg text-brand-ink-dark tabular-nums">
              {formatRupiah(order.total)}
            </span>
          </div>
        </div>

        {/* Receipt Footer Message */}
        <div className="p-5 text-center text-xs text-slate-400 border-t border-slate-100 space-y-1">
          <p className="italic">
            {order.tenant?.footer_struk || "Terima kasih atas kunjungan Anda!"}
          </p>
            <p className="pt-3 text-xs text-brand-ink-muted">Simpan tautan ini untuk membuka kembali struk.</p>
        </div>
      </div>

      {/* Powered by */}
      <div className="mt-6 flex flex-col items-center gap-2 text-center text-xs text-brand-ink-muted">
        <BrandLogo variant="light" />
        <p>Sistem Kasir &amp; Inventori F&amp;B dari StackPlus Studio</p>
      </div>
    </main>
  );
}
