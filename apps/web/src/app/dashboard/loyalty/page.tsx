"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Award,
  Settings,
  Gift,
  Send,
  ExternalLink,
  UserX,
  CheckCircle2,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { ErrorState, LoadingState } from "@/components/ui/state-views";

interface LoyaltyProgram {
  minSpend: number;
  stampsForReward: number;
  rewardNote: string;
  isActive: boolean;
}

interface BroadcastCustomer {
  id: string;
  nama: string;
  noHp: string;
  consentAt: string | null;
  waLink: string | null;
}

interface BroadcastMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export default function LoyaltyPage() {
  const [activeTab, setActiveTab] = useState<"program" | "redeem" | "broadcast">("program");

  // Program State
  const [program, setProgram] = useState<LoyaltyProgram>({
    minSpend: 25000,
    stampsForReward: 8,
    rewardNote: "1 Minuman Gratis",
    isActive: true,
  });

  // Redeem State
  const [redeemPhone, setRedeemPhone] = useState("");

  // Broadcast State
  const [promoMessage, setPromoMessage] = useState("");
  const promoMessageRef = useRef(promoMessage);
  useEffect(() => { promoMessageRef.current = promoMessage; }, [promoMessage]);
  const [broadcastList, setBroadcastList] = useState<BroadcastCustomer[]>([]);
  const [broadcastMeta, setBroadcastMeta] = useState<BroadcastMeta>({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isBroadcastLoading, setIsBroadcastLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchProgram = useCallback(async () => {
    try {
      const res = await api.get("/loyalty/program");
      if (res.data) {
        setProgram({
          minSpend: res.data.minSpend,
          stampsForReward: res.data.stampsForReward,
          rewardNote: res.data.rewardNote,
          isActive: res.data.isActive,
        });
      }
    } catch {
      setLoadError("Aturan loyalty gagal dimuat.");
      toast.error("Gagal memuat aturan loyalty");
    }
  }, []);

  const fetchBroadcast = useCallback(
    async (page = 1) => {
      setIsBroadcastLoading(true);
      try {
        const res = await api.get("/loyalty/broadcast/list", {
          params: { page, limit: 20, message: promoMessageRef.current },
        });
        setBroadcastList(res.data?.data || []);
        setBroadcastMeta(
          res.data?.meta || { total: 0, page: 1, limit: 20, totalPages: 1 }
        );
      } catch {
        setLoadError("Daftar pelanggan promo gagal dimuat.");
        toast.error("Gagal memuat daftar siaran promo");
      } finally {
        setIsBroadcastLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    setIsLoading(true);
    Promise.all([fetchProgram(), fetchBroadcast(1)]).finally(() =>
      setIsLoading(false)
    );
  }, [fetchProgram, fetchBroadcast]);

  // Update Program
  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.put("/loyalty/program", program);
      toast.success("Pengaturan loyalty stamp berhasil disimpan");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal menyimpan pengaturan");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Redeem Reward
  const handleRedeemReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!redeemPhone) return;

    setIsSubmitting(true);
    try {
      const res = await api.post("/loyalty/stamps/redeem", {
        customerPhone: redeemPhone,
      });

      toast.success(
        `Berhasil klaim reward: "${res.data.reward}"! Sisa stamp pelanggan: ${res.data.remainingStamps}`
      );
      setRedeemPhone("");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal klaim reward stamp");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Opt-out Customer
  const handleOptOut = async (phone: string, nama: string) => {

    try {
      await api.post("/loyalty/broadcast/opt-out", { customerPhone: phone });
      toast.success(`${nama} telah di-opt-out`);
      fetchBroadcast(broadcastMeta.page);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal memproses opt-out");
    }
  };

  return (
    <div className="workspace space-y-6 pb-12">
      {loadError && <ErrorState message={loadError} onRetry={() => { setLoadError(""); fetchProgram(); fetchBroadcast(1); }} />}
      {isLoading && <LoadingState label="Memuat program loyalty..." />}
      <div className="workspace-header"><div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 flex items-center gap-2">
          <Award className="w-7 h-7 text-indigo-600" />
            Stempel pelanggan & promo WhatsApp
        </h1>
        <p className="text-sm text-neutral-500 mt-1">
            Atur stempel belanja, tukarkan hadiah, dan siapkan pesan untuk pelanggan yang menyetujui promo WhatsApp.
        </p>
      </div></div>

      {/* Tabs */}
      <div className="workspace-tabs flex border-b border-brand-line">
        <button
          onClick={() => setActiveTab("program")}
          aria-pressed={activeTab === "program"}
          className={`py-3 px-6 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === "program"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-neutral-500 hover:text-neutral-800"
          }`}
        >
          <Settings className="w-4 h-4" />
            Aturan stempel
        </button>

        <button
          onClick={() => setActiveTab("redeem")}
          aria-pressed={activeTab === "redeem"}
          className={`py-3 px-6 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === "redeem"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-neutral-500 hover:text-neutral-800"
          }`}
        >
          <Gift className="w-4 h-4" />
            Tukar hadiah
        </button>

        <button
          onClick={() => setActiveTab("broadcast")}
          aria-pressed={activeTab === "broadcast"}
          className={`py-3 px-6 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === "broadcast"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-neutral-500 hover:text-neutral-800"
          }`}
        >
          <Send className="w-4 h-4" />
            Penerima promo ({broadcastMeta.total})
        </button>
      </div>

      {/* TAB 1: PENGATURAN PROGRAM */}
      {activeTab === "program" && !isLoading && !loadError && (
        <Card className="max-w-2xl border-neutral-200 shadow-sm">
          <CardHeader className="border-b border-neutral-100 pb-4">
            <CardTitle className="text-base font-semibold text-neutral-900 flex items-center gap-2">
              <Award className="size-5 text-brand-primary" aria-hidden="true" />
              Konfigurasi Stempel Digital
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSaveProgram} className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg border border-neutral-200">
                <div>
                    <label htmlFor="loyalty-program-enabled" className="font-semibold text-sm text-neutral-800">
                    Status Program Loyalty
                    </label>
                  <p className="text-xs text-neutral-500">
                    Aktifkan pengumpulan stamp otomatis saat kasir menyelesaikan order
                  </p>
                </div>
                <input
                    id="loyalty-program-enabled"
                  type="checkbox"
                  aria-label="Aktifkan program loyalty"
                  checked={program.isActive}
                  onChange={(e) =>
                    setProgram({ ...program, isActive: e.target.checked })
                  }
                  className="w-5 h-5 text-indigo-600 rounded"
                />
              </div>

              <div>
                <label htmlFor="loyalty-spend" className="text-sm font-medium text-brand-ink block mb-1.5">
                  Minimal Belanja per 1 Stempel (Rp)
                </label>
                <Input
                  id="loyalty-spend"
                  required
                  type="number"
                  min="1000"
                  step="1000"
                  value={program.minSpend}
                  onChange={(e) =>
                    setProgram({ ...program, minSpend: parseInt(e.target.value, 10) || 0 })
                  }
                />
                <p className="text-[11px] text-neutral-400 mt-1">
                  Contoh: Jika disetel Rp 25.000, belanja Rp 55.000 mendapatkan 2 stempel.
                </p>
              </div>

              <div>
                <label htmlFor="loyalty-target" className="text-sm font-medium text-brand-ink block mb-1.5">
                  Target Stempel untuk Klaim Hadiah
                </label>
                <Input
                  id="loyalty-target"
                  required
                  type="number"
                  min="1"
                  max="100"
                  value={program.stampsForReward}
                  onChange={(e) =>
                    setProgram({
                      ...program,
                      stampsForReward: parseInt(e.target.value, 10) || 0,
                    })
                  }
                />
              </div>

              <div>
                <label htmlFor="loyalty-reward" className="text-sm font-medium text-brand-ink block mb-1.5">
                    Hadiah yang dapat ditukar
                </label>
                <Input
                  id="loyalty-reward"
                  required
                  placeholder="Contoh: 1 Kopi Susu Aren Gratis"
                  value={program.rewardNote}
                  onChange={(e) =>
                    setProgram({ ...program, rewardNote: e.target.value })
                  }
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting || isLoading}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
              >
                {isSubmitting ? "Menyimpan..." : "Simpan Perubahan Aturan"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* TAB 2: TUKAR REWARD */}
      {activeTab === "redeem" && !isLoading && !loadError && (
        <Card className="max-w-xl border-neutral-200 shadow-sm">
          <CardHeader className="border-b border-neutral-100 pb-4">
            <CardTitle className="text-base font-semibold text-neutral-900 flex items-center gap-2">
              <Gift className="w-5 h-5 text-emerald-600" />
                Tukar stempel pelanggan
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleRedeemReward} className="space-y-4">
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl text-emerald-900 text-xs space-y-1">
                <p className="font-semibold text-sm">Reward Aktif Saat Ini:</p>
                <p>
                  Tukarkan <strong className="font-bold">{program.stampsForReward} Stempel</strong> untuk mendapatkan{" "}
                  <strong className="underline">{program.rewardNote}</strong>.
                </p>
              </div>

              <div>
                <label htmlFor="loyalty-phone" className="text-sm font-medium text-brand-ink block mb-1.5">
                  Nomor HP Pelanggan
                </label>
                <Input
                  id="loyalty-phone"
                  type="tel"
                    autoComplete="tel"
                  required
                  placeholder="Masukkan nomor HP (contoh: 08123456789)"
                  value={redeemPhone}
                  onChange={(e) => setRedeemPhone(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                  className="w-full bg-brand-primary hover:bg-brand-primary-dark text-white font-medium"
              >
                <CheckCircle2 className="w-4 h-4 mr-2" />
                  {isSubmitting ? "Menukarkan hadiah..." : "Tukarkan hadiah"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: BROADCAST PROMO WHATSAPP */}
      {activeTab === "broadcast" && !isLoading && !loadError && (
        <div className="space-y-4">
          <Card className="border-neutral-200 shadow-sm">
            <CardHeader className="border-b border-neutral-100 pb-3">
              <CardTitle className="text-base font-semibold text-neutral-900 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-indigo-600" />
                Draf Pesan Promosi WhatsApp
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 space-y-3">
              <div>
                <label htmlFor="promo-message" className="text-sm font-medium text-brand-ink block mb-1.5">
                  Isi Pesan Promosi:
                </label>
                <textarea
                  id="promo-message"
                  placeholder="Tulis promo yang berlaku di outlet Anda."
                  rows={3}
                  className="w-full p-3 rounded-lg border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={promoMessage}
                  onChange={(e) => setPromoMessage(e.target.value)}
                />
                <p className="text-[11px] text-neutral-400 mt-1">
                  *Tiap link otomatis menyisipkan salam personal: &ldquo;Halo Kak [Nama Pelanggan]!&rdquo;
                </p>
              </div>

              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => fetchBroadcast(1)}
                  disabled={isBroadcastLoading}
                  aria-busy={isBroadcastLoading}
                  className="text-xs text-neutral-700"
                >
                    {isBroadcastLoading ? "Memuat pelanggan..." : "Perbarui tautan WhatsApp"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-neutral-200 shadow-sm">
            <CardHeader className="bg-neutral-50/60 border-b border-neutral-100 py-3 px-4 sm:px-6">
                <div className="flex flex-wrap justify-between items-center gap-3">
                <CardTitle className="text-sm font-semibold text-neutral-900">
                  Daftar Pelanggan Bersedia Menerima Promo (Opt-in: {broadcastMeta.total})
                </CardTitle>
                <span className="text-xs text-neutral-500">
                  Halaman {broadcastMeta.page} dari {broadcastMeta.totalPages || 1}
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
                {isBroadcastLoading ? <LoadingState label="Memuat pelanggan penerima promo..." /> : broadcastList.length === 0 ? (
                <div className="text-center py-12 text-sm text-neutral-500">
                  Belum ada pelanggan yang menyetujui penerimaan pesan promosi (opt-in).
                </div>
              ) : (
                  <div role="region" aria-label="Tabel pelanggan penerima promo WhatsApp" tabIndex={0} className="overflow-x-auto">
                  <table className="data-table">
                    <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 text-left font-medium">
                      <tr>
                        <th className="p-4">Nama Pelanggan</th>
                        <th className="p-4">No. WhatsApp</th>
                        <th className="p-4 text-center">Tanggal Persetujuan</th>
                        <th className="p-4 text-center">Kirim Promo</th>
                          <th className="p-4 text-center">Hentikan promo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {broadcastList.map((c) => (
                        <tr key={c.id} className="hover:bg-neutral-50/50">
                          <td className="p-4 font-semibold text-neutral-900">{c.nama}</td>
                          <td className="p-4 font-mono text-neutral-700">{c.noHp}</td>
                          <td className="p-4 text-center text-xs text-neutral-500">
                            {c.consentAt
                              ? new Date(c.consentAt).toLocaleDateString("id-ID")
                              : "-"}
                          </td>
                          <td className="p-4 text-center">
                            {c.waLink ? (
                              <a
                                href={c.waLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Buka WA
                              </a>
                            ) : (
                              <span className="text-xs text-neutral-400">-</span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <ConfirmAction
                              onConfirm={() => handleOptOut(c.noHp, c.nama)}
                              confirmTitle="Hentikan promo pelanggan?"
                              description={`${c.nama} tidak akan lagi masuk daftar penerima siaran promo WhatsApp.`}
                              confirmLabel="Hentikan promo"
                              className="text-neutral-400 hover:text-rose-600 transition-colors p-1"
                              title="Opt-Out Pelanggan"
                              aria-label={`Hentikan promo untuk ${c.nama}`}
                            >
                              <UserX className="w-4 h-4" aria-hidden="true" />
                            </ConfirmAction>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination controls */}
              {broadcastMeta.totalPages > 1 && (
                <div className="flex justify-between items-center p-4 border-t border-neutral-100">
                  <Button
                    size="sm"
                    variant="outline"
                      disabled={isBroadcastLoading || broadcastMeta.page <= 1}
                    onClick={() => fetchBroadcast(broadcastMeta.page - 1)}
                  >
                    Sebelumnya
                  </Button>
                  <span className="text-xs text-neutral-500">
                    Halaman {broadcastMeta.page} / {broadcastMeta.totalPages}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                      disabled={isBroadcastLoading || broadcastMeta.page >= broadcastMeta.totalPages}
                    onClick={() => fetchBroadcast(broadcastMeta.page + 1)}
                  >
                    Selanjutnya
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
