"use client";

import { useState, useEffect, useCallback } from "react";
import {
  BookOpen,
  UserCheck,
  Truck,
  Plus,
  CreditCard,
  Trash2,
  History,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { ErrorState, LoadingState } from "@/components/ui/state-views";
import { ModalSurface } from "@/components/ui/modal-surface";

interface CustomerReceivable {
  id: string;
  nama: string;
  noHp: string;
  creditLimit: number | null;
  totalKasbon: number;
  history: Array<{
    id: string;
    type: "CHARGE" | "PAYMENT";
    amount: number;
    createdAt: string;
  }>;
}

interface SupplierPayable {
  id: string;
  nama: string;
  kontak: string | null;
  waPhone: string | null;
  totalHutang: number;
  history: Array<{
    id: string;
    type: "CHARGE" | "PAYMENT";
    amount: number;
    createdAt: string;
  }>;
}

export default function LedgersPage() {
  const [activeTab, setActiveTab] = useState<"customers" | "suppliers">("customers");
  const [customers, setCustomers] = useState<CustomerReceivable[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierPayable[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Modal Kasbon State
  const [isKasbonModalOpen, setIsKasbonModalOpen] = useState(false);
  const [kasbonForm, setKasbonForm] = useState({
    customerName: "",
    customerPhone: "",
    amount: "",
    approverPin: "",
  });
  const [needPinApproval, setNeedPinApproval] = useState(false);

  // Modal Pay Kasbon State
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerReceivable | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<"TUNAI" | "TRANSFER">("TUNAI");

  // Modal Pay Supplier State
  const [isSupplierPayModalOpen, setIsSupplierPayModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierPayable | null>(null);
  const [supplierPayAmount, setSupplierPayAmount] = useState("");
  const [supplierPayMethod, setSupplierPayMethod] = useState("TRANSFER");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchLedgers = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const [custRes, suppRes] = await Promise.all([
        api.get("/ledgers/customers"),
        api.get("/ledgers/suppliers"),
      ]);
      setCustomers(custRes.data || []);
      setSuppliers(suppRes.data || []);
    } catch {
      setLoadError("Buku kasbon dan hutang gagal dimuat.");
      toast.error("Gagal memuat buku catatan kasbon & hutang");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLedgers();
  }, [fetchLedgers]);

  // Submit Kasbon Baru
  const handleRecordKasbon = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post("/ledgers/customers/kasbon", {
        customerName: kasbonForm.customerName,
        customerPhone: kasbonForm.customerPhone,
        amount: Number(kasbonForm.amount),
        ...(kasbonForm.approverPin && { approverPin: kasbonForm.approverPin }),
      });

      toast.success("Catatan kasbon pelanggan berhasil disimpan");
      setIsKasbonModalOpen(false);
      setKasbonForm({ customerName: "", customerPhone: "", amount: "", approverPin: "" });
      setNeedPinApproval(false);
      fetchLedgers();
    } catch (err: unknown) {
      const error = err as { response?: { status?: number; data?: { message?: string } } };
      const msg = error?.response?.data?.message || "Gagal mencatat kasbon";
      if (error?.response?.status === 403 && msg.includes("PIN")) {
        setNeedPinApproval(true);
        toast.error("Melebihi limit kredit pelanggan! Memerlukan PIN Approval Manager/Owner.");
      } else {
        toast.error(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Pembayaran Kasbon
  const handlePayKasbon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    setIsSubmitting(true);
    try {
      await api.post("/ledgers/customers/payment", {
        customerId: selectedCustomer.id,
        amount: Number(payAmount),
        paymentMethod: payMethod,
      });

      toast.success(
        `Pembayaran kasbon Rp ${Number(payAmount).toLocaleString("id-ID")} berhasil dicatat`
      );
      setIsPayModalOpen(false);
      setSelectedCustomer(null);
      setPayAmount("");
      fetchLedgers();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal memproses pembayaran kasbon");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Pembayaran Hutang Supplier
  const handlePaySupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;
    setIsSubmitting(true);
    try {
      await api.post("/ledgers/suppliers/payment", {
        supplierId: selectedSupplier.id,
        amount: Number(supplierPayAmount),
        paymentMethod: supplierPayMethod,
      });

      toast.success("Pembayaran hutang supplier berhasil dicatat");
      setIsSupplierPayModalOpen(false);
      setSelectedSupplier(null);
      setSupplierPayAmount("");
      fetchLedgers();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal memproses pembayaran supplier");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Hapus baris kasbon (Owner/Manager only)
  const handleDeleteLedger = async (ledgerId: string) => {
    try {
      await api.delete(`/ledgers/customers/${ledgerId}`);
      toast.success("Catatan kasbon berhasil dihapus");
      fetchLedgers();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal menghapus catatan");
    }
  };

  return (
    <div className="workspace space-y-6 pb-12">
      {loadError && <ErrorState message={loadError} onRetry={fetchLedgers} />}
      {isLoading && <LoadingState label="Memuat buku kasbon dan hutang..." />}
      <div className="workspace-header">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-indigo-600" />
              Kasbon pelanggan & utang pemasok
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
              Tinjau saldo pelanggan, catat pembayaran kasbon, dan lunasi tagihan pemasok.
          </p>
        </div>

        {activeTab === "customers" && (
          <Button
            onClick={() => {
              setNeedPinApproval(false);
              setIsKasbonModalOpen(true);
            }}
            disabled={isLoading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
          >
            <Plus className="w-4 h-4 mr-2" />
            Catat Kasbon Pelanggan
          </Button>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="workspace-tabs flex border-b border-brand-line">
        <button
          onClick={() => setActiveTab("customers")}
          aria-pressed={activeTab === "customers"}
          className={`py-3 px-6 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === "customers"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-neutral-500 hover:text-neutral-800"
          }`}
        >
          <UserCheck className="w-4 h-4" />
          Piutang Kasbon Pelanggan ({customers.filter((c) => c.totalKasbon > 0).length})
        </button>

        <button
          onClick={() => setActiveTab("suppliers")}
          aria-pressed={activeTab === "suppliers"}
          className={`py-3 px-6 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === "suppliers"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-neutral-500 hover:text-neutral-800"
          }`}
        >
          <Truck className="w-4 h-4" />
          Hutang Supplier ({suppliers.filter((s) => s.totalHutang > 0).length})
        </button>
      </div>

      {/* TAB 1: KASBON PELANGGAN */}
      {activeTab === "customers" && !isLoading && !loadError && (
        <div className="space-y-4">
          {customers.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <UserCheck className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                <h4 className="font-semibold text-neutral-800">Belum Ada Pelanggan Kasbon</h4>
                <p className="text-sm text-neutral-500 mt-1">
                  Catat transaksi kasbon baru untuk memulai buku piutang pelanggan.
                </p>
              </CardContent>
            </Card>
          ) : (
            customers.map((c) => (
              <Card key={c.id} className="border-neutral-200 shadow-sm">
                <CardHeader className="bg-neutral-50/60 border-b border-neutral-100 py-3 px-4 sm:px-6">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                    <div>
                      <h3 className="font-bold text-neutral-900 text-base">{c.nama}</h3>
                      <p className="text-xs text-neutral-500">
                        No. HP: <span className="font-mono">{c.noHp}</span>
                        {c.creditLimit && (
                          <span className="ml-3 text-neutral-600">
                            Limit Kredit: Rp {c.creditLimit.toLocaleString("id-ID")}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-xs text-neutral-500 block">Total Kasbon</span>
                        <span
                          className={`tabular-nums font-semibold text-lg ${
                            c.totalKasbon > 0 ? "text-rose-600" : "text-emerald-600"
                          }`}
                        >
                          Rp {c.totalKasbon.toLocaleString("id-ID")}
                        </span>
                      </div>

                      {c.totalKasbon > 0 && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedCustomer(c);
                            setPayAmount(String(c.totalKasbon));
                            setIsPayModalOpen(true);
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs ml-2"
                        >
                          <CreditCard className="w-3.5 h-3.5 mr-1.5" />
                          Bayar
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-4 sm:p-6">
                  <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5" />
                    Riwayat Transaksi Terakhir
                  </p>
                  {c.history.length === 0 ? (
                    <p className="text-xs text-neutral-400 italic">Belum ada riwayat transaksi.</p>
                  ) : (
                      <div role="region" aria-label={`Riwayat kasbon ${c.nama}`} tabIndex={0} className="border border-brand-line rounded-lg overflow-x-auto">
                        <table className="data-table">
                          <caption className="sr-only">Riwayat kasbon dan pembayaran {c.nama}</caption>
                          <thead><tr><th scope="col">Tanggal</th><th scope="col">Jenis</th><th scope="col" className="text-right">Nominal</th><th scope="col" className="text-right">Aksi</th></tr></thead>
                          <tbody className="divide-y divide-neutral-100">
                            {c.history.map((h) => (
                            <tr key={h.id} className="hover:bg-neutral-50/50">
                              <td className="p-2.5 text-neutral-500">
                                {new Date(h.createdAt).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </td>
                              <td className="p-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    h.type === "CHARGE"
                                      ? "bg-rose-100 text-rose-700"
                                      : "bg-emerald-100 text-emerald-700"
                                  }`}
                                >
                                  {h.type === "CHARGE" ? "KASBON (+)" : "BAYAR (-)"}
                                </span>
                              </td>
                              <td className="p-2.5 tabular-nums font-medium text-right text-neutral-800">
                                Rp {h.amount.toLocaleString("id-ID")}
                              </td>
                              <td className="p-2.5 text-right">
                                <ConfirmAction
                                  onConfirm={() => handleDeleteLedger(h.id)}
                                  confirmTitle="Hapus catatan kasbon?"
                                  description="Catatan transaksi ini akan dihapus. Saldo dan riwayat piutang pelanggan akan berubah."
                                  confirmLabel="Hapus catatan"
                                  aria-label="Hapus catatan kasbon"
                                  className="text-neutral-400 hover:text-rose-600 transition-colors p-1"
                                  title="Hapus entri"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </ConfirmAction>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 2: HUTANG SUPPLIER */}
      {activeTab === "suppliers" && !isLoading && !loadError && (
        <div className="space-y-4">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-900 text-xs">
            <span className="font-semibold">Informasi Akuntansi:</span> Pelunasan hutang supplier dicatat sebagai pengeluaran kas operasional laci/bank dan <strong>tidak memotong laba bersih</strong> kembali (karena HPP sudah diakui saat pesanan selesai).
          </div>

          {suppliers.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <Truck className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                <h4 className="font-semibold text-neutral-800">Belum Ada Hutang Supplier</h4>
                <p className="text-sm text-neutral-500 mt-1">
                  Catatan hutang akan muncul saat ada penerimaan barang dengan pembayaran tempo.
                </p>
              </CardContent>
            </Card>
          ) : (
            suppliers.map((s) => (
              <Card key={s.id} className="border-neutral-200 shadow-sm">
                <CardHeader className="bg-neutral-50/60 border-b border-neutral-100 py-3 px-4 sm:px-6">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                    <div>
                      <h3 className="font-bold text-neutral-900 text-base">{s.nama}</h3>
                      <p className="text-xs text-neutral-500">
                        Kontak: {s.kontak || s.waPhone || "-"}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-xs text-neutral-500 block">Total Hutang</span>
                        <span
                          className={`tabular-nums font-semibold text-lg ${
                            s.totalHutang > 0 ? "text-amber-600" : "text-emerald-600"
                          }`}
                        >
                          Rp {s.totalHutang.toLocaleString("id-ID")}
                        </span>
                      </div>

                      {s.totalHutang > 0 && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedSupplier(s);
                            setSupplierPayAmount(String(s.totalHutang));
                            setIsSupplierPayModalOpen(true);
                          }}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs ml-2"
                        >
                          <CreditCard className="w-3.5 h-3.5 mr-1.5" />
                          Bayar Hutang
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-4 sm:p-6">
                  <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5" />
                    Riwayat Tagihan & Pembayaran
                  </p>
                  {s.history.length === 0 ? (
                    <p className="text-xs text-neutral-400 italic">Belum ada mutasi hutang.</p>
                  ) : (
                      <div role="region" aria-label={`Riwayat tagihan ${s.nama}`} tabIndex={0} className="border border-brand-line rounded-lg overflow-x-auto">
                        <table className="data-table">
                          <caption className="sr-only">Riwayat tagihan dan pembayaran {s.nama}</caption>
                          <thead><tr><th scope="col">Tanggal</th><th scope="col">Jenis</th><th scope="col" className="text-right">Nominal</th></tr></thead>
                          <tbody className="divide-y divide-neutral-100">
                            {s.history.map((h) => (
                            <tr key={h.id} className="hover:bg-neutral-50/50">
                              <td className="p-2.5 text-neutral-500">
                                {new Date(h.createdAt).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </td>
                              <td className="p-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    h.type === "CHARGE"
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-emerald-100 text-emerald-700"
                                  }`}
                                >
                                  {h.type === "CHARGE" ? "TAGIHAN (+)" : "BAYAR (-)"}
                                </span>
                              </td>
                              <td className="p-2.5 tabular-nums font-medium text-right text-neutral-800">
                                Rp {h.amount.toLocaleString("id-ID")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Modal Catat Kasbon Baru */}
      {isKasbonModalOpen && (
        <ModalSurface title="Catat kasbon pelanggan" onClose={() => setIsKasbonModalOpen(false)}>
          <div className="bg-brand-surface rounded-xl border border-brand-line shadow-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-neutral-900">Catat Kasbon Pelanggan</h3>
            <form onSubmit={handleRecordKasbon} className="space-y-4">
              <div>
                  <label htmlFor="kasbon-customer-name" className="text-sm font-medium text-brand-ink block mb-1.5">
                  Nama Pelanggan
                </label>
                <Input
                    id="kasbon-customer-name"
                    autoComplete="name"
                  required
                    placeholder="Nama pelanggan"
                  value={kasbonForm.customerName}
                  aria-label="Nama pelanggan kasbon"
                  onChange={(e) =>
                    setKasbonForm({ ...kasbonForm, customerName: e.target.value })
                  }
                />
              </div>

              <div>
                  <label htmlFor="kasbon-customer-phone" className="text-sm font-medium text-brand-ink block mb-1.5">
                  Nomor HP (WhatsApp)
                </label>
                <Input
                    id="kasbon-customer-phone"
                    type="tel"
                    autoComplete="tel"
                  required
                  placeholder="Contoh: 08123456789"
                  value={kasbonForm.customerPhone}
                  aria-label="Nomor HP pelanggan kasbon"
                  inputMode="tel"
                  onChange={(e) =>
                    setKasbonForm({ ...kasbonForm, customerPhone: e.target.value })
                  }
                />
              </div>

              <div>
                  <label htmlFor="kasbon-amount" className="text-sm font-medium text-brand-ink block mb-1.5">
                  Nominal Kasbon (Rp)
                </label>
                <Input
                    id="kasbon-amount"
                  required
                  type="number"
                  min="1"
                  placeholder="0"
                  value={kasbonForm.amount}
                  aria-label="Nominal kasbon"
                  onChange={(e) =>
                    setKasbonForm({ ...kasbonForm, amount: e.target.value })
                  }
                />
              </div>

              {needPinApproval && (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg space-y-2">
                  <div className="flex items-center gap-2 text-amber-800 text-xs font-semibold">
                    <Lock className="w-4 h-4 text-amber-600" />
                    Persetujuan PIN Owner / Manager
                  </div>
                  <p className="text-[11px] text-amber-700">
                    Kasbon ini melampaui limit kredit pelanggan. Masukkan 6-digit PIN Manager untuk mengesahkan:
                  </p>
                  <Input
                    required
                    type="password"
                    maxLength={6}
                    placeholder="Masukkan 6-digit PIN"
                    value={kasbonForm.approverPin}
                    aria-label="PIN persetujuan kasbon"
                    inputMode="numeric"
                    onChange={(e) =>
                      setKasbonForm({ ...kasbonForm, approverPin: e.target.value })
                    }
                    className="font-mono text-center tracking-widest text-base"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsKasbonModalOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                >
                  {isSubmitting ? "Menyimpan..." : "Simpan Kasbon"}
                </Button>
              </div>
            </form>
          </div>
        </ModalSurface>
      )}

      {/* Modal Bayar Kasbon */}
      {isPayModalOpen && selectedCustomer && (
        <ModalSurface title="Bayar kasbon pelanggan" onClose={() => setIsPayModalOpen(false)}>
          <div className="bg-brand-surface rounded-xl border border-brand-line shadow-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-neutral-900">
              Terima Pembayaran Kasbon
            </h3>
            <p className="text-xs text-neutral-500">
              Pelanggan: <strong className="text-neutral-800">{selectedCustomer.nama}</strong>{" "}
              (Sisa Kasbon: Rp {selectedCustomer.totalKasbon.toLocaleString("id-ID")})
            </p>

            <form onSubmit={handlePayKasbon} className="space-y-4">
              <div>
                  <label htmlFor="kasbon-payment-amount" className="text-sm font-medium text-brand-ink block mb-1.5">
                  Nominal Pembayaran (Rp)
                </label>
                <Input
                    id="kasbon-payment-amount"
                  required
                  type="number"
                  min="1"
                  max={selectedCustomer.totalKasbon}
                  value={payAmount}
                  aria-label="Nominal pembayaran kasbon"
                  onChange={(e) => setPayAmount(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-700 block mb-1">
                  Metode Pembayaran
                </label>
                  <div role="group" aria-label="Metode pembayaran kasbon" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button
                    type="button"
                    variant={payMethod === "TUNAI" ? "default" : "outline"}
                    onClick={() => setPayMethod("TUNAI")}
                      aria-pressed={payMethod === "TUNAI"}
                    className={payMethod === "TUNAI" ? "bg-indigo-600 text-white" : ""}
                  >
                    Uang Tunai (Laci Kas)
                  </Button>
                  <Button
                    type="button"
                    variant={payMethod === "TRANSFER" ? "default" : "outline"}
                    onClick={() => setPayMethod("TRANSFER")}
                      aria-pressed={payMethod === "TRANSFER"}
                    className={payMethod === "TRANSFER" ? "bg-indigo-600 text-white" : ""}
                  >
                    Transfer Rekening
                  </Button>
                </div>
                <p className="text-[11px] text-neutral-400 mt-1">
                  *Pembayaran tunai otomatis menambahkan saldo fisik pada laci kas kasir aktif saat ini.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsPayModalOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                >
                  {isSubmitting ? "Memproses..." : "Konfirmasi Pembayaran"}
                </Button>
              </div>
            </form>
          </div>
        </ModalSurface>
      )}

      {/* Modal Bayar Hutang Supplier */}
      {isSupplierPayModalOpen && selectedSupplier && (
        <ModalSurface title="Bayar hutang supplier" onClose={() => setIsSupplierPayModalOpen(false)}>
          <div className="bg-brand-surface rounded-xl border border-brand-line shadow-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-neutral-900">Bayar Hutang Supplier</h3>
            <p className="text-xs text-neutral-500">
              Supplier: <strong className="text-neutral-800">{selectedSupplier.nama}</strong>{" "}
              (Sisa Hutang: Rp {selectedSupplier.totalHutang.toLocaleString("id-ID")})
            </p>

            <form onSubmit={handlePaySupplier} className="space-y-4">
              <div>
                  <label htmlFor="supplier-payment-amount" className="text-sm font-medium text-brand-ink block mb-1.5">
                  Nominal Pelunasan (Rp)
                </label>
                <Input
                    id="supplier-payment-amount"
                  required
                  type="number"
                  min="1"
                  max={selectedSupplier.totalHutang}
                  value={supplierPayAmount}
                  aria-label="Nominal pelunasan hutang supplier"
                  onChange={(e) => setSupplierPayAmount(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-700 block mb-1">
                  Metode Pembayaran
                </label>
                <Input
                  value={supplierPayMethod}
                  aria-label="Metode pembayaran supplier"
                  onChange={(e) => setSupplierPayMethod(e.target.value)}
                  placeholder="Contoh: Transfer BCA / Mandiri / Kas Kecil"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsSupplierPayModalOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                >
                  {isSubmitting ? "Memproses..." : "Simpan Pembayaran"}
                </Button>
              </div>
            </form>
          </div>
        </ModalSurface>
      )}
    </div>
  );
}
