"use client";

import { useState, useEffect, useCallback } from "react";
import {
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  ArrowUpRight,
  HelpCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { ErrorState, LoadingState } from "@/components/ui/state-views";

interface MarginAlert {
  menuItemId: string;
  nama: string;
  hargaJual: number;
  hpp: number;
  targetMarginBps: number;
  currentMarginBps: number;
  suggestedPrice: number;
  isMarginDown: boolean;
  marginGapBps: number;
}

interface IncompleteHppMenu {
  menuItemId: string;
  nama: string;
  missingIngredients: string[];
}

export default function MarginsPage() {
  const [alerts, setAlerts] = useState<MarginAlert[]>([]);
  const [incompleteHpp, setIncompleteHpp] = useState<IncompleteHppMenu[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isApplying, setIsApplying] = useState<string | null>(null);

  const fetchMarginAlerts = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/margins/alerts");
      setAlerts(res.data?.alerts || []);
      setIncompleteHpp(res.data?.incompleteHppMenus || []);
    } catch {
      setLoadError("Margin menu gagal dimuat. Harga tidak diubah.");
      toast.error("Gagal memuat alert margin");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMarginAlerts();
  }, [fetchMarginAlerts]);

  const handleApplyPrice = async (item: MarginAlert) => {
    setIsApplying(item.menuItemId);
    try {
      await api.post("/margins/apply-price", {
        menuItemId: item.menuItemId,
        newPrice: item.suggestedPrice,
        reason: `Penerapan otomatis rekomendasi margin target (${item.targetMarginBps / 100}%)`,
      });

      toast.success(
        `Harga ${item.nama} diperbarui menjadi Rp ${item.suggestedPrice.toLocaleString("id-ID")}`
      );
      fetchMarginAlerts();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal memperbarui harga");
    } finally {
      setIsApplying(null);
    }
  };

  return (
    <div className="workspace space-y-6 pb-12">
      {loadError && <ErrorState message={loadError} onRetry={fetchMarginAlerts} />}
      <div className="workspace-header">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 flex items-center gap-2">
            <TrendingDown className="w-7 h-7 text-amber-600" />
              Margin menu & saran harga
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
              Tinjau menu di bawah target margin dan bandingkan harga jual sebelum menerapkan penyesuaian.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={fetchMarginAlerts}
          disabled={isLoading}
          className="text-neutral-700"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
          Segarkan Data
        </Button>
      </div>

      {/* Summary Cards */}
      {!isLoading && !loadError && <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="border-amber-200 bg-amber-50/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-amber-800 font-semibold uppercase tracking-wider">
                Menu Margin di Bawah Target
              </p>
              <p className="text-2xl font-semibold text-brand-ink-dark mt-1 tabular-nums">
                {alerts.length} Menu
              </p>
              <p className="text-xs text-amber-700 mt-1">
                Margin aktual lebih rendah dari target minimum yang ditentukan
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-neutral-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-500 font-semibold uppercase tracking-wider">
                HPP Belum Lengkap
              </p>
              <p className="text-2xl font-semibold text-brand-ink-dark mt-1 tabular-nums">
                {incompleteHpp.length} Menu
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Memiliki bahan resep yang belum dicatat harga beli terakhirnya
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-500">
              <HelpCircle className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>}

      {/* Margin Alerts List */}
      <Card>
        <CardHeader className="border-b border-neutral-100 pb-4">
          <CardTitle className="text-base font-semibold text-neutral-900 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-indigo-600" />
            Daftar Menu Membutuhkan Penyesuaian Harga
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? <LoadingState label="Memeriksa margin menu..." /> : loadError ? <p className="p-5 text-sm text-brand-ink-muted">Kondisi margin belum dapat dipastikan.</p> : alerts.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
                <h2 className="font-semibold text-neutral-800">Tidak ada menu di bawah target margin</h2>
              <p className="text-sm text-neutral-500 mt-1">
                Tidak ada menu aktif yang marginnya berada di bawah target minimum.
              </p>
            </div>
          ) : (
              <div role="region" aria-label="Tabel perbandingan margin dan saran harga menu" tabIndex={0} className="overflow-x-auto">
              <table className="data-table">
                  <caption className="sr-only">HPP, harga saat ini, target margin, dan saran harga jual per menu</caption>
                <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 text-left font-medium">
                  <tr>
                    <th className="p-4">Menu</th>
                    <th className="p-4 text-right">HPP</th>
                    <th className="p-4 text-right">Harga Saat Ini</th>
                    <th className="p-4 text-center">Margin vs Target</th>
                    <th className="p-4 text-right">Saran Harga Jual</th>
                    <th className="p-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {alerts.map((item) => {
                    const currentPct = (item.currentMarginBps / 100).toFixed(1);
                    const targetPct = (item.targetMarginBps / 100).toFixed(0);

                    return (
                      <tr key={item.menuItemId} className="hover:bg-neutral-50/50">
                        <td className="p-4 font-semibold text-neutral-900">{item.nama}</td>
                        <td className="p-4 text-right tabular-nums text-neutral-600">
                          Rp {item.hpp.toLocaleString("id-ID")}
                        </td>
                        <td className="p-4 text-right tabular-nums text-neutral-700">
                          Rp {item.hargaJual.toLocaleString("id-ID")}
                        </td>
                        <td className="p-4 text-center">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            <span>{currentPct}%</span>
                            <span className="text-neutral-400">/</span>
                            <span className="text-neutral-600">{targetPct}%</span>
                          </div>
                        </td>
                        <td className="p-4 text-right">
                          <span className="tabular-nums font-semibold text-brand-ink-dark text-base">
                            Rp {item.suggestedPrice.toLocaleString("id-ID")}
                          </span>
                          <span className="block text-xs text-neutral-400">
                            (Kelipatan Rp 500)
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <Button
                            size="sm"
                            onClick={() => handleApplyPrice(item)}
                            disabled={isApplying === item.menuItemId}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5 mr-1" />
                            {isApplying === item.menuItemId ? "Menerapkan..." : "Terapkan"}
                          </Button>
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

      {/* Incomplete HPP Section */}
      {incompleteHpp.length > 0 && (
        <Card className="border-neutral-200">
          <CardHeader className="bg-neutral-50/50 border-b border-neutral-100 pb-3">
            <CardTitle className="text-sm font-semibold text-neutral-800 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-neutral-500" />
              Menu dengan HPP Belum Lengkap ({incompleteHpp.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <p className="text-xs text-neutral-500 mb-3">
              Menu berikut belum dapat dihitung marginnya karena ada bahan baku pada resep yang belum memiliki harga beli terakhir:
            </p>
            <div className="space-y-2">
              {incompleteHpp.map((item) => (
                <div
                  key={item.menuItemId}
                  className="p-3 rounded-lg border border-neutral-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <span className="font-medium text-neutral-800 text-sm">{item.nama}</span>
                  <div className="text-xs text-neutral-500">
                    Bahan belum ada harga:{" "}
                    <span className="text-rose-600 font-medium">
                      {item.missingIngredients.join(", ")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
