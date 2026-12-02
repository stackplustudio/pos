"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  Calendar,
  AlertTriangle,
  Lock,
  X,
  FileSearch,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { ErrorState, LoadingState } from "@/components/ui/state-views";
import { ModalSurface } from "@/components/ui/modal-surface";
import { formatDateInput } from "@/lib/format";

interface CashierAuditItem {
  kasirId: string;
  kasirName: string;
  kasirEmail: string;
  totalOrders: number;
  voidCount: number;
  voidValue: number;
  voidRatioBps: number;
  discountLogCount: number;
  cashShortageCount: number;
  isRedFlagged: boolean;
  flagReasons: string[];
}

interface AuditReportResponse {
  period: { startDate?: string; endDate?: string };
  thresholds?: { voidRatioBps: number; cashShortageMaxCount: number };
  data: CashierAuditItem[];
}

export default function CashierAuditPage() {
  const [report, setReport] = useState<AuditReportResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Date filters
  const today = formatDateInput(new Date());
  const firstDayOfMonth = formatDateInput(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);

  // PIN Management Modal
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [isSubmittingPin, setIsSubmittingPin] = useState(false);

  const fetchAuditReport = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);

      const res = await api.get(`/audit/cashier?${params.toString()}`);
      setReport(res.data);
    } catch {
      setLoadError("Laporan audit kasir gagal dimuat.");
      toast.error("Gagal memuat laporan audit kasir");
    } finally {
      setIsLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchAuditReport();
  }, [fetchAuditReport]);

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(newPin)) {
      toast.error("PIN harus terdiri dari tepat 6 digit angka");
      return;
    }
    if (newPin !== confirmPin) {
      toast.error("Konfirmasi PIN tidak cocok");
      return;
    }

    setIsSubmittingPin(true);
    try {
      await api.patch("/auth/pin", { pin: newPin });
      toast.success("PIN Approval berhasil diperbarui!");
      setIsPinModalOpen(false);
      setNewPin("");
      setConfirmPin("");
    } catch {
      toast.error("Gagal memperbarui PIN Approval");
    } finally {
      setIsSubmittingPin(false);
    }
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const redFlaggedCount = report?.data.filter((item) => item.isRedFlagged).length || 0;

  return (
    <div className="workspace space-y-6">
      {/* Page Title & PIN Action */}
      <div className="workspace-header">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark">
              Audit kasir &amp; persetujuan manager
          </h1>
          <p className="text-xs text-brand-ink-muted mt-1">
              Tinjau pembatalan transaksi, selisih kas, dan diskon manual. Kelola PIN untuk persetujuan manager.
          </p>
        </div>
        <Button
          onClick={() => setIsPinModalOpen(true)}
          className="inline-flex items-center gap-2 bg-brand-surface border border-brand-line hover:bg-brand-surface-alt text-brand-ink-dark rounded-lg px-4 h-10 text-xs font-medium"
        >
          <KeyRound size={16} className="text-brand-primary" />
          <span>Atur PIN Approval Manager</span>
        </Button>
      </div>

      {/* Red Flag Alert Banner (FR-205 Skenario 1) */}
      {redFlaggedCount > 0 && (
        <div className="p-4 rounded-xl border border-rose-300 bg-rose-50 flex items-start gap-3">
          <AlertTriangle className="size-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-rose-900">
              Peringatan: Terdeteksi Anomali Kasir ({redFlaggedCount} Staf)
            </h4>
            <p className="text-xs text-rose-700 mt-0.5">
              Terdapat transaksi void atau selisih kas yang melewati ambang audit. Tinjau alasan dan catatan transaksi bersama kasir terkait.
            </p>
          </div>
        </div>
      )}

      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-brand-surface p-4 rounded-xl border border-brand-line">
        <div className="flex items-center gap-2 text-xs text-brand-ink-muted">
          <Calendar size={15} />
          <span>Periode Audit:</span>
        </div>
        <input
          type="date"
          aria-label="Tanggal awal audit"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="h-9 px-3 rounded-md border border-brand-line bg-brand-surface text-xs text-brand-ink-dark focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none"
        />
        <span className="text-xs text-brand-ink-muted">s/d</span>
        <input
          type="date"
          aria-label="Tanggal akhir audit"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="h-9 px-3 rounded-md border border-brand-line bg-brand-surface text-xs text-brand-ink-dark focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none"
        />
        <Button
          onClick={fetchAuditReport}
          variant="outline"
          className="h-9 px-3 text-xs ml-auto"
        >
          Muat Ulang
        </Button>
      </div>

      {/* Table: Cashier Audit Metrics */}
      <Card className="border border-brand-line bg-brand-surface overflow-hidden">
        <CardHeader className="p-4 border-b border-brand-line flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold text-brand-ink-dark">
              Performa &amp; Kepatuhan Staf Kasir
            </CardTitle>
            <p className="text-xs text-brand-ink-muted mt-0.5">
              Evaluasi kepatuhan kasir terhadap SOP void, diskon, dan rekonsiliasi kas
            </p>
          </div>
          <span className="text-xs text-brand-ink-muted bg-brand-surface-alt px-2.5 py-1 rounded-full border border-brand-line">
            Ambang void: {new Intl.NumberFormat("id-ID").format((report?.thresholds?.voidRatioBps ?? 300) / 100)}% · Selisih kas: {report?.thresholds?.cashShortageMaxCount ?? 3} kali
          </span>
        </CardHeader>
        <CardContent className="p-0">
          {loadError ? <ErrorState message={loadError} onRetry={fetchAuditReport} /> : isLoading ? (
            <LoadingState label="Memuat audit kasir..." />
          ) : !report?.data || report.data.length === 0 ? (
            <div className="p-12 text-center">
              <FileSearch size={36} className="mx-auto text-brand-ink-muted opacity-40 mb-2" />
              <p className="text-sm font-medium text-brand-ink-dark">Tidak ada data staf kasir</p>
              <p className="text-xs text-brand-ink-muted mt-1">
                Data akan tampil setelah ada staf dengan role KASIR yang bertransaksi.
              </p>
            </div>
          ) : (
              <div role="region" aria-label="Tabel audit transaksi dan selisih kas per kasir" tabIndex={0} className="overflow-x-auto">
              <table className="data-table">
                  <caption className="sr-only">Pesanan, pembatalan, selisih kas, diskon, dan hasil audit setiap kasir</caption>
                <thead className="bg-brand-surface-alt text-brand-ink-muted border-b border-brand-line font-medium">
                  <tr>
                    <th className="py-3 px-4">Nama Kasir</th>
                    <th className="py-3 px-4 text-center">Total Order</th>
                    <th className="py-3 px-4 text-center">Order Void</th>
                    <th className="py-3 px-4 text-right">Nilai Void (Rp)</th>
                    <th className="py-3 px-4 text-center">Rasio Void</th>
                    <th className="py-3 px-4 text-center">Selisih Kas</th>
                    <th className="py-3 px-4 text-center">Diskon Manual</th>
                    <th className="py-3 px-4 text-center">Status Audit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-line">
                  {report.data.map((row) => (
                    <tr
                      key={row.kasirId}
                      className={`transition-colors ${
                        row.isRedFlagged ? "bg-rose-50/40 hover:bg-rose-50/60" : "hover:bg-brand-surface-alt/40"
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-brand-ink-dark">{row.kasirName}</div>
                        <div className="text-[11px] text-brand-ink-muted">{row.kasirEmail}</div>
                      </td>
                      <td className="py-3 px-4 text-center tabular-nums font-medium text-brand-ink-dark">
                        {row.totalOrders}
                      </td>
                      <td className="py-3 px-4 text-center tabular-nums text-rose-600 font-semibold">
                        {row.voidCount}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-rose-600">
                        {formatRupiah(row.voidValue)}
                      </td>
                      <td className="py-3 px-4 text-center tabular-nums">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            row.voidRatioBps > (report.thresholds?.voidRatioBps ?? 300)
                              ? "bg-rose-100 text-rose-700 border border-rose-200"
                              : "text-brand-ink-muted"
                          }`}
                        >
                          {new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(row.voidRatioBps / 100)}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center tabular-nums">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            row.cashShortageCount >= (report.thresholds?.cashShortageMaxCount ?? 3)
                              ? "bg-rose-100 text-rose-700 border border-rose-200"
                              : "text-brand-ink-muted"
                          }`}
                        >
                          {row.cashShortageCount} kali
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center tabular-nums text-brand-ink">
                        {row.discountLogCount} kali
                      </td>
                      <td className="py-3 px-4 text-center">
                        {row.isRedFlagged ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-300">
                            <ShieldAlert size={12} />
                            Perlu ditinjau
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <ShieldCheck size={12} />
                              Dalam ambang
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Atur PIN Approval (FR-205 Skenario 4) */}
      {isPinModalOpen && (
        <ModalSurface title="Atur PIN approval manager" onClose={() => setIsPinModalOpen(false)}>
          <div className="w-full max-w-sm bg-brand-surface rounded-xl border border-brand-line shadow-lg overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-brand-line">
              <div className="flex items-center gap-2">
                <Lock size={16} className="text-brand-primary" />
                <h3 className="text-sm font-semibold text-brand-ink-dark">
                  Atur PIN Approval Manager
                </h3>
              </div>
              <button
                onClick={() => setIsPinModalOpen(false)}
                aria-label="Tutup pengaturan PIN"
                className="text-brand-ink-muted hover:text-brand-ink-dark"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSetPin} className="p-4 space-y-4">
              <p className="text-xs text-brand-ink-muted">
                PIN 6 digit ini wajib dimasukkan saat kasir meminta void transaksi atau diskon khusus melebihi batas kewenangan.
              </p>

              <div>
                <label htmlFor="new-approval-pin" className="block text-sm font-medium text-brand-ink mb-1.5">
                  PIN Baru (6 Digit Angka)
                </label>
                <Input
                  id="new-approval-pin"
                  inputMode="numeric"
                  autoComplete="new-password"
                  type="password"
                  maxLength={6}
                  placeholder="Misal: 123456"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                  required
                  className="h-10 text-center tracking-widest text-lg font-mono"
                />
              </div>

              <div>
                <label htmlFor="confirm-approval-pin" className="block text-sm font-medium text-brand-ink mb-1.5">
                  Ulangi PIN Baru
                </label>
                <Input
                  id="confirm-approval-pin"
                  inputMode="numeric"
                  autoComplete="new-password"
                  type="password"
                  maxLength={6}
                  placeholder="Ketik ulang PIN"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                  required
                  className="h-10 text-center tracking-widest text-lg font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-brand-line">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsPinModalOpen(false)}
                  className="h-9 px-4 text-xs"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingPin}
                  className="h-9 px-4 text-xs bg-brand-primary text-white hover:bg-brand-primary-dark"
                >
                  {isSubmittingPin ? "Menyimpan..." : "Simpan PIN"}
                </Button>
              </div>
            </form>
          </div>
        </ModalSurface>
      )}
    </div>
  );
}
