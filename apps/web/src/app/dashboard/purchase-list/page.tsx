"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Send,
  CheckCircle2,
  AlertTriangle,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { ErrorState, LoadingState } from "@/components/ui/state-views";

interface SuggestionSupplier {
  supplierId: string;
  supplierName: string;
  supplierPhone?: string | null;
  items: Array<{
    ingredientId: string;
    nama: string;
    satuan: string;
    stokSaatIni: number;
    stokMinimum: number;
    parLevel?: number | null;
    suggestedQty: number;
  }>;
}

interface DepletionEstimate {
  ingredientId: string;
  nama: string;
  satuan: string;
  stokSaatIni: number;
  hasEnoughData: boolean;
  estimatedDaysRemaining: number | null;
  displayStatus: string;
}

export default function PurchaseListPage() {
  const [activeTab, setActiveTab] = useState<"suggestions" | "receive" | "estimates">("suggestions");

  const [suggestions, setSuggestions] = useState<SuggestionSupplier[]>([]);
  const [estimates, setEstimates] = useState<DepletionEstimate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Editable purchase quantities: ingredientId -> number
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const fetchSuggestions = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/inventory/purchase-list/suggestions");
      setSuggestions(res.data || []);

      const qMap: Record<string, number> = {};
      for (const supp of res.data || []) {
        for (const it of supp.items) {
          qMap[it.ingredientId] = it.suggestedQty;
        }
      }
      setQuantities(qMap);
    } catch {
      setLoadError("Saran daftar belanja gagal dimuat.");
      toast.error("Gagal memuat saran daftar belanja");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchEstimates = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/inventory/stock-depletion-estimate");
      setEstimates(res.data || []);
    } catch {
      setLoadError("Estimasi sisa stok gagal dimuat.");
      toast.error("Gagal memuat estimasi sisa stok");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "suggestions") {
      fetchSuggestions();
    } else if (activeTab === "estimates") {
      fetchEstimates();
    }
  }, [activeTab, fetchSuggestions, fetchEstimates]);

  const handleSendViaWhatsApp = async (supplier: SuggestionSupplier) => {
    const items = supplier.items.map((it) => ({
      ingredientId: it.ingredientId,
      qty: quantities[it.ingredientId] ?? it.suggestedQty,
    }));

    try {
      const res = await api.post("/inventory/purchase-list", {
        supplierId: supplier.supplierId,
        items,
      });

      if (res.data.waLink) {
        window.open(res.data.waLink, "_blank");
        toast.success(`Daftar belanja berhasil dibuat dan tautan WhatsApp terbuka!`);
      } else {
        toast.success("Daftar belanja berhasil disimpan!");
      }
      fetchSuggestions();
    } catch {
      toast.error("Gagal memproses pengiriman daftar belanja");
    }
  };

  return (
    <div className="workspace space-y-6">
      {loadError && <ErrorState message={loadError} onRetry={activeTab === "estimates" ? fetchEstimates : fetchSuggestions} />}
      {/* Title */}
      <div className="workspace-header"><div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark">
          Daftar Belanja &amp; Estimasi Stok
        </h1>
        <p className="text-xs text-brand-ink-muted mt-1">
          Periksa bahan yang menipis, sesuaikan jumlah belanja, lalu siapkan pesanan ke pemasok lewat WhatsApp.
        </p>
      </div></div>

      {/* Tabs */}
      <div className="workspace-tabs flex border-b border-brand-line gap-2">
        <button
          onClick={() => setActiveTab("suggestions")}
          aria-pressed={activeTab === "suggestions"}
          className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "suggestions"
              ? "border-brand-primary text-brand-primary"
              : "border-transparent text-brand-ink-muted hover:text-brand-ink"
          }`}
        >
          Saran belanja
        </button>
        <button
          onClick={() => setActiveTab("estimates")}
          aria-pressed={activeTab === "estimates"}
          className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "estimates"
              ? "border-brand-primary text-brand-primary"
              : "border-transparent text-brand-ink-muted hover:text-brand-ink"
          }`}
        >
          Estimasi sisa stok
        </button>
      </div>

      {/* TAB 1: Saran Belanja Otomatis (FR-207) */}
      {activeTab === "suggestions" && !loadError && (
        <div className="space-y-6">
          {isLoading ? (
            <LoadingState label="Memuat saran belanja..." />
          ) : suggestions.length === 0 ? (
            <Card className="p-12 text-center border border-brand-line bg-brand-surface">
              <CheckCircle2 size={36} className="mx-auto text-emerald-600 mb-2" />
              <p className="text-sm font-semibold text-brand-ink-dark">
                Belum ada bahan yang perlu dibeli
              </p>
              <p className="text-xs text-brand-ink-muted mt-1">
                Tidak ada bahan baku yang berada di bawah ambang batas stok minimum saat ini.
              </p>
            </Card>
          ) : (
            <div className="space-y-6">
              {suggestions.map((supp) => (
                <Card
                  key={supp.supplierId}
                  className="border border-brand-line bg-brand-surface overflow-hidden"
                >
                  <CardHeader className="p-4 border-b border-brand-line flex flex-row items-center justify-between bg-brand-surface-alt/40">
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-lg bg-brand-surface border border-brand-line flex items-center justify-center">
                        <Truck size={18} className="text-brand-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-sm font-bold text-brand-ink-dark">
                          {supp.supplierName}
                        </CardTitle>
                        <span className="text-[11px] text-brand-ink-muted">
                          {supp.supplierPhone || "Nomor WA belum diisi"}
                        </span>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleSendViaWhatsApp(supp)}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                    >
                      <Send size={14} />
                      <span>Siapkan pesanan WhatsApp</span>
                    </Button>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto" role="region" aria-label={`Saran belanja ke ${supp.supplierName}, geser untuk melihat semua kolom`} tabIndex={0}>
                      <table className="data-table">
                        <thead className="bg-brand-surface-alt text-brand-ink-muted border-b border-brand-line font-medium">
                          <tr>
                            <th className="py-2.5 px-4">Nama Bahan Baku</th>
                            <th className="py-2.5 px-4 text-center">Stok Saat Ini</th>
                            <th className="py-2.5 px-4 text-center">Batas Minimum</th>
                            <th className="py-2.5 px-4 text-center">Target Stok (Par-Level)</th>
                            <th className="py-2.5 px-4 text-right">Kuantitas Saran Beli</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-brand-line">
                          {supp.items.map((it) => (
                            <tr key={it.ingredientId} className="hover:bg-brand-surface-alt/30">
                              <td className="py-3 px-4 font-semibold text-brand-ink-dark">
                                {it.nama}
                              </td>
                              <td className="py-3 px-4 text-center tabular-nums text-rose-600 font-bold">
                                {it.stokSaatIni} {it.satuan}
                              </td>
                              <td className="py-3 px-4 text-center tabular-nums text-brand-ink-muted">
                                {it.stokMinimum} {it.satuan}
                              </td>
                              <td className="py-3 px-4 text-center tabular-nums text-brand-ink">
                                {it.parLevel ? `${it.parLevel} ${it.satuan}` : "-"}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex flex-col items-start gap-1">
                                  <label htmlFor={`purchase-qty-${it.ingredientId}`} className="text-xs font-medium text-brand-ink-muted">Jumlah beli ({it.satuan})</label>
                                  <input
                                    id={`purchase-qty-${it.ingredientId}`}
                                    aria-label={`Jumlah pembelian ${it.nama} dalam ${it.satuan}`}
                                    type="number"
                                    min="1"
                                    value={quantities[it.ingredientId] ?? it.suggestedQty}
                                    onChange={(e) =>
                                      setQuantities({
                                        ...quantities,
                                        [it.ingredientId]: parseFloat(e.target.value || "1"),
                                      })
                                    }
                                    className="w-28 min-h-11 px-3 text-right rounded-lg border border-brand-line-strong bg-brand-surface text-sm font-semibold tabular-nums focus-visible:ring-2 focus-visible:ring-brand-primary outline-none"
                                  />
                                  <span className="text-[11px] text-brand-ink-muted">{it.satuan}</span>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Estimasi Sisa Hari Stok (FR-208) */}
      {activeTab === "estimates" && !loadError && (
        <Card className="border border-brand-line bg-brand-surface overflow-hidden">
          <CardHeader className="p-4 border-b border-brand-line">
            <CardTitle className="text-sm font-semibold text-brand-ink-dark">
              Estimasi Ketahanan Stok Bahan Baku
            </CardTitle>
            <p className="text-xs text-brand-ink-muted mt-0.5">
              Dihitung berdasarkan rata-rata pemakaian pada hari-hari aktif penjualan 7 hari terakhir.
            </p>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-xs text-brand-ink-muted">
                Menghitung perkiraan sisa hari...
              </div>
            ) : estimates.length === 0 ? (
              <div className="p-8 text-center text-xs text-brand-ink-muted">
                Belum ada bahan baku untuk dihitung. Tambahkan bahan dari halaman Stok Bahan Baku.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead className="bg-brand-surface-alt text-brand-ink-muted border-b border-brand-line font-medium">
                    <tr>
                      <th className="py-3 px-4">Bahan Baku</th>
                      <th className="py-3 px-4 text-right">Stok Fisik Saat Ini</th>
                      <th className="py-3 px-4 text-center">Ketahanan Sisa Stok</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-line">
                    {estimates.map((est) => {
                      const isLow =
                        est.estimatedDaysRemaining !== null && est.estimatedDaysRemaining <= 2;
                      return (
                        <tr key={est.ingredientId} className="hover:bg-brand-surface-alt/30">
                          <td className="py-3 px-4 font-semibold text-brand-ink-dark">
                            {est.nama}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-medium text-brand-ink">
                            {est.stokSaatIni} {est.satuan}
                          </td>
                          <td className="py-3 px-4 text-center font-bold tabular-nums">
                            {est.estimatedDaysRemaining !== null ? (
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs ${
                                  isLow
                                    ? "bg-rose-100 text-rose-700 border border-rose-200"
                                    : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                }`}
                              >
                                {est.displayStatus}
                              </span>
                            ) : (
                              <span className="text-brand-ink-muted text-[11px] italic">
                                {est.displayStatus}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {isLow ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
                                <AlertTriangle size={13} />
                                Segera Beli
                              </span>
                            ) : est.hasEnoughData ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                                <CheckCircle2 size={13} />
                                Aman
                              </span>
                            ) : (
                              <span className="text-[11px] text-brand-ink-muted">Menunggu data</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
