"use client";

import { useState, useEffect } from "react";
import {
  ClipboardCheck,
  Play,
  Save,
  CheckCircle2,
  AlertTriangle,
  Search,
  Package,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { ErrorState, LoadingState } from "@/components/ui/state-views";

interface Ingredient {
  id: string;
  nama: string;
  satuan: string;
  stok_saat_ini: number;
}

interface DiscrepancyItem {
  ingredientId: string;
  nama: string;
  systemQty: number;
  physicalQty: number;
  delta: number;
}

interface ConfirmResult {
  status: string;
  id: string;
  warningConcurrentOrders?: boolean;
  concurrentOrdersCount?: number;
  discrepancies: DiscrepancyItem[];
}

export default function StockOpnamePage() {
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sessionStartTime, setSessionStartTime] = useState<string | null>(null);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [syncStatus, setSyncStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmResult, setConfirmResult] = useState<ConfirmResult | null>(null);

  // Load active session from localStorage on mount
  useEffect(() => {
    const savedSession = localStorage.getItem("active_opname_session");
    if (savedSession) {
      try {
        const parsed = JSON.parse(savedSession);
        setActiveSessionId(parsed.id);
        setSessionStartTime(parsed.startTime);
        setCounts(parsed.counts || {});
      } catch {
        localStorage.removeItem("active_opname_session");
      }
    }
    fetchIngredients();
  }, []);

  useEffect(() => {
    const syncDraft = async () => {
      if (!navigator.onLine) { setSyncStatus("Offline. Hitungan tetap tersimpan di perangkat ini."); return; }
      const saved = localStorage.getItem("active_opname_session");
      if (!saved) return;
      try {
        const draft: { id: string; counts: Record<string, number> } = JSON.parse(saved);
        setSyncStatus("Menyinkronkan draft...");
        await api.post(`/inventory/stock-opname/sessions/${draft.id}/items`, {
          items: Object.entries(draft.counts).map(([ingredientId, physicalQty]) => ({ ingredientId, physicalQty })),
        });
        setSyncStatus("Draft berhasil disinkronkan ke server.");
      } catch {
        setSyncStatus("Draft tersimpan di perangkat. Sinkronisasi belum berhasil, gunakan Simpan Draft untuk mencoba lagi.");
      }
    };
    const markOffline = () => setSyncStatus("Offline. Hitungan tetap tersimpan di perangkat ini.");
    window.addEventListener("online", syncDraft);
    window.addEventListener("offline", markOffline);
    return () => {
      window.removeEventListener("online", syncDraft);
      window.removeEventListener("offline", markOffline);
    };
  }, []);

  const fetchIngredients = async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/ingredients");
      setIngredients(res.data || []);
    } catch {
      setLoadError("Daftar bahan untuk opname gagal dimuat.");
      toast.error("Gagal memuat daftar bahan");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartSession = async () => {
    setIsSubmitting(true);
    try {
      const res = await api.post("/inventory/stock-opname/sessions");
      const session = res.data;
      const initialCounts: Record<string, number> = {};
      ingredients.forEach((ing) => {
        initialCounts[ing.id] = Number(ing.stok_saat_ini);
      });

      const sessionData = {
        id: session.id,
        startTime: session.startedAt || new Date().toISOString(),
        counts: initialCounts,
      };

      localStorage.setItem("active_opname_session", JSON.stringify(sessionData));
      setActiveSessionId(session.id);
      setSessionStartTime(sessionData.startTime);
      setCounts(initialCounts);
      setConfirmResult(null);
      toast.success("Sesi opname baru berhasil dimulai");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal memulai sesi opname");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCountChange = (ingredientId: string, val: number) => {
    const nextCounts = { ...counts, [ingredientId]: Math.max(0, val) };
    setCounts(nextCounts);
    setSyncStatus("Perubahan tersimpan di perangkat ini.");
    if (activeSessionId) {
      localStorage.setItem(
        "active_opname_session",
        JSON.stringify({
          id: activeSessionId,
          startTime: sessionStartTime,
          counts: nextCounts,
        })
      );
    }
  };

  const handleSaveDraft = async () => {
    if (!activeSessionId) return;
    setIsSubmitting(true);
    try {
      const items = Object.entries(counts).map(([ingredientId, physicalQty]) => ({
        ingredientId,
        physicalQty,
      }));

      await api.post(`/inventory/stock-opname/sessions/${activeSessionId}/items`, {
        items,
      });

      toast.success("Draft hitungan opname tersimpan ke server");
      setSyncStatus("Draft tersimpan di server.");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal menyimpan draft opname");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmOpname = async () => {
    if (!activeSessionId) return;

    setIsSubmitting(true);
    try {
      // Pastikan item draft terakhir sudah terkirim ke server sebelum confirm
      const items = Object.entries(counts).map(([ingredientId, physicalQty]) => ({
        ingredientId,
        physicalQty,
      }));
      await api.post(`/inventory/stock-opname/sessions/${activeSessionId}/items`, {
        items,
      });

      const res = await api.post(
        `/inventory/stock-opname/sessions/${activeSessionId}/confirm`
      );

      setConfirmResult(res.data);
      localStorage.removeItem("active_opname_session");
      setActiveSessionId(null);
      setSessionStartTime(null);
      toast.success("Stok opname berhasil dikonfirmasi dan stok disinkronkan!");
      fetchIngredients();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal mengonfirmasi opname");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredIngredients = ingredients.filter((ing) =>
    ing.nama.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="workspace space-y-6 pb-12">
      {loadError && <ErrorState message={loadError} onRetry={fetchIngredients} />}
      {isLoading && <LoadingState label="Memuat bahan untuk opname..." />}
      {syncStatus && <p role="status" className="rounded-lg border border-brand-line bg-brand-surface-alt p-4 text-sm text-brand-ink">{syncStatus}</p>}
      <div className="workspace-header">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 flex items-center gap-2">
            <ClipboardCheck className="w-7 h-7 text-indigo-600" />
            Hitung Stok Fisik
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Catat jumlah bahan yang ada di gudang, lalu sesuaikan selisih dengan stok sistem.
          </p>
        </div>

        {!activeSessionId && (
          <Button
            onClick={handleStartSession}
            disabled={isSubmitting || isLoading || !!loadError || ingredients.length === 0}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
          >
            <Play className="w-4 h-4 mr-2" />
            Mulai Sesi Opname Baru
          </Button>
        )}
      </div>

      {/* Confirmation Result Banner */}
      {confirmResult && (
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardHeader>
            <CardTitle className="text-emerald-800 flex items-center gap-2 text-lg">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Sesi Opname Selesai Dikonfirmasi
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {confirmResult.warningConcurrentOrders && (
              <div className="flex items-start gap-3 p-3 bg-amber-100 border border-amber-300 rounded-lg text-amber-900 text-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Peringatan Transaksi Penjualan Bersamaan</p>
                  <p>
                    Ada {confirmResult.concurrentOrdersCount} order penjualan yang diproses kasir selama sesi opname ini berlangsung. Harap periksa kembali apakah ada bahan yang baru terpakai.
                  </p>
                </div>
              </div>
            )}

            <div>
              <p className="text-sm font-semibold text-neutral-700 mb-2">
                Rekonsiliasi Selisih ({confirmResult.discrepancies.length} item berselisih):
              </p>
              {confirmResult.discrepancies.length === 0 ? (
                <p className="text-sm text-neutral-500 italic">
                  Hitungan fisik sesuai dengan stok sistem. Tidak ada penyesuaian stok.
                </p>
              ) : (
                <div className="border border-brand-line rounded-lg overflow-x-auto bg-brand-surface">
                  <table className="data-table">
                    <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 text-left">
                      <tr>
                        <th className="p-3">Nama Bahan</th>
                        <th className="p-3 text-right">Stok Sistem</th>
                        <th className="p-3 text-right">Fisik Aktual</th>
                        <th className="p-3 text-right">Selisih (Delta)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {confirmResult.discrepancies.map((d) => (
                        <tr key={d.ingredientId}>
                          <td className="p-3 font-medium text-neutral-800">{d.nama}</td>
                          <td className="p-3 text-right tabular-nums text-neutral-600">
                            {d.systemQty}
                          </td>
                          <td className="p-3 text-right tabular-nums font-medium text-neutral-900">
                            {d.physicalQty}
                          </td>
                          <td
                            className={`p-3 text-right tabular-nums font-semibold ${
                              d.delta < 0 ? "text-rose-600" : "text-emerald-600"
                            }`}
                          >
                            {d.delta > 0 ? `+${d.delta}` : d.delta}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Session Card */}
      {activeSessionId ? (
        <Card className="border-indigo-200 shadow-sm">
          <CardHeader className="bg-indigo-50/50 border-b border-indigo-100 pb-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="size-5 shrink-0 text-brand-primary" aria-hidden="true" />
                  <CardTitle className="text-indigo-900 text-base font-semibold">
                    Sesi Opname Aktif (ID: #{activeSessionId.slice(-6)})
                  </CardTitle>
                </div>
                <p className="text-xs text-neutral-500 mt-1">
                  Dimulai pada: {sessionStartTime ? new Date(sessionStartTime).toLocaleTimeString("id-ID") : "-"} WIB.
                  Draft otomatis disimpan di penyimpanan lokal browser ini.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSaveDraft}
                  disabled={isSubmitting}
                  className="text-neutral-700"
                >
                  <Save className="w-4 h-4 mr-1.5" />
                  Simpan Draft
                </Button>
                <ConfirmAction
                  onConfirm={handleConfirmOpname}
                  confirmTitle="Selesaikan stok opname?"
                  description="Stok sistem akan disesuaikan dengan hitungan fisik yang Anda isi. Pastikan jumlah sudah benar, termasuk bahan yang dipakai selama sesi berjalan."
                  confirmLabel="Selesaikan dan rekonsiliasi"
                  confirmVariant="primary"
                  disabled={isSubmitting || isLoading || !!loadError}
                  className={buttonVariants({ size: "sm" })}
                >
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                  Selesai & Rekonsiliasi
                </ConfirmAction>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 space-y-4">
            <div className="relative">
              <label htmlFor="opname-search" className="mb-1.5 block text-sm font-medium text-brand-ink-dark">Cari bahan yang dihitung</label>
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 bottom-3.5" aria-hidden="true" />
              <Input
                id="opname-search"
                type="search"
                aria-label="Cari bahan untuk dihitung"
                placeholder="Cari bahan baku untuk dihitung..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="space-y-3">
              {!isLoading && !loadError && filteredIngredients.length === 0 && (
                <p className="rounded-lg border border-brand-line p-4 text-sm text-brand-ink-muted">Tidak ada bahan yang cocok. Ubah pencarian untuk melanjutkan hitungan.</p>
              )}
              {filteredIngredients.map((ing) => {
                const sysQty = Number(ing.stok_saat_ini);
                const physQty = counts[ing.id] ?? sysQty;
                const diff = physQty - sysQty;

                return (
                  <div
                    key={ing.id}
                    className="p-3 sm:p-4 rounded-xl border border-neutral-200 bg-white hover:border-neutral-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <h3 className="font-semibold text-brand-ink-dark">{ing.nama}</h3>
                      <p className="text-xs text-neutral-500">
                        Stok di Sistem:{" "}
                        <span className="tabular-nums font-medium text-neutral-700">
                          {sysQty} {ing.satuan}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-3 sm:justify-end">
                      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:flex-initial">
                        <label htmlFor={`physical-${ing.id}`} className="text-sm text-brand-ink-muted font-medium">
                          Fisik ({ing.satuan}):
                        </label>
                        <Input
                          id={`physical-${ing.id}`}
                          aria-label={`Stok fisik ${ing.nama} dalam ${ing.satuan}`}
                          type="number"
                          min="0"
                          step="any"
                          value={physQty}
                          onChange={(e) =>
                            handleCountChange(ing.id, parseFloat(e.target.value) || 0)
                          }
                          className="w-28 text-right font-semibold text-neutral-900 tabular-nums"
                        />
                      </div>

                      <div className="min-w-16 pb-3 text-right" aria-live="polite">
                        {diff !== 0 ? (
                          <span
                            className={`text-xs tabular-nums font-semibold px-2 py-1 rounded-md ${
                              diff < 0
                                ? "bg-rose-100 text-rose-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {diff > 0 ? `+${diff}` : diff}
                          </span>
                        ) : (
                          <span className="text-xs text-neutral-400">Cocok</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="text-center py-12 border-dashed border-2">
          <CardContent className="space-y-4">
            <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mx-auto text-neutral-400">
              <Package className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-semibold text-neutral-800 text-lg">
                Tidak ada sesi opname yang sedang aktif
              </h3>
              <p className="text-sm text-neutral-500 max-w-md mx-auto mt-1">
                Mulai sesi untuk mencatat jumlah bahan di gudang. Draf hitungan tersimpan pada browser yang Anda gunakan.
              </p>
            </div>
            <Button
              onClick={handleStartSession}
              disabled={isSubmitting || isLoading || !!loadError || ingredients.length === 0}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
            >
              <Play className="w-4 h-4 mr-2" />
              Mulai Sesi Opname Sekarang
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
