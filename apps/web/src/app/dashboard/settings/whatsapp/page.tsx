"use client";

import { useState, useEffect } from "react";
import {
  MessageSquare,
  Clock,
  Phone,
  Save,
  CheckCircle2,
  XCircle,
  History,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { ErrorState, LoadingState } from "@/components/ui/state-views";


interface WhatsAppMessageLog {
  id: string;
  toPhone: string;
  type: string;
  status: string;
  body: string;
  createdAt: string;
}

export default function WhatsAppSettingsPage() {
  const [enabled, setEnabled] = useState(false);
  const [hour, setHour] = useState(22);
  const [phone, setPhone] = useState("");
  const [messages, setMessages] = useState<WhatsAppMessageLog[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [messageError, setMessageError] = useState("");
  const [isLoadingMessages, setIsLoadingMessages] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isOwner, setIsOwner] = useState(true);

  useEffect(() => {
    // Check local user role
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        if (u.role !== "OWNER" && u.role !== "SUPER_ADMIN") {
          setIsOwner(false);
        }
      } catch {
        // ignore
      }
    }

    fetchSettings();
    fetchMessages();
  }, []);

  const fetchSettings = async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/whatsapp/settings");
      setEnabled(res.data.waReportEnabled ?? false);
      setHour(res.data.waReportHour ?? 22);
      setPhone(res.data.ownerWaPhone || "");
    } catch (error: unknown) {
      const err = error as { response?: { status?: number } };
      if (err.response?.status === 403) {
        setIsOwner(false);
      } else {
        setLoadError("Pengaturan WhatsApp gagal dimuat.");
        toast.error("Gagal memuat pengaturan WhatsApp");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = async () => {
    setIsLoadingMessages(true);
    setMessageError("");
    try {
      const res = await api.get("/whatsapp/messages?limit=20");
      setMessages(res.data.data || []);
    } catch {
      setMessageError("Riwayat pengiriman pesan gagal dimuat.");
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.patch("/settings/whatsapp", {
        waReportEnabled: enabled,
        waReportHour: Number(hour),
        ownerWaPhone: phone.trim() || undefined,
      });
      toast.success("Pengaturan laporan WhatsApp berhasil disimpan!");
      fetchSettings();
    } catch {
      toast.error("Gagal menyimpan pengaturan WhatsApp. Silakan coba lagi.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOwner) {
    return (
      <div className="p-8 max-w-lg mx-auto text-center space-y-4">
        <ShieldAlert size={48} className="mx-auto text-rose-600" />
          <h1 className="text-lg font-semibold text-brand-ink-dark">Pengaturan khusus pemilik outlet</h1>
        <p className="text-xs text-brand-ink-muted">
            Masuk dengan akun pemilik outlet untuk mengatur pengiriman laporan keuangan dan struk melalui WhatsApp.
        </p>
      </div>
    );
  }

  return (
    <div className="workspace space-y-6 max-w-4xl">
      {loadError && <ErrorState message={loadError} onRetry={fetchSettings} />}
      {isLoading && <LoadingState label="Memuat pengaturan WhatsApp..." />}
      {/* Title */}
      <div className="workspace-header"><div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark">
          Pengaturan WhatsApp &amp; Struk Digital
        </h1>
        <p className="text-xs text-brand-ink-muted mt-1">
          Konfigurasikan pengiriman ringkasan omzet harian otomatis ke WhatsApp Owner dan pengiriman struk digital pelanggan.
        </p>
      </div></div>

      {/* Main Settings Form (FR-201 Skenario 4) */}
      <Card className="border border-brand-line bg-brand-surface">
        <CardHeader className="p-5 border-b border-brand-line">
          <CardTitle className="text-base font-semibold text-brand-ink-dark flex items-center gap-2">
            <MessageSquare size={18} className="text-emerald-600" />
            Laporan Omzet Harian Otomatis
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
            <form onSubmit={handleSaveSettings} aria-busy={isLoading || isSaving}>
              <fieldset disabled={isLoading || isSaving || Boolean(loadError)} className="space-y-5">
            {/* Toggle Switch */}
            <div className="flex items-center justify-between p-4 rounded-xl border border-brand-line bg-brand-surface-alt/50">
              <div>
                <span className="text-xs font-bold text-brand-ink-dark block">
                  Kirim Laporan Harian via WhatsApp
                </span>
                <span className="text-[11px] text-brand-ink-muted">
                  Sistem akan mengirimkan rangkuman omzet, laba kotor, dan order selesai setiap hari.
                </span>
              </div>
                <label className="relative inline-flex min-h-11 min-w-11 shrink-0 items-center cursor-pointer">
                <input
                  type="checkbox"
                  aria-label="Kirim laporan harian WhatsApp"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                  <span aria-hidden="true" className="relative block w-11 h-6 bg-brand-line-strong rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-brand-primary peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-brand-line-strong after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:bg-brand-primary"></span>
              </label>
            </div>

            {/* Jam Pengiriman */}
            <div>
              <label htmlFor="wa-report-hour" className="text-sm font-medium text-brand-ink mb-1.5 flex items-center gap-1.5">
                <Clock size={14} className="text-brand-ink-muted" />
                Jam Pengiriman Laporan (WIB)
              </label>
              <select
                id="wa-report-hour"
                value={hour}
                onChange={(e) => setHour(parseInt(e.target.value, 10))}
                className="w-full sm:w-64 h-10 px-3 rounded-lg border border-brand-line bg-brand-surface text-xs text-brand-ink-dark focus:border-brand-primary outline-none"
              >
                {Array.from({ length: 24 }).map((_, i) => (
                  <option key={i} value={i}>
                    Pukul {i.toString().padStart(2, "0")}:00 WIB
                  </option>
                ))}
              </select>
              <span className="text-[11px] text-brand-ink-muted mt-1 block">
                Disarankan diatur 1 jam setelah jam tutup operasional outlet (contoh: 22:00).
              </span>
            </div>

            {/* Nomor WhatsApp Owner */}
            <div>
              <label htmlFor="wa-owner-phone" className="text-sm font-medium text-brand-ink mb-1.5 flex items-center gap-1.5">
                <Phone size={14} className="text-brand-ink-muted" />
                Nomor WhatsApp Owner (Format Indonesia)
              </label>
              <Input
                id="wa-owner-phone"
                type="tel"
                  autoComplete="tel"
                placeholder="Contoh: 08123456789 atau 628123456789"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full sm:w-80 h-10 text-xs"
              />
              <span className="text-[11px] text-brand-ink-muted mt-1 block">
                Format nomor akan otomatis distandarisasi ke format internasional (628...).
              </span>
            </div>

            <div className="pt-3 border-t border-brand-line">
              <Button
                type="submit"
                disabled={isSaving || isLoading || Boolean(loadError)}
                className="h-10 px-5 text-xs bg-brand-primary text-white hover:bg-brand-primary-dark"
              >
                <Save size={15} className="mr-2" />
                {isSaving ? "Menyimpan..." : "Simpan Pengaturan"}
              </Button>
            </div>
              </fieldset>
            </form>
        </CardContent>
      </Card>

      {/* Log Antrean Pesan Terkirim */}
      <Card className="border border-brand-line bg-brand-surface overflow-hidden">
        <CardHeader className="p-4 border-b border-brand-line flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold text-brand-ink-dark flex items-center gap-2">
              <History size={16} className="text-brand-ink-muted" />
              Riwayat Antrean Pesan WhatsApp
            </CardTitle>
            <p className="text-xs text-brand-ink-muted mt-0.5">
              Status struk digital dan notifikasi laporan harian
            </p>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {messageError ? <ErrorState message={messageError} onRetry={fetchMessages} /> : isLoadingMessages ? <LoadingState label="Memuat riwayat pesan..." /> : messages.length === 0 ? (
            <div className="p-8 text-center text-xs text-brand-ink-muted">
              Belum ada riwayat pengiriman pesan WhatsApp.
            </div>
          ) : (
              <div role="region" aria-label="Riwayat pengiriman pesan WhatsApp" tabIndex={0} className="overflow-x-auto">
              <table className="data-table">
                <thead className="bg-brand-surface-alt text-brand-ink-muted border-b border-brand-line font-medium">
                  <tr>
                    <th className="py-2.5 px-4">Waktu</th>
                    <th className="py-2.5 px-4">Tujuan</th>
                    <th className="py-2.5 px-4">Tipe</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-line">
                  {messages.map((m) => (
                    <tr key={m.id} className="hover:bg-brand-surface-alt/40 transition-colors">
                      <td className="py-2.5 px-4 text-brand-ink-muted whitespace-nowrap">
                        {new Date(m.createdAt).toLocaleString("id-ID")}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-brand-ink-dark">
                        {m.toPhone.replace(/(\d{4})\d{4}(\d{3})/, "$1****$2")}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-brand-surface-alt text-brand-ink-dark border border-brand-line">
                          {m.type}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        {m.status === "SENT" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                            <CheckCircle2 size={13} /> Terkirim
                          </span>
                        ) : m.status === "FAILED" ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700">
                            <XCircle size={13} /> Gagal
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-amber-700">Antrean</span>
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
    </div>
  );
}
