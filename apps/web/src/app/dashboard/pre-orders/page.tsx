"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CalendarDays,
  Clock,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Package,
  Layers,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { ErrorState, LoadingState } from "@/components/ui/state-views";
import { ModalSurface } from "@/components/ui/modal-surface";

interface PreOrderItem {
  id: string;
  menuItemId: string;
  qty: number;
  harga: number;
  catatan?: string | null;
  menuItem: { nama: string };
}

interface PreOrder {
  id: string;
  nama_pelanggan: string;
  no_hp_pelanggan: string;
  pickupAt: string;
  subtotal: number;
  pajak: number;
  total: number;
  metode_bayar: string;
  orderItems: PreOrderItem[];
  createdAt: string;
}

interface MaterialNeed {
  ingredientId: string;
  nama: string;
  satuan: string;
  stokSaatIni: number;
  requiredQty: number;
  isShortage: boolean;
  shortageAmount: number;
}

interface MenuItemOption {
  id: string;
  nama: string;
  harga_jual: number;
}

export default function PreOrdersPage() {
  const [activeTab, setActiveTab] = useState<"orders" | "materials">("orders");
  const [orders, setOrders] = useState<PreOrder[]>([]);
  const [materialNeeds, setMaterialNeeds] = useState<MaterialNeed[]>([]);
  const [menuOptions, setMenuOptions] = useState<MenuItemOption[]>([]);
  const [isMenuLoading, setIsMenuLoading] = useState(true);
  const [menuLoadError, setMenuLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Modal Create Pre-Order
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    customerName: "",
    customerPhone: "",
    pickupAt: "",
    dpAmount: "",
    paymentMethod: "TUNAI",
  });
  const [selectedItems, setSelectedItems] = useState<Array<{ menuItemId: string; qty: number }>>([]);

  // Modal Fulfill
  const [isFulfillOpen, setIsFulfillOpen] = useState(false);
  const [fulfillOrder, setFulfillOrder] = useState<PreOrder | null>(null);
  const [fulfillMethod, setFulfillMethod] = useState("TUNAI");
  const [fulfillAmount, setFulfillAmount] = useState("");

  // Modal Cancel
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelOrder, setCancelOrder] = useState<PreOrder | null>(null);
  const [refundDp, setRefundDp] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [approverPin, setApproverPin] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchPreOrders = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const [ordersRes, materialsRes] = await Promise.all([
        api.get("/pre-orders"),
        api.get("/pre-orders/material-needs"),
      ]);
      setOrders(ordersRes.data || []);
      setMaterialNeeds(materialsRes.data || []);
    } catch {
      setLoadError("Daftar pre-order dan kebutuhan bahan gagal dimuat.");
      toast.error("Gagal memuat data pre-order");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchMenuItems = async () => {
    setIsMenuLoading(true);
    setMenuLoadError("");
    try {
      const res = await api.get("/menu-items");
      setMenuOptions(res.data || []);
    } catch {
      setMenuLoadError("Menu gagal dimuat. Coba muat ulang sebelum menyusun pesanan.");
    } finally {
      setIsMenuLoading(false);
    }
  };

  useEffect(() => {
    fetchPreOrders();
    fetchMenuItems();
  }, [fetchPreOrders]);

  // Create Pre-order
  const handleAddItemToPreOrder = (menuId: string) => {
    const existing = selectedItems.find((i) => i.menuItemId === menuId);
    if (existing) {
      setSelectedItems(
        selectedItems.map((i) =>
          i.menuItemId === menuId ? { ...i, qty: i.qty + 1 } : i
        )
      );
    } else {
      setSelectedItems([...selectedItems, { menuItemId: menuId, qty: 1 }]);
    }
  };

  const handleUpdateItemQty = (menuId: string, qty: number) => {
    if (qty <= 0) {
      setSelectedItems(selectedItems.filter((i) => i.menuItemId !== menuId));
    } else {
      setSelectedItems(
        selectedItems.map((i) => (i.menuItemId === menuId ? { ...i, qty } : i))
      );
    }
  };

  const calculateEstimateTotal = () => {
    let sum = 0;
    for (const item of selectedItems) {
      const menu = menuOptions.find((m) => m.id === item.menuItemId);
      if (menu) sum += menu.harga_jual * item.qty;
    }
    return sum;
  };

  const handleCreatePreOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      toast.error("Pilih minimal satu menu untuk pre-order");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post("/pre-orders", {
        customerName: createForm.customerName,
        customerPhone: createForm.customerPhone,
        pickupAt: new Date(createForm.pickupAt).toISOString(),
        dpAmount: Number(createForm.dpAmount) || 0,
        paymentMethod: createForm.paymentMethod,
        items: selectedItems,
      });

      toast.success("Pre-Order berhasil dibuat!");
      setIsCreateOpen(false);
      setCreateForm({
        customerName: "",
        customerPhone: "",
        pickupAt: "",
        dpAmount: "",
        paymentMethod: "TUNAI",
      });
      setSelectedItems([]);
      fetchPreOrders();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal membuat pre-order");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Fulfill Pre-order
  const handleFulfillPreOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fulfillOrder) return;
    setIsSubmitting(true);
    try {
      await api.post(`/pre-orders/${fulfillOrder.id}/fulfill`, {
        paymentMethod: fulfillMethod,
        finalPaidAmount: Number(fulfillAmount) || 0,
      });

      toast.success("Pre-Order telah dilunasi & stok bahan otomatis terpotong!");
      setIsFulfillOpen(false);
      setFulfillOrder(null);
      fetchPreOrders();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal memproses pelunasan pre-order");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cancel Pre-order
  const handleCancelPreOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelOrder) return;
    setIsSubmitting(true);
    try {
      await api.post(`/pre-orders/${cancelOrder.id}/cancel`, {
        refundDp,
        reason: cancelReason,
        ...(refundDp && { approverPin }),
      });

      toast.success("Pre-Order berhasil dibatalkan");
      setIsCancelOpen(false);
      setCancelOrder(null);
      setRefundDp(false);
      setCancelReason("");
      setApproverPin("");
      fetchPreOrders();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || "Gagal membatalkan pre-order");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="workspace space-y-6 pb-12">
      {loadError && <ErrorState message={loadError} onRetry={fetchPreOrders} />}
      {isLoading && <LoadingState label="Memuat pre-order..." />}
      <div className="workspace-header">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 flex items-center gap-2">
            <CalendarDays className="w-7 h-7 text-indigo-600" />
            Pre-Order & Kebutuhan Bahan
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Catat pesanan untuk tanggal mendatang, kelola uang muka, dan siapkan bahan sebelum pengambilan.
          </p>
        </div>

        <Button
          onClick={() => setIsCreateOpen(true)}
          disabled={isLoading}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
        >
          <Plus className="w-4 h-4 mr-2" />
          Buat Pre-Order Baru
        </Button>
      </div>

      {/* Tabs */}
      <div className="workspace-tabs flex border-b border-brand-line">
        <button
          onClick={() => setActiveTab("orders")}
          aria-pressed={activeTab === "orders"}
          className={`py-3 px-6 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === "orders"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-neutral-500 hover:text-neutral-800"
          }`}
        >
          <Clock className="w-4 h-4" />
          Daftar Pre-Order Aktif ({orders.length})
        </button>

        <button
          onClick={() => setActiveTab("materials")}
          aria-pressed={activeTab === "materials"}
          className={`py-3 px-6 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === "materials"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-neutral-500 hover:text-neutral-800"
          }`}
        >
          <Layers className="w-4 h-4" />
          Kebutuhan Bahan 7 Hari ({materialNeeds.filter((m) => m.isShortage).length} Kurang)
        </button>
      </div>

      {/* TAB 1: DAFTAR PRE-ORDER */}
      {activeTab === "orders" && !isLoading && !loadError && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <CalendarDays className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                <h2 className="font-semibold text-neutral-800">Belum ada pre-order aktif</h2>
                <p className="text-sm text-neutral-500 mt-1">
                  Pesanan pre-order yang belum diambil akan muncul di sini sesuai tanggal pengambilan.
                </p>
              </CardContent>
            </Card>
          ) : (
            orders.map((po) => {
              const pickupTime = new Date(po.pickupAt);
              return (
                <Card key={po.id} className="border-neutral-200 shadow-sm">
                  <CardHeader className="bg-neutral-50/70 border-b border-neutral-100 py-3 px-4 sm:px-6">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                            #{po.id.slice(-6)}
                          </span>
                          <h2 className="min-w-0 break-words text-base font-semibold text-neutral-900">{po.nama_pelanggan}</h2>
                        </div>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          No. HP: <span className="font-mono">{po.no_hp_pelanggan}</span> • Pengambilan:{" "}
                          <strong className="text-indigo-900">
                            {pickupTime.toLocaleDateString("id-ID", {
                              weekday: "long",
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}{" "}
                            pukul {pickupTime.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB
                          </strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            setFulfillOrder(po);
                            setFulfillAmount(String(po.total));
                            setIsFulfillOpen(true);
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          Lunasi & Serahkan
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setCancelOrder(po);
                            setRefundDp(false);
                            setIsCancelOpen(true);
                          }}
                          className="text-rose-600 hover:bg-rose-50 border-rose-200 font-medium text-xs"
                        >
                          <XCircle className="w-3.5 h-3.5 mr-1" />
                          Batalkan
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">
                        Item Pesanan:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                        {po.orderItems.map((item) => (
                          <div
                            key={item.id}
                            className="p-2.5 rounded-lg border border-neutral-100 bg-neutral-50/50 flex justify-between items-center text-xs"
                          >
                            <span className="font-medium text-neutral-800">
                              {item.qty}x {item.menuItem?.nama}
                            </span>
                            <span className="tabular-nums text-neutral-600">
                              Rp {(item.harga * item.qty).toLocaleString("id-ID")}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between pt-2 border-t border-neutral-100 text-xs">
                      <div className="text-neutral-500">
                        Metode DP: <strong className="text-neutral-700">{po.metode_bayar}</strong>
                      </div>
                      <div className="text-right">
                        <span className="text-neutral-500 mr-2">Total Tagihan:</span>
                        <span className="tabular-nums font-semibold text-neutral-900 text-sm">
                          Rp {po.total.toLocaleString("id-ID")}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: KEBUTUHAN BAHAN BAKU 7 HARI */}
      {activeTab === "materials" && !isLoading && !loadError && (
        <Card>
          <CardHeader className="border-b border-neutral-100 pb-3">
            <CardTitle className="text-base font-semibold text-neutral-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-indigo-600" />
              Total Kebutuhan Bahan Baku untuk Pre-Order 7 Hari ke Depan
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {materialNeeds.length === 0 ? (
              <div className="text-center py-12 text-sm text-neutral-500">
                Tidak ada kebutuhan bahan untuk pre-order dalam 7 hari mendatang.
              </div>
            ) : (
              <div className="overflow-x-auto" role="region" aria-label="Kebutuhan bahan tujuh hari mendatang, geser untuk melihat semua kolom" tabIndex={0}>
                <table className="data-table">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 text-left font-medium">
                    <tr>
                      <th className="p-4">Nama Bahan</th>
                      <th className="p-4 text-right">Stok Gudang Saat Ini</th>
                      <th className="p-4 text-right">Dibutuhkan untuk Pre-Order</th>
                      <th className="p-4 text-center">Status Ketersediaan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {materialNeeds.map((m) => (
                      <tr key={m.ingredientId} className="hover:bg-neutral-50/50">
                        <td className="p-4 font-semibold text-neutral-900">{m.nama}</td>
                        <td className="p-4 text-right tabular-nums text-neutral-700">
                          {m.stokSaatIni} {m.satuan}
                        </td>
                        <td className="p-4 text-right tabular-nums font-semibold text-brand-ink-dark">
                          {m.requiredQty} {m.satuan}
                        </td>
                        <td className="p-4 text-center">
                          {m.isShortage ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                              Kurang {m.shortageAmount} {m.satuan}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Stok Mencukupi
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
      )}

      {/* Modal Create Pre-Order */}
      {isCreateOpen && (
        <ModalSurface title="Buat pre-order" onClose={() => setIsCreateOpen(false)}>
          <div className="bg-brand-surface rounded-xl border border-brand-line shadow-lg max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-neutral-900">Buat Pre-Order / Katering Baru</h3>
            <form onSubmit={handleCreatePreOrder} className="space-y-4" aria-busy={isSubmitting}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="preorder-customer-name" className="text-xs font-semibold text-neutral-700 block mb-1">
                    Nama Pelanggan
                  </label>
                  <Input
                    required
                    placeholder="Nama pelanggan"
                    value={createForm.customerName}
                    aria-label="Nama pelanggan pre-order"
                    id="preorder-customer-name"
                    onChange={(e) =>
                      setCreateForm({ ...createForm, customerName: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="preorder-customer-phone" className="text-xs font-semibold text-neutral-700 block mb-1">
                    No. WhatsApp
                  </label>
                  <Input
                    required
                    placeholder="Nomor WhatsApp pelanggan"
                    value={createForm.customerPhone}
                    aria-label="Nomor HP pelanggan pre-order"
                    id="preorder-customer-phone"
                    type="tel"
                    inputMode="tel"
                    onChange={(e) =>
                      setCreateForm({ ...createForm, customerPhone: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <label htmlFor="preorder-pickup" className="text-xs font-semibold text-neutral-700 block mb-1">
                  Tanggal & Waktu Pengambilan (Pickup)
                </label>
                <Input
                  required
                  type="datetime-local"
                  value={createForm.pickupAt}
                  aria-label="Tanggal dan waktu pengambilan"
                  id="preorder-pickup"
                  onChange={(e) =>
                    setCreateForm({ ...createForm, pickupAt: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-700 block mb-1">
                  Pilih Menu Item
                </label>
                <div className="max-h-40 overflow-y-auto border border-neutral-200 rounded-lg p-2 space-y-1">
                  {isMenuLoading ? <LoadingState label="Memuat menu untuk pre-order..." /> : menuLoadError ? <ErrorState message={menuLoadError} onRetry={fetchMenuItems} /> : menuOptions.length === 0 ? <p className="p-3 text-sm text-brand-ink-muted">Belum ada menu yang dapat dipesan. Tambahkan menu pada halaman Menu dan Resep terlebih dahulu.</p> : menuOptions.map((m) => {
                    const selected = selectedItems.find((i) => i.menuItemId === m.id);
                    return (
                      <div
                        key={m.id}
                        className="flex flex-col items-stretch justify-between gap-3 p-2 rounded hover:bg-neutral-50 text-sm sm:flex-row sm:items-center"
                      >
                        <div>
                          <span className="font-medium text-neutral-800">{m.nama}</span>
                          <span className="text-neutral-500 ml-2">
                            Rp {m.harga_jual.toLocaleString("id-ID")}
                          </span>
                        </div>
                        {selected ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleUpdateItemQty(m.id, selected.qty - 1)}
                              className="size-11 rounded-lg bg-neutral-100 font-semibold hover:bg-neutral-200"
                              aria-label={`Kurangi jumlah ${m.nama}`}
                            >
                              -
                            </button>
                            <span className="min-w-8 text-center font-semibold tabular-nums" aria-live="polite">
                              {selected.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUpdateItemQty(m.id, selected.qty + 1)}
                              className="size-11 rounded-lg bg-brand-primary text-white font-semibold hover:bg-brand-primary-dark"
                              aria-label={`Tambah jumlah ${m.nama}`}
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleAddItemToPreOrder(m.id)}
                            className="h-7 text-xs"
                          >
                            + Tambah
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="text-right text-xs font-semibold text-neutral-700 mt-1">
                  Perkiraan Subtotal: Rp {calculateEstimateTotal().toLocaleString("id-ID")}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="preorder-deposit" className="text-xs font-semibold text-neutral-700 block mb-1">
                    Uang Muka / DP (Rp)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={createForm.dpAmount}
                    aria-label="Uang muka pre-order"
                    id="preorder-deposit"
                    onChange={(e) =>
                      setCreateForm({ ...createForm, dpAmount: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="preorder-deposit-method" className="text-xs font-semibold text-neutral-700 block mb-1">
                    Metode Pembayaran DP
                  </label>
                  <select
                    className="w-full h-10 px-3 py-2 rounded-md border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={createForm.paymentMethod}
                    aria-label="Metode pembayaran uang muka"
                    id="preorder-deposit-method"
                    onChange={(e) =>
                      setCreateForm({ ...createForm, paymentMethod: e.target.value })
                    }
                  >
                    <option value="TUNAI">Tunai (Laci Kasir)</option>
                    <option value="QRIS">QRIS</option>
                    <option value="TRANSFER">Transfer Bank</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                >
                  {isSubmitting ? "Menyimpan..." : "Simpan Pre-Order"}
                </Button>
              </div>
            </form>
          </div>
        </ModalSurface>
      )}

      {/* Modal Fulfill Pre-order */}
      {isFulfillOpen && fulfillOrder && (
        <ModalSurface title="Lunasi dan serahkan pesanan" onClose={() => setIsFulfillOpen(false)}>
          <div className="bg-brand-surface rounded-xl border border-brand-line shadow-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-neutral-900">Lunasi & Serahkan Pesanan</h3>
            <p className="text-xs text-neutral-500">
              Pelanggan: <strong className="text-neutral-800">{fulfillOrder.nama_pelanggan}</strong> • Total Pesanan: Rp {fulfillOrder.total.toLocaleString("id-ID")}
            </p>

            <form onSubmit={handleFulfillPreOrder} className="space-y-4">
              <div>
                <label htmlFor="preorder-settlement" className="text-xs font-semibold text-neutral-700 block mb-1">
                  Nominal Pelunasan Akhir (Rp)
                </label>
                <Input
                  required
                  type="number"
                  min="0"
                  value={fulfillAmount}
                  aria-label="Nominal pelunasan pre-order"
                  id="preorder-settlement"
                  onChange={(e) => setFulfillAmount(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="preorder-settlement-method" className="text-xs font-semibold text-neutral-700 block mb-1">
                  Metode Pembayaran Pelunasan
                </label>
                <select
                  className="w-full h-10 px-3 py-2 rounded-md border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={fulfillMethod}
                  aria-label="Metode pelunasan pre-order"
                  id="preorder-settlement-method"
                  onChange={(e) => setFulfillMethod(e.target.value)}
                >
                  <option value="TUNAI">Tunai</option>
                  <option value="QRIS">QRIS</option>
                  <option value="TRANSFER">Transfer Bank</option>
                </select>
              </div>

              <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg text-xs text-neutral-600">
                Setelah dikonfirmasi, stok bahan baku resep untuk pesanan ini akan <strong>otomatis dipotong</strong> dari gudang.
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsFulfillOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                >
                  {isSubmitting ? "Memproses..." : "Konfirmasi Pelunasan"}
                </Button>
              </div>
            </form>
          </div>
        </ModalSurface>
      )}

      {/* Modal Cancel Pre-order */}
      {isCancelOpen && cancelOrder && (
        <ModalSurface title="Batalkan pre-order" onClose={() => setIsCancelOpen(false)}>
          <div className="bg-brand-surface rounded-xl border border-brand-line shadow-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-neutral-900">Batalkan Pre-Order</h3>
            <form onSubmit={handleCancelPreOrder} className="space-y-4">
              <div>
                <label htmlFor="preorder-cancel-reason" className="text-xs font-semibold text-neutral-700 block mb-1">
                  Alasan Pembatalan
                </label>
                <Input
                  placeholder="Contoh: Pelanggan membatalkan acara"
                  value={cancelReason}
                  aria-label="Alasan pembatalan pre-order"
                  id="preorder-cancel-reason"
                  onChange={(e) => setCancelReason(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="refundCheckbox"
                  checked={refundDp}
                  onChange={(e) => setRefundDp(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded"
                />
                <label htmlFor="refundCheckbox" className="text-xs font-semibold text-neutral-700 cursor-pointer">
                  Kembalikan Uang Muka (Refund DP)
                </label>
              </div>

              {refundDp && (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg space-y-2">
                  <div className="flex items-center gap-2 text-amber-800 text-xs font-semibold">
                    <Lock className="w-4 h-4 text-amber-600" />
                    Wajib PIN Persetujuan Manager/Owner
                  </div>
                  <Input
                    required
                    type="password"
                    maxLength={6}
                    placeholder="Masukkan 6-digit PIN"
                    value={approverPin}
                    aria-label="PIN persetujuan pengembalian uang muka"
                    inputMode="numeric"
                    onChange={(e) => setApproverPin(e.target.value)}
                    className="font-mono text-center tracking-widest text-base"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCancelOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-medium"
                >
                  {isSubmitting ? "Membatalkan..." : "Konfirmasi Batal"}
                </Button>
              </div>
            </form>
          </div>
        </ModalSurface>
      )}
    </div>
  );
}
