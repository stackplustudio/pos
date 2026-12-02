"use client";

import { useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Plus,
  Trash2,
  Calendar,
  Filter,
  X,
  AlertCircle,
  Receipt,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { ErrorState, LoadingState } from "@/components/ui/state-views";
import { ModalSurface } from "@/components/ui/modal-surface";
import { formatDateInput } from "@/lib/format";

interface Expense {
  id: string;
  category: string;
  amount: number;
  note?: string;
  spentAt: string;
  source: "MANUAL" | "PETTY_CASH" | "RECURRING";
  user?: { name: string };
}

interface NetProfitSummary {
  grossRevenue: number;
  totalHpp: number;
  grossProfit: number;
  totalExpenses: number;
  netProfit: number;
  period: { startDate: string; endDate: string };
}

const CATEGORIES = [
  "BAHAN_BAKU",
  "OPERASIONAL",
  "GAJI",
  "LISTRIK_AIR",
  "SEWA",
  "MARKETING",
  "LAIN_LAIN",
];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<NetProfitSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [summaryError, setSummaryError] = useState("");
  const [isSummaryLoading, setIsSummaryLoading] = useState(true);

  // Filters
  const today = formatDateInput(new Date());
  const firstDayOfMonth = formatDateInput(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);
  const [selectedCategory, setSelectedCategory] = useState<string>("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [category, setCategory] = useState("OPERASIONAL");
  const [amount, setAmount] = useState("");
  const [spentAt, setSpentAt] = useState(today);
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchExpenses = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      if (selectedCategory) params.append("category", selectedCategory);

      const res = await api.get(`/expenses?${params.toString()}`);
      setExpenses(res.data.data || []);
    } catch {
      setLoadError("Riwayat pengeluaran gagal dimuat.");
      toast.error("Gagal memuat riwayat pengeluaran");
    } finally {
      setIsLoading(false);
    }
  }, [startDate, endDate, selectedCategory]);

  const fetchSummary = useCallback(async () => {
    setIsSummaryLoading(true);
    setSummaryError("");
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);

      const res = await api.get(`/expenses/net-profit?${params.toString()}`);
      setSummary(res.data);
    } catch {
      setSummaryError("Ringkasan laba bersih gagal dimuat. Coba lagi untuk melihat nilai terbaru.");
      toast.error("Gagal menghitung ringkasan laba bersih");
    } finally {
      setIsSummaryLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchExpenses();
    fetchSummary();
  }, [fetchExpenses, fetchSummary]);

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseInt(amount.replace(/\D/g, ""), 10);
    if (!parsedAmount || parsedAmount <= 0) {
      toast.error("Jumlah pengeluaran harus lebih besar dari 0");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post("/expenses", {
        category,
        amount: parsedAmount,
        spentAt: new Date(spentAt).toISOString(),
        note: note.trim() || undefined,
      });

      toast.success("Pengeluaran berhasil dicatat!");
      setIsModalOpen(false);
      setAmount("");
      setNote("");
      setSpentAt(today);
      fetchExpenses();
      fetchSummary();
    } catch {
      toast.error("Gagal mencatat pengeluaran");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, source: string) => {
    if (source !== "MANUAL") {
      toast.error("Pengeluaran otomatis (kasir/recurring) tidak dapat dihapus manual");
      return;
    }

    try {
      await api.delete(`/expenses/${id}`);
      toast.success("Pengeluaran berhasil dihapus");
      fetchExpenses();
      fetchSummary();
    } catch {
      toast.error("Gagal menghapus pengeluaran");
    }
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  return (
    <div className="workspace space-y-6">
      {/* Header & Page Action */}
      <div className="workspace-header">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark">
            Pengeluaran &amp; Laba Bersih
          </h1>
          <p className="text-xs text-brand-ink-muted mt-1">
              Catat biaya operasional dan tinjau pengaruhnya terhadap laba pada periode pilihan.
          </p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 bg-brand-primary hover:bg-brand-primary-dark text-white rounded-lg px-4 h-10 text-xs font-medium"
        >
          <Plus size={16} />
          <span>Catat Pengeluaran</span>
        </Button>
      </div>

      {/* Date Filter Bar */}
      <div className="workspace-toolbar border-b border-brand-line">
        <div className="flex items-center gap-2 text-xs text-brand-ink-muted">
          <Calendar size={15} />
          <span>Periode:</span>
        </div>
        <input
          type="date"
          aria-label="Tanggal awal periode pengeluaran"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="h-9 px-3 rounded-md border border-brand-line bg-brand-surface text-xs text-brand-ink-dark focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none"
        />
        <span className="text-xs text-brand-ink-muted">s/d</span>
        <input
          type="date"
          aria-label="Tanggal akhir periode pengeluaran"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="h-9 px-3 rounded-md border border-brand-line bg-brand-surface text-xs text-brand-ink-dark focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none"
        />

        <div className="flex items-center gap-2 ml-auto">
          <Filter size={15} className="text-brand-ink-muted" />
          <select
            aria-label="Kategori pengeluaran"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="h-9 px-3 rounded-md border border-brand-line bg-brand-surface text-xs text-brand-ink-dark focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none"
          >
            <option value="">Semua Kategori</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards: Laba Bersih Breakdown (FR-203 Skenario 1) */}
      {summaryError ? <ErrorState message={summaryError} onRetry={fetchSummary} /> : <div className="metric-strip" aria-label="Perhitungan laba bersih" aria-busy={isSummaryLoading}>
        {/* Omzet Kotor */}
        <Card className="p-4 border border-brand-line bg-brand-surface">
          <div className="flex items-center justify-between text-xs text-brand-ink-muted mb-2">
            <span>Omzet Kotor</span>
            <DollarSign size={16} className="text-brand-primary" />
          </div>
          <div className="text-lg font-bold text-brand-ink-dark tabular-nums">
            {isSummaryLoading ? "..." : formatRupiah(summary?.grossRevenue || 0)}
          </div>
          <p className="text-[11px] text-brand-ink-muted mt-1">Total pesanan selesai</p>
        </Card>

        {/* Total HPP */}
        <Card className="p-4 border border-brand-line bg-brand-surface">
          <div className="flex items-center justify-between text-xs text-brand-ink-muted mb-2">
            <span>Total HPP</span>
            <TrendingDown size={16} className="text-amber-600" />
          </div>
          <div className="text-lg font-bold text-brand-ink-dark tabular-nums">
            {isSummaryLoading ? "..." : formatRupiah(summary?.totalHpp || 0)}
          </div>
          <p className="text-[11px] text-brand-ink-muted mt-1">Bahan baku terpakai</p>
        </Card>

        {/* Laba Kotor */}
        <Card className="p-4 border border-brand-line bg-brand-surface">
          <div className="flex items-center justify-between text-xs text-brand-ink-muted mb-2">
            <span>Laba Kotor</span>
            <TrendingUp size={16} className="text-emerald-600" />
          </div>
          <div className="text-lg font-bold text-brand-ink-dark tabular-nums">
            {isSummaryLoading ? "..." : formatRupiah(summary?.grossProfit || 0)}
          </div>
          <p className="text-[11px] text-brand-ink-muted mt-1">Omzet − HPP</p>
        </Card>

        {/* Total Pengeluaran */}
        <Card className="p-4 border border-brand-line bg-brand-surface">
          <div className="flex items-center justify-between text-xs text-brand-ink-muted mb-2">
            <span>Total Beban Biaya</span>
            <Receipt size={16} className="text-rose-600" />
          </div>
          <div className="text-lg font-bold text-rose-600 tabular-nums">
            {isSummaryLoading ? "..." : formatRupiah(summary?.totalExpenses || 0)}
          </div>
          <p className="text-[11px] text-brand-ink-muted mt-1">Operasional + Kas Kecil</p>
        </Card>

        {/* Laba Bersih */}
        <Card
          className={`p-4 border ${
            (summary?.netProfit || 0) >= 0
              ? "border-emerald-200 bg-emerald-50/50"
              : "border-rose-200 bg-rose-50/50"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span
              className={
                (summary?.netProfit || 0) >= 0 ? "text-emerald-700" : "text-rose-700"
              }
            >
              Laba Bersih
            </span>
            {(summary?.netProfit || 0) >= 0 ? (
              <CheckCircle2 size={16} className="text-emerald-600" />
            ) : (
              <AlertCircle size={16} className="text-rose-600" />
            )}
          </div>
          <div
            className={`text-xl font-extrabold tabular-nums ${
              (summary?.netProfit || 0) >= 0 ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {isSummaryLoading ? "..." : formatRupiah(summary?.netProfit || 0)}
          </div>
          <p className="text-[11px] text-brand-ink-muted mt-1">Laba Kotor − Beban Biaya</p>
        </Card>
      </div>}

      {/* Expenses Table */}
      <Card className="border border-brand-line bg-brand-surface overflow-hidden">
        <CardHeader className="p-4 border-b border-brand-line flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold text-brand-ink-dark">
              Riwayat Pengeluaran
            </CardTitle>
            <p className="text-xs text-brand-ink-muted mt-0.5">
              Daftar pencatatan beban operasional outlet pada periode terpilih
            </p>
          </div>
          <span className="text-xs font-medium text-brand-ink-muted bg-brand-surface-alt px-2.5 py-1 rounded-full border border-brand-line">
            {expenses.length} Transaksi
          </span>
        </CardHeader>
        <CardContent className="p-0">
          {loadError ? <ErrorState message={loadError} onRetry={fetchExpenses} /> : isLoading ? (
            <LoadingState label="Memuat pengeluaran..." />
          ) : expenses.length === 0 ? (
            <div className="p-12 text-center">
              <Receipt size={36} className="mx-auto text-brand-ink-muted opacity-40 mb-2" />
                <p className="text-sm font-medium text-brand-ink-dark">Tidak ada pengeluaran pada filter ini</p>
              <p className="text-xs text-brand-ink-muted mt-1">
                  Sesuaikan periode atau kategori, atau pilih Catat Pengeluaran untuk mencatat biaya baru. Biaya bahan baku dihitung melalui HPP.
              </p>
            </div>
          ) : (
              <div role="region" aria-label="Tabel riwayat pengeluaran operasional" tabIndex={0} className="overflow-x-auto">
              <table className="data-table">
                <caption className="sr-only">Pengeluaran operasional pada periode terpilih</caption>
                <thead className="bg-brand-surface-alt text-brand-ink-muted border-b border-brand-line font-medium">
                  <tr>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Catatan</th>
                    <th className="py-3 px-4">Sumber</th>
                    <th className="py-3 px-4 text-right">Nominal</th>
                    <th className="py-3 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-line">
                  {expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-brand-surface-alt/40 transition-colors">
                      <td className="py-3 px-4 text-brand-ink-dark whitespace-nowrap">
                        {new Date(exp.spentAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-brand-surface-alt text-brand-ink-dark border border-brand-line">
                          {exp.category.replace("_", " ")}
                        </span>
                      </td>
                        <td className="min-w-40 max-w-sm break-words whitespace-normal py-3 px-4 text-brand-ink">
                        {exp.note || "-"}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {exp.source === "PETTY_CASH" ? (
                          <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                            Kas Kecil Kasir
                          </span>
                        ) : exp.source === "RECURRING" ? (
                          <span className="text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                            Rutin Otomatis
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
                            Manual Owner
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-rose-600 tabular-nums whitespace-nowrap">
                        {formatRupiah(exp.amount)}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {exp.source === "MANUAL" && (
                          <ConfirmAction
                            onConfirm={() => handleDelete(exp.id, exp.source)}
                            confirmTitle="Hapus pengeluaran?"
                            description={`Catatan pengeluaran senilai ${formatRupiah(exp.amount)} akan dihapus dan laporan periode terkait akan berubah.`}
                            confirmLabel="Hapus pengeluaran"
                            className="text-brand-ink-muted hover:text-rose-600 p-1 rounded-md transition-colors"
                            title="Hapus pengeluaran"
                            aria-label="Hapus pengeluaran"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </ConfirmAction>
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

      {/* Modal Catat Pengeluaran */}
      {isModalOpen && (
        <ModalSurface title="Catat pengeluaran" onClose={() => setIsModalOpen(false)}>
          <div className="w-full max-w-md bg-brand-surface rounded-xl border border-brand-line shadow-lg overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-brand-line">
              <h3 className="text-sm font-semibold text-brand-ink-dark">Catat Beban Pengeluaran</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                aria-label="Tutup pencatatan pengeluaran"
                className="text-brand-ink-muted hover:text-brand-ink-dark"
              >
                <X size={18} />
              </button>
            </div>

              <form onSubmit={handleCreateExpense} aria-busy={isSubmitting} className="p-4 space-y-4">
              <div>
                <label htmlFor="expense-category" className="block text-sm font-medium text-brand-ink mb-1.5">
                  Kategori Beban
                </label>
                <select
                  id="expense-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-brand-line bg-brand-surface text-xs text-brand-ink-dark focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="expense-amount" className="block text-sm font-medium text-brand-ink mb-1.5">
                  Nominal (Rp)
                </label>
                <Input
                  id="expense-amount"
                  inputMode="numeric"
                  type="text"
                  placeholder="Contoh: 150000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  className="h-10 text-xs"
                />
              </div>

              <div>
                <label htmlFor="expense-date" className="block text-sm font-medium text-brand-ink mb-1.5">
                  Tanggal Pengeluaran
                </label>
                <Input
                  id="expense-date"
                  type="date"
                  value={spentAt}
                  onChange={(e) => setSpentAt(e.target.value)}
                  required
                  className="h-10 text-xs"
                />
              </div>

              <div>
                <label htmlFor="expense-note" className="block text-sm font-medium text-brand-ink mb-1.5">
                  Catatan / Keterangan (Opsional)
                </label>
                <Input
                  id="expense-note"
                  type="text"
                  placeholder="Misal: Token listrik bulanan toko"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="h-10 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-brand-line">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                  className="h-9 px-4 text-xs"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-9 px-4 text-xs bg-brand-primary text-white hover:bg-brand-primary-dark"
                >
                  {isSubmitting ? "Menyimpan..." : "Simpan Pengeluaran"}
                </Button>
              </div>
            </form>
          </div>
        </ModalSurface>
      )}
    </div>
  );
}
