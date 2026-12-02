"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Share2,
  Calendar,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { ErrorState, LoadingState, EmptyState } from "@/components/ui/state-views";
import { formatDateInput } from "@/lib/format";

type ChannelType = "GOFOOD" | "GRABFOOD" | "SHOPEEFOOD";

interface ChannelConfig {
  id?: string;
  channel: ChannelType;
  commissionBps: number;
  isActive: boolean;
}

interface ChannelReport {
  channel: string;
  omzet: number;
  komisi: number;
  hpp: number;
  labaBersih: number;
  jumlahOrder: number;
}

interface MenuItem {
  id: string;
  nama: string;
  harga_jual: number;
  category?: { nama_kategori: string };
}


export default function ChannelsPage() {
  const [activeTab, setActiveTab] = useState<"report" | "config" | "prices">("report");

  // Filter dates
  const today = formatDateInput(new Date());
  const firstDayOfMonth = formatDateInput(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);

  // Data states
  const [reports, setReports] = useState<ChannelReport[]>([]);
  const [configs, setConfigs] = useState<Record<ChannelType, ChannelConfig>>({
    GOFOOD: { channel: "GOFOOD", commissionBps: 2000, isActive: true },
    GRABFOOD: { channel: "GRABFOOD", commissionBps: 2000, isActive: true },
    SHOPEEFOOD: { channel: "SHOPEEFOOD", commissionBps: 2000, isActive: true },
  });
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [channelPrices, setChannelPrices] = useState<Record<string, number>>({});
  const [selectedChannelForPrices, setSelectedChannelForPrices] = useState<ChannelType>("GOFOOD");

  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [configError, setConfigError] = useState("");
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savingPriceId, setSavingPriceId] = useState<string | null>(null);

  // Load report
  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const res = await api.get(`/channels/report?startDate=${startDate}&endDate=${endDate}`);
      setReports(res.data);
    } catch {
      setLoadError("Laporan channel gagal dimuat.");
      toast.error("Gagal memuat laporan per channel");
    } finally {
      setIsLoading(false);
    }
  }, [startDate, endDate]);

  // Load configs
  const fetchConfigs = async () => {
    setIsLoadingConfig(true);
    setConfigError("");
    try {
      const res = await api.get("/channels");
      const map: Record<ChannelType, ChannelConfig> = {
        GOFOOD: { channel: "GOFOOD", commissionBps: 2000, isActive: true },
        GRABFOOD: { channel: "GRABFOOD", commissionBps: 2000, isActive: true },
        SHOPEEFOOD: { channel: "SHOPEEFOOD", commissionBps: 2000, isActive: true },
      };
      for (const item of res.data) {
        if (item.channel in map) {
          map[item.channel as ChannelType] = item;
        }
      }
      setConfigs(map);
    } catch {
      setConfigError("Pengaturan komisi gagal dimuat. Coba lagi sebelum mengubahnya.");
      toast.error("Gagal memuat konfigurasi channel");
    } finally {
      setIsLoadingConfig(false);
    }
  };

  // Load menus & prices for selected channel
  const fetchMenusAndPrices = useCallback(async () => {
    setLoadError("");
    setIsLoading(true);
    try {
      const [menuRes, priceRes] = await Promise.all([
        api.get("/menu-items"),
        api.get(`/channels/${selectedChannelForPrices}/prices`),
      ]);
      setMenus(menuRes.data || []);

      const priceMap: Record<string, number> = {};
      for (const p of priceRes.data || []) {
        priceMap[p.menuItemId] = p.price;
      }
      setChannelPrices(priceMap);
    } catch {
      setLoadError("Harga menu per channel gagal dimuat.");
      toast.error("Gagal memuat daftar harga channel");
    } finally {
      setIsLoading(false);
    }
  }, [selectedChannelForPrices]);

  useEffect(() => {
    fetchConfigs();
  }, []);

  useEffect(() => {
    if (activeTab === "report") {
      fetchReport();
    } else if (activeTab === "prices") {
      fetchMenusAndPrices();
    }
  }, [activeTab, fetchReport, fetchMenusAndPrices]);

  const handleSaveConfig = async (channel: ChannelType) => {
    setIsSaving(true);
    try {
      const cfg = configs[channel];
      await api.put("/channels/config", {
        channel: cfg.channel,
        commissionBps: Number(cfg.commissionBps),
        isActive: cfg.isActive,
      });
      toast.success(`Konfigurasi ${channel} berhasil disimpan`);
      fetchConfigs();
    } catch {
      toast.error(`Gagal menyimpan konfigurasi ${channel}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePrice = async (menuItemId: string, price: number) => {
    if (savingPriceId) return;
    if (!Number.isSafeInteger(Number(price)) || Number(price) < 0) {
      toast.error("Masukkan harga Rupiah berupa angka bulat, minimal 0.");
      return;
    }
    setSavingPriceId(menuItemId);
    try {
      await api.put("/channels/prices", {
        channel: selectedChannelForPrices,
        menuItemId,
        price: Number(price),
      });
      toast.success("Harga khusus berhasil diperbarui!");
    } catch {
      toast.error("Gagal memperbarui harga channel");
    } finally {
      setSavingPriceId(null);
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
      {loadError && <ErrorState message={loadError} onRetry={activeTab === "prices" ? fetchMenusAndPrices : fetchReport} />}
      {/* Page Title */}
      <div className="workspace-header">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark">
            Penjualan per channel
          </h1>
          <p className="text-xs text-brand-ink-muted mt-1">
              Atur komisi dan harga per platform, lalu bandingkan omzet, HPP, dan laba setiap channel.
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="workspace-tabs flex border-b border-brand-line gap-2">
        <button
          onClick={() => setActiveTab("report")}
          aria-pressed={activeTab === "report"}
          className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "report"
              ? "border-brand-primary text-brand-primary"
              : "border-transparent text-brand-ink-muted hover:text-brand-ink"
          }`}
        >
            Laporan per channel
        </button>
        <button
          onClick={() => setActiveTab("config")}
          aria-pressed={activeTab === "config"}
          className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "config"
              ? "border-brand-primary text-brand-primary"
              : "border-transparent text-brand-ink-muted hover:text-brand-ink"
          }`}
        >
          Pengaturan komisi
        </button>
        <button
          onClick={() => setActiveTab("prices")}
          aria-pressed={activeTab === "prices"}
          className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "prices"
              ? "border-brand-primary text-brand-primary"
              : "border-transparent text-brand-ink-muted hover:text-brand-ink"
          }`}
        >
            Harga per channel
        </button>
      </div>

      {/* TAB 1: Laporan Profit Per Channel */}
      {activeTab === "report" && (
        <div className="space-y-6">
          {/* Date Filter */}
          <div className="flex flex-wrap items-center gap-3 bg-brand-surface p-4 rounded-xl border border-brand-line">
            <div className="flex items-center gap-2 text-xs text-brand-ink-muted">
              <Calendar size={15} />
              <span>Periode:</span>
            </div>
            <input
              type="date"
              aria-label="Tanggal awal laporan channel"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-9 px-3 rounded-md border border-brand-line bg-brand-surface text-xs text-brand-ink-dark focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none"
            />
            <span className="text-xs text-brand-ink-muted">s/d</span>
            <input
              type="date"
              aria-label="Tanggal akhir laporan channel"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-9 px-3 rounded-md border border-brand-line bg-brand-surface text-xs text-brand-ink-dark focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none"
            />
            <Button
              onClick={fetchReport}
              variant="outline"
              className="h-9 px-3 text-xs ml-auto"
            >
                Muat ulang laporan
            </Button>
          </div>

          {/* KPI Summary per Channel */}
          {isLoading ? <LoadingState label="Memuat laporan channel..." /> : loadError ? null : reports.length === 0 ? (
            <Card className="p-12 text-center border border-brand-line bg-brand-surface">
              <Share2 size={36} className="mx-auto text-brand-ink-muted opacity-40 mb-2" />
              <p className="text-sm font-medium text-brand-ink-dark">Belum ada data pesanan online</p>
              <p className="text-xs text-brand-ink-muted mt-1">
                Lakukan transaksi POS dengan memilih channel GoFood, GrabFood, atau ShopeeFood.
              </p>
            </Card>
          ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {reports.map((item) => (
                <Card key={item.channel} className="p-5 border border-brand-line bg-brand-surface">
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-bold text-sm text-brand-ink-dark px-2.5 py-1 rounded-md bg-brand-surface-alt border border-brand-line">
                      {item.channel}
                    </span>
                    <span className="text-xs text-brand-ink-muted">
                      {item.jumlahOrder} Pesanan
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-brand-line">
                      <span className="text-brand-ink-muted">Omzet Kotor:</span>
                      <span className="font-semibold text-brand-ink-dark tabular-nums">
                        {formatRupiah(item.omzet)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-brand-line">
                      <span className="text-brand-ink-muted">Potongan Komisi:</span>
                      <span className="font-semibold text-rose-600 tabular-nums">
                        − {formatRupiah(item.komisi)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-brand-line">
                      <span className="text-brand-ink-muted">Estimasi HPP:</span>
                      <span className="font-semibold text-amber-600 tabular-nums">
                        − {formatRupiah(item.hpp)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2">
                      <span className="font-bold text-brand-ink-dark">Laba Bersih:</span>
                      <span
                        className={`font-bold tabular-nums ${
                          item.labaBersih >= 0 ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {formatRupiah(item.labaBersih)}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Konfigurasi Komisi & Integrasi (FR-204 Skenario 1) */}
      {activeTab === "config" && configError && <ErrorState message={configError} onRetry={fetchConfigs} />}
      {activeTab === "config" && isLoadingConfig && <LoadingState label="Memuat pengaturan komisi..." />}
      {activeTab === "config" && !configError && !isLoadingConfig && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {(["GOFOOD", "GRABFOOD", "SHOPEEFOOD"] as ChannelType[]).map((ch) => {
            const cfg = configs[ch];
            return (
              <Card key={ch} className="p-5 border border-brand-line bg-brand-surface space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-brand-ink-dark">{ch}</h3>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfg.isActive}
                      onChange={(e) =>
                        setConfigs({
                          ...configs,
                          [ch]: { ...cfg, isActive: e.target.checked },
                        })
                      }
                      className="size-4 text-brand-primary rounded"
                    />
                    <span className="text-xs text-brand-ink-muted">
                      {cfg.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </label>
                </div>

                <p className="text-xs text-brand-ink-muted">
                  Potongan komisi otomatis dihitung setiap transaksi channel ini dipilih di kasir POS.
                </p>

                <div>
                    <label htmlFor={`commission-${ch}`} className="block text-sm font-medium text-brand-ink mb-1.5">
                    Tarif Komisi Platform (%)
                  </label>
                  <div className="relative">
                    <Input
                        id={`commission-${ch}`}
                      type="number"
                      step="0.1"
                      min="0"
                      max="50"
                      value={cfg.commissionBps / 100}
                      aria-label={`Komisi ${ch} dalam persen`}
                      onChange={(e) =>
                        setConfigs({
                          ...configs,
                          [ch]: {
                            ...cfg,
                            commissionBps: Math.round(parseFloat(e.target.value || "0") * 100),
                          },
                        })
                      }
                      className="h-10 text-xs pr-8"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-brand-ink-muted">%</span>
                  </div>
                  <span className="text-[11px] text-brand-ink-muted mt-1 block">
                      Sesuaikan dengan tarif komisi pada perjanjian platform Anda.
                  </span>
                </div>

                <Button
                  onClick={() => handleSaveConfig(ch)}
                  disabled={isSaving}
                  className="w-full h-9 text-xs bg-brand-primary text-white hover:bg-brand-primary-dark"
                >
                  <Save size={14} className="mr-1.5" />
                  Simpan Pengaturan {ch}
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {/* TAB 3: Harga Menu Khusus Channel (FR-204 Skenario 2) */}
      {activeTab === "prices" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-brand-surface p-4 rounded-xl border border-brand-line">
            <div>
              <span className="text-xs font-semibold text-brand-ink-dark">
                Pilih Platform Online:
              </span>
              <p className="text-[11px] text-brand-ink-muted">
                Atur harga jual berbeda untuk menutupi potongan komisi aplikasi.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(["GOFOOD", "GRABFOOD", "SHOPEEFOOD"] as ChannelType[]).map((ch) => (
                <button
                  key={ch}
                  onClick={() => setSelectedChannelForPrices(ch)}
                  disabled={!!savingPriceId}
                  aria-pressed={selectedChannelForPrices === ch}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    selectedChannelForPrices === ch
                      ? "bg-brand-primary text-white border-brand-primary"
                      : "bg-brand-surface text-brand-ink border-brand-line hover:bg-brand-surface-alt"
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <Card className="border border-brand-line bg-brand-surface overflow-hidden">
            <CardHeader className="p-4 border-b border-brand-line">
              <CardTitle className="text-sm font-semibold text-brand-ink-dark">
                Harga menu untuk {selectedChannelForPrices}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? <LoadingState label="Memuat harga menu channel..." /> : loadError ? (
                <p className="p-5 text-sm text-brand-ink-muted">Harga belum dapat dimuat. Gunakan Coba lagi untuk melanjutkan.</p>
              ) : menus.length === 0 ? (
                <EmptyState icon={<Share2 size={24} aria-hidden="true" />} title="Belum ada menu untuk diatur" description="Tambahkan menu di katalog terlebih dahulu, lalu atur harga khusus untuk tiap channel." />
                ) : <div role="region" aria-label="Tabel harga khusus menu per channel" tabIndex={0} className="overflow-x-auto">
                <table className="data-table">
                  <caption className="sr-only">Harga khusus menu per channel</caption>
                  <thead className="bg-brand-surface-alt text-brand-ink-muted border-b border-brand-line font-medium">
                    <tr>
                      <th className="py-3 px-4">Nama Menu</th>
                      <th className="py-3 px-4">Kategori</th>
                      <th className="py-3 px-4 text-right">Harga normal</th>
                      <th className="py-3 px-4 text-right">Harga Khusus {selectedChannelForPrices}</th>
                      <th className="py-3 px-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-line">
                    {menus.map((item) => {
                      const currentPrice = channelPrices[item.id] ?? item.harga_jual;
                      return (
                        <tr key={item.id} className="hover:bg-brand-surface-alt/40 transition-colors">
                          <td className="py-3 px-4 font-medium text-brand-ink-dark">{item.nama}</td>
                          <td className="py-3 px-4 text-brand-ink-muted">
                            {item.category?.nama_kategori || "-"}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-brand-ink">
                            {formatRupiah(item.harga_jual)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <input
                              id={`channel-price-${item.id}`}
                              type="number"
                              min="0"
                              step="1"
                              disabled={!!savingPriceId}
                              aria-label={`Harga ${item.nama} untuk ${selectedChannelForPrices}`}
                              value={currentPrice}
                              onChange={(e) =>
                                setChannelPrices({
                                  ...channelPrices,
                                  [item.id]: parseInt(e.target.value || "0", 10),
                                })
                              }
                              className="w-32 h-8 px-2 text-right rounded border border-brand-line bg-brand-surface text-xs font-semibold tabular-nums focus:border-brand-primary outline-none"
                            />
                          </td>
                          <td className="py-3 px-4 text-center">
                            <Button
                              onClick={() => handleSavePrice(item.id, currentPrice)}
                              variant="outline"
                              disabled={!!savingPriceId}
                              aria-busy={savingPriceId === item.id}
                              aria-label={`Simpan harga ${item.nama}`}
                              className="h-8 px-3 text-[11px]"
                            >
                              {savingPriceId === item.id ? "Menyimpan..." : "Simpan"}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
