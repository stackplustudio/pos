"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import axios from "axios";

interface ReceiptData {
  order: {
    id: string;
    total: number;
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

  useEffect(() => {
    if (!token) return;

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    axios
      .get(`${apiUrl}/r/${token}`)
      .then((res) => {
        setReceipt(res.data);
      })
      .catch((err) => {
        setIsError(true);
        setErrorMessage(
          err.response?.data?.message ||
            "Struk digital tidak ditemukan atau telah kadaluarsa."
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [token]);

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="text-center space-y-2">
          <div className="size-8 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-500">Memuat struk digital...</p>
        </div>
      </div>
    );
  }

  if (isError || !receipt) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl p-6 text-center shadow-sm border border-slate-200 space-y-3">
          <AlertCircle className="size-12 text-rose-500 mx-auto" />
          <h2 className="text-base font-bold text-slate-800">Struk Tidak Tersedia</h2>
          <p className="text-xs text-slate-500">{errorMessage}</p>
          <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
            NusaKasir POS · Keamanan &amp; Privasi Transaksi
          </p>
        </div>
      </div>
    );
  }

  const { order } = receipt;
  const orderDate = new Date(order.createdAt);

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 flex flex-col items-center justify-center font-sans">
      {/* Paper-receipt Card */}
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden">
        {/* Top Header */}
        <div className="p-6 text-center border-b border-dashed border-slate-200 space-y-2">
          <div className="size-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 size={24} />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
            Pembayaran Berhasil
          </span>
          <h1 className="text-lg font-extrabold text-slate-800 tracking-tight pt-1">
            {order.tenant?.nama_bisnis || "Outlet NusaKasir"}
          </h1>
          <p className="text-[11px] text-slate-400">
            Struk Resmi Transaksi Digital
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
              })}{" "}
              WIB
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Channel / Layanan:</span>
            <span className="font-semibold text-slate-800">{order.channel || "DINE_IN"}</span>
          </div>
        </div>

        {/* Purchased Items List */}
        <div className="p-5 border-b border-dashed border-slate-200">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
            Rincian Pesanan
          </div>
          <div className="space-y-3">
            {order.orderItems?.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start text-xs">
                <div className="space-y-0.5">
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
          <div className="flex justify-between text-xs text-slate-500">
            <span>Subtotal:</span>
            <span className="tabular-nums font-medium">
              {formatRupiah(order.total)}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
            <span>Total Pembayaran:</span>
            <span className="text-base text-emerald-700 tabular-nums">
              {formatRupiah(order.total)}
            </span>
          </div>
        </div>

        {/* Receipt Footer Message */}
        <div className="p-5 text-center text-xs text-slate-400 border-t border-slate-100 space-y-1">
          <p className="italic">
            {order.tenant?.footer_struk || "Terima kasih atas kunjungan Anda!"}
          </p>
          <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400 pt-3">
            <ShieldCheck size={13} className="text-emerald-600" />
            <span>Privasi terlindungi · Tanpa nomor HP pelanggan</span>
          </div>
        </div>
      </div>

      {/* Powered by */}
      <div className="mt-6 text-center text-xs text-slate-400">
        Ditenagai oleh{" "}
        <span className="font-semibold text-slate-600">NusaKasir</span> POS &amp; Inventory UMKM
      </div>
    </div>
  );
}
