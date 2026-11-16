"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/axios";
import { toast } from "react-hot-toast";
import {
  ShoppingCart,
  ArrowLeft,
  LockKeyhole,
  Tag,
  Printer,
  X,
  Plus,
  Minus,
  Trash2,
  Clock,
  Wallet,
  QrCode,
  Banknote,
  UtensilsCrossed,
  ShoppingBag,
  History,
  Ban,
  CheckCircle2,
  AlertTriangle,
  WifiOff,
  RefreshCw,
  ChefHat,
  User,
  Share2,
  Lock,
  Award,
  BookOpen,
  MessageSquare,
  ExternalLink,
  Send,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface TenantInfo {
  nama_bisnis: string;
  alamat?: string | null;
  no_hp?: string | null;
  pajak_persen: number;
  lebar_printer: number;
  footer_struk?: string | null;
}

interface OfflineOrder {
  id: string;
  createdAt: string;
  payload: {
    tipe: string;
    tableId?: string;
    metode_bayar: string;
    discountId?: string;
    diskon_nominal: number;
    nama_pelanggan?: string;
    no_hp_pelanggan?: string;
    items: {
      menuItemId: string;
      qty: number;
      harga: number;
      catatan?: string;
    }[];
  };
  receipt: OrderReceipt;
}

interface MenuItem {
  id: string;
  nama: string;
  harga_jual: number;
  status: boolean;
}

interface CartItem extends MenuItem {
  qty: number;
  catatan: string;
}

interface Table {
  id: string;
  nomor_meja: string;
  area: string | null;
  status: string; // KOSONG, TERISI
}

interface Shift {
  id: string;
  modal_awal: number;
  kas_sistem: number;
  waktu_buka: string;
}

interface Discount {
  id: string;
  nama: string;
  tipe: string;
  nilai: number;
}

interface OrderReceipt {
  items: CartItem[];
  subtotal: number;
  diskonNama: string | null;
  diskonNominal: number;
  pajak: number;
  total: number;
  waktu: string;
  tipe: string;
  nomorMeja?: string | null;
  metodeBayar: string;
  uangDiterima: number;
  kembalian: number;
  namaPelanggan?: string | null;
  noHpPelanggan?: string | null;
  footerStruk?: string | null;
  lebarPrinter?: number;
}

interface TodayOrder {
  id: string;
  tipe: string;
  status: string;
  total: number;
  metode_bayar: string;
  createdAt: string;
  table?: { nomor_meja: string } | null;
}

interface ChannelConfig {
  id: string;
  channel: string;
  nama: string;
  markupPersen: number;
  komisiPersen: number;
  isActive: boolean;
}

interface ApproverUser {
  id: string;
  name: string;
  role: string;
}

interface LoyaltyProgram {
  minSpend: number;
  stampsForReward: number;
  rewardNote: string;
  isActive: boolean;
}

export default function POSPage() {
  const router = useRouter();

  // States Menu & Keranjang
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Mode Layanan & Meja (Sprint 2 & V2 Channel Order)
  const [orderType, setOrderType] = useState<"TAKEAWAY" | "DINE_IN">("TAKEAWAY");
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTableId, setSelectedTableId] = useState("");
  const [channels, setChannels] = useState<ChannelConfig[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<string>("DIRECT");

  // Metode Pembayaran & Kasir (Sprint 2 & V2 Kasbon)
  const [metodeBayar, setMetodeBayar] = useState<"TUNAI" | "QRIS" | "KASBON">("TUNAI");
  const [uangDiterima, setUangDiterima] = useState("");
  const [isQrisModalOpen, setIsQrisModalOpen] = useState(false);

  // States Approval PIN Dialog (V2 - FR-205)
  const [approvers, setApprovers] = useState<ApproverUser[]>([]);
  const [selectedApproverId, setSelectedApproverId] = useState("");
  const [approvalPin, setApprovalPin] = useState("");
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinPromptMessage, setPinPromptMessage] = useState("");
  const [onPinApproved, setOnPinApproved] = useState<((pin: string) => void) | null>(null);

  // States Loyalty Stamp & Marketing Consent (V2 - FR-213)
  const [loyaltyProgram, setLoyaltyProgram] = useState<LoyaltyProgram | null>(null);
  const [marketingConsent, setMarketingConsent] = useState(false);

  // States Struk Digital & WhatsApp (V2 - FR-201)
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [lastReceiptToken, setLastReceiptToken] = useState<string | null>(null);
  const [isSendingWa, setIsSendingWa] = useState(false);

  // States Shift
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [isLoadingShift, setIsLoadingShift] = useState(true);
  const [modalAwal, setModalAwal] = useState("");
  const [kasFisik, setKasFisik] = useState("");
  const [isCloseShiftModalOpen, setIsCloseShiftModalOpen] = useState(false);

  // States Diskon
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [selectedDiscount, setSelectedDiscount] = useState<Discount | null>(null);
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);

  // States Struk / Receipt
  const [lastOrder, setLastOrder] = useState<OrderReceipt | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // States Riwayat Hari Ini & Void (Sprint 2)
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [todayOrders, setTodayOrders] = useState<TodayOrder[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isVoidModalOpen, setIsVoidModalOpen] = useState(false);
  const [orderToVoid, setOrderToVoid] = useState<TodayOrder | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [isSubmittingVoid, setIsSubmittingVoid] = useState(false);

  // States Pengaturan Tenant, Pajak & Printer Dinamis (Sprint 3 & 4)
  const [tenantInfo, setTenantInfo] = useState<TenantInfo>({
    nama_bisnis: "NusaKasir",
    alamat: "",
    no_hp: "",
    pajak_persen: 11,
    lebar_printer: 58,
    footer_struk: "Terima kasih atas kunjungan Anda!",
  });

  // States Pelanggan Sederhana (Sprint 4 - FR-CUST-01)
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [isCustomerExpanded, setIsCustomerExpanded] = useState(false);

  // States Mode Offline & Antrean Sinkronisasi (Sprint 3 - FR-POS-08)
  const [isOffline, setIsOffline] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineOrder[]>([]);
  const [isSyncingOffline, setIsSyncingOffline] = useState(false);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        if (u.role === "SUPER_ADMIN") {
          toast.error("Akun SuperAdmin tidak memiliki akses kasir POS outlet.");
          router.push("/dashboard/superadmin");
          return;
        }
        if (u.role === "DAPUR") {
          router.push("/dashboard/kds");
          return;
        }
      } catch {
        // Abaikan parse error
      }
    }

    checkActiveShift();
    fetchMenus();
    fetchDiscounts();
    fetchTables();
    fetchTenantSettings();
    fetchChannels();
    fetchApprovers();
    fetchLoyaltyProgram();

    // Inisialisasi status koneksi & listener online/offline
    setIsOffline(typeof navigator !== "undefined" ? !navigator.onLine : false);

    const handleOnline = () => {
      setIsOffline(false);
      toast.success("Koneksi online pulih!");
      syncOfflineOrders();
    };

    const handleOffline = () => {
      setIsOffline(true);
      toast.error("Koneksi terputus. Mode offline POS aktif.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Muat antrean pesanan offline lokal dari localStorage
    try {
      const savedQueue = localStorage.getItem("nusakasir_offline_orders");
      if (savedQueue) {
        setOfflineQueue(JSON.parse(savedQueue));
      }
    } catch (e) {
      console.error("Gagal membaca cache transaksi offline", e);
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const fetchTenantSettings = async () => {
    try {
      const res = await api.get("/settings");
      if (res.data) {
        setTenantInfo({
          nama_bisnis: res.data.nama_bisnis || "NusaKasir",
          alamat: res.data.alamat || "",
          no_hp: res.data.no_hp || "",
          pajak_persen: res.data.pajak_persen !== undefined ? res.data.pajak_persen : 11,
          lebar_printer: res.data.lebar_printer || 58,
          footer_struk: res.data.footer_struk || "Terima kasih atas kunjungan Anda!",
        });
      }
    } catch {
      console.error("Gagal memuat profil outlet");
    }
  };

  const syncOfflineOrders = async () => {
    let queue: OfflineOrder[] = [];
    try {
      const savedQueue = localStorage.getItem("nusakasir_offline_orders");
      if (savedQueue) {
        queue = JSON.parse(savedQueue);
      }
    } catch {
      return;
    }

    if (queue.length === 0) return;

    setIsSyncingOffline(true);
    let successCount = 0;
    const remainingQueue: OfflineOrder[] = [];

    for (const pending of queue) {
      try {
        await api.post("/orders", pending.payload);
        successCount++;
      } catch (err) {
        console.error("Gagal sinkron pesanan", err);
        remainingQueue.push(pending);
      }
    }

    setOfflineQueue(remainingQueue);
    try {
      localStorage.setItem("nusakasir_offline_orders", JSON.stringify(remainingQueue));
    } catch (e) {
      console.error(e);
    }

    setIsSyncingOffline(false);
    if (successCount > 0) {
      toast.success(`${successCount} pesanan offline berhasil disinkronkan ke server!`);
      checkActiveShift();
      fetchTables();
    }
  };

  const checkActiveShift = async () => {
    try {
      const res = await api.get("/shifts/active");
      setActiveShift(res.data);
    } catch {
      console.error("Gagal mengecek shift");
    } finally {
      setIsLoadingShift(false);
    }
  };

  const fetchMenus = async () => {
    try {
      const response = await api.get("/menu-items");
      setMenus(response.data.filter((m: MenuItem) => m.status));
    } catch {
      toast.error("Gagal memuat katalog menu");
    }
  };

  const fetchDiscounts = async () => {
    try {
      const res = await api.get("/discounts?activeOnly=true");
      setDiscounts(res.data);
    } catch {
      console.error("Gagal memuat promo");
    }
  };

  const fetchTables = async () => {
    try {
      const res = await api.get("/tables");
      setTables(res.data);
    } catch {
      console.error("Gagal memuat data meja");
    }
  };

  const fetchChannels = async () => {
    try {
      const res = await api.get("/channels");
      setChannels(res.data || []);
    } catch {
      // ignore
    }
  };

  const fetchApprovers = async () => {
    try {
      const res = await api.get("/audit/approvers");
      const list = res.data || [];
      setApprovers(list);
      if (list.length > 0) setSelectedApproverId(list[0].id);
    } catch {
      // ignore
    }
  };

  const fetchLoyaltyProgram = async () => {
    try {
      const res = await api.get("/loyalty/program");
      setLoyaltyProgram(res.data);
    } catch {
      // ignore
    }
  };

  const fetchTodayOrders = async () => {
    setIsLoadingHistory(true);
    try {
      const res = await api.get("/orders");
      setTodayOrders(res.data);
    } catch {
      toast.error("Gagal memuat riwayat transaksi");
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const openHistoryDrawer = () => {
    setIsHistoryDrawerOpen(true);
    fetchTodayOrders();
  };

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post("/shifts/open", {
        modal_awal: parseInt(modalAwal, 10) || 0,
      });
      setActiveShift(res.data);
      toast.success("Shift kasir berhasil dibuka.");
    } catch {
      toast.error("Gagal membuka shift kasir");
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift) return;
    try {
      await api.patch(`/shifts/close/${activeShift.id}`, {
        kas_fisik: parseInt(kasFisik, 10) || 0,
      });
      toast.success("Shift kasir berhasil ditutup.");
      setActiveShift(null);
      setIsCloseShiftModalOpen(false);
      setModalAwal("");
      setKasFisik("");
    } catch {
      toast.error("Gagal menutup shift kasir");
    }
  };

  // V2: Channel Config & Komisi
  const activeChannelConfig = channels.find((c) => c.channel === selectedChannel);
  const channelMarkup = activeChannelConfig ? activeChannelConfig.markupPersen : 0;

  const getMenuPriceForChannel = (basePrice: number) => {
    if (!channelMarkup || channelMarkup === 0) return basePrice;
    return Math.round(basePrice * (1 + channelMarkup / 100));
  };

  const addToCart = (menu: MenuItem) => {
    const adjustedPrice = getMenuPriceForChannel(menu.harga_jual);
    setCart((prev) => {
      const existing = prev.find((item) => item.id === menu.id);
      if (existing) {
        return prev.map((item) =>
          item.id === menu.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...menu, harga_jual: adjustedPrice, qty: 1, catatan: "" }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newQty = item.qty + delta;
          return newQty > 0 ? { ...item, qty: newQty } : item;
        }
        return item;
      })
    );
  };

  const handleClearTable = async (tableId: string) => {
    try {
      await api.patch(`/tables/${tableId}`, { status: "KOSONG" });
      toast.success("Status meja berhasil diubah menjadi Kosong");
      fetchTables();
    } catch {
      toast.error("Gagal mengosongkan meja");
    }
  };

  // Kalkulasi Pembayaran
  const subtotal = cart.reduce((sum, item) => sum + item.harga_jual * item.qty, 0);

  let diskonNominal = 0;
  if (selectedDiscount) {
    if (selectedDiscount.tipe === "PERSENTASE") {
      diskonNominal = Math.round(subtotal * (selectedDiscount.nilai / 100));
    } else {
      diskonNominal = selectedDiscount.nilai;
    }
  }

  const taxRate = (tenantInfo.pajak_persen ?? 11) / 100;
  const subtotalSetelahDiskon = Math.max(0, subtotal - diskonNominal);
  const pajak = Math.round(subtotalSetelahDiskon * taxRate);
  const total = subtotalSetelahDiskon + pajak;

  // Komisi Channel & Estimasi Loyalty Stamp (V2 - FR-204 & FR-213)
  const commissionAmount = activeChannelConfig
    ? Math.round(total * (activeChannelConfig.komisiPersen / 100))
    : 0;

  const estimatedStamps =
    loyaltyProgram?.isActive && loyaltyProgram?.minSpend > 0
      ? Math.floor(total / loyaltyProgram.minSpend)
      : 0;

  // Kalkulasi Uang Diterima & Kembalian
  const nominalUangDiterima = parseInt(uangDiterima, 10) || 0;
  const kembalian = Math.max(0, nominalUangDiterima - total);

  const handleCheckout = async (approverPinValue?: string) => {
    if (cart.length === 0) return;

    if (orderType === "DINE_IN" && !selectedTableId) {
      toast.error("Pilih nomor meja terlebih dahulu untuk pesanan Dine-In");
      return;
    }

    if (metodeBayar === "TUNAI" && nominalUangDiterima < total) {
      toast.error("Jumlah uang tunai yang diterima kurang dari total tagihan");
      return;
    }

    if (metodeBayar === "KASBON" && (!customerName.trim() || !customerPhone.trim())) {
      toast.error("Nama dan No. WhatsApp pelanggan wajib diisi untuk transaksi kasbon");
      return;
    }

    const payload = {
      tipe: orderType,
      tableId: orderType === "DINE_IN" ? selectedTableId : undefined,
      metode_bayar: metodeBayar,
      channel: selectedChannel,
      commissionAmount,
      discountId: selectedDiscount?.id,
      diskon_nominal: diskonNominal,
      nama_pelanggan: customerName.trim() || undefined,
      no_hp_pelanggan: customerPhone.trim() || undefined,
      items: cart.map((item) => ({
        menuItemId: item.id,
        qty: item.qty,
        harga: item.harga_jual,
        catatan: item.catatan,
      })),
    };

    const selectedTable = tables.find((t) => t.id === selectedTableId);
    const receiptData: OrderReceipt = {
      items: [...cart],
      subtotal,
      diskonNama: selectedDiscount?.nama || null,
      diskonNominal,
      pajak,
      total,
      waktu: new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date()),
      tipe: selectedChannel !== "DIRECT" ? selectedChannel : orderType === "DINE_IN" ? "Dine-In" : "Takeaway",
      nomorMeja: orderType === "DINE_IN" ? selectedTable?.nomor_meja || null : null,
      metodeBayar,
      uangDiterima: metodeBayar === "TUNAI" ? nominalUangDiterima : total,
      kembalian: metodeBayar === "TUNAI" ? kembalian : 0,
      namaPelanggan: customerName.trim() || null,
      noHpPelanggan: customerPhone.trim() || null,
      footerStruk: tenantInfo.footer_struk || "Terima kasih atas kunjungan Anda!",
      lebarPrinter: tenantInfo.lebar_printer || 58,
    };

    setIsProcessing(true);

    // Jika sedang offline, langsung simpan secara lokal dan cetak struk (FR-POS-08)
    if (isOffline) {
      const offlineItem: OfflineOrder = {
        id: `OFFLINE-${Date.now()}`,
        createdAt: new Date().toISOString(),
        payload,
        receipt: receiptData,
      };
      const updatedQueue = [...offlineQueue, offlineItem];
      setOfflineQueue(updatedQueue);
      try {
        localStorage.setItem("nusakasir_offline_orders", JSON.stringify(updatedQueue));
      } catch (err) {
        console.error("Gagal simpan lokal", err);
      }

      toast.success("Transaksi disimpan offline! Struk siap dicetak.");
      setLastOrder(receiptData);
      setCart([]);
      setSelectedDiscount(null);
      setCustomerName("");
      setCustomerPhone("");
      setUangDiterima("");
      setIsReceiptModalOpen(true);
      setIsProcessing(false);
      return;
    }

    try {
      // Jika kasbon, catat kasbon dan verifikasi credit limit (FR-211)
      if (metodeBayar === "KASBON") {
        await api.post("/ledgers/customers/kasbon", {
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          amount: total,
          ...(approverPinValue && { approverPin: approverPinValue }),
        });
      }

      const res = await api.post("/orders", payload);
      const createdOrder = res.data;
      setLastOrderId(createdOrder.id);

      // Ambil struk digital link (FR-201)
      try {
        const rcRes = await api.get(`/whatsapp/receipt-token/${createdOrder.id}`);
        setLastReceiptToken(rcRes.data?.token || null);
      } catch {
        // ignore
      }

      // Catat loyalty stamp otomatis jika opt-in / terdaftar (FR-213)
      if (customerPhone.trim() && loyaltyProgram?.isActive && estimatedStamps > 0) {
        try {
          await api.post("/loyalty/stamps/add", {
            orderId: createdOrder.id,
            orderTotal: total,
            customerName: customerName.trim() || undefined,
            customerPhone: customerPhone.trim(),
            marketingConsent,
          });
          toast.success(`+${estimatedStamps} Stamp loyalitas ditambahkan ke pelanggan!`);
        } catch {
          // ignore
        }
      }

      toast.success("Transaksi berhasil dicatat!");
      setLastOrder(receiptData);
      setCart([]);
      setSelectedDiscount(null);
      setCustomerName("");
      setCustomerPhone("");
      setUangDiterima("");
      checkActiveShift();
      fetchTables();
      setIsReceiptModalOpen(true);
    } catch (err: unknown) {
      const error = err as { response?: { status?: number; data?: { message?: string } } };
      const msg = error?.response?.data?.message || "";

      // Jika kasbon melebihi limit kredit -> buka dialog PIN Approval Manager (FR-211 Skenario 3)
      if (error?.response?.status === 403 && msg.includes("PIN")) {
        setPinPromptMessage(msg);
        setOnPinApproved(() => (pin: string) => {
          handleCheckout(pin);
        });
        setIsPinModalOpen(true);
        setIsProcessing(false);
        return;
      }

      // Fallback: Jika koneksi mendadak putus saat kirim request
      if (!navigator.onLine || !error?.response) {
        const offlineItem: OfflineOrder = {
          id: `OFFLINE-${Date.now()}`,
          createdAt: new Date().toISOString(),
          payload,
          receipt: receiptData,
        };
        const updatedQueue = [...offlineQueue, offlineItem];
        setOfflineQueue(updatedQueue);
        try {
          localStorage.setItem("nusakasir_offline_orders", JSON.stringify(updatedQueue));
        } catch (e) {
          console.error(e);
        }

        toast.success("Koneksi terputus! Transaksi disimpan offline & siap dicetak.");
        setLastOrder(receiptData);
        setCart([]);
        setSelectedDiscount(null);
        setUangDiterima("");
        setIsReceiptModalOpen(true);
      } else {
        toast.error(msg || "Transaksi gagal diproses.");
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendWhatsAppReceipt = async () => {
    if (!lastOrder?.noHpPelanggan) {
      toast.error("Nomor WhatsApp pelanggan belum diisi");
      return;
    }

    setIsSendingWa(true);
    try {
      if (lastOrderId) {
        await api.post(`/whatsapp/receipt/${lastOrderId}`, {
          phone: lastOrder.noHpPelanggan,
        });
        toast.success("Struk WhatsApp berhasil dikirim ke nomor pelanggan!");
      }
    } catch {
      // Fallback: buka wa.me langsung dengan ringkasan struk & tautan struk digital
      const cleanPhone = lastOrder.noHpPelanggan.replace(/\D/g, "");
      const receiptUrl = lastReceiptToken ? `${window.location.origin}/r/${lastReceiptToken}` : "";
      const waMsg = `Halo Kak ${lastOrder.namaPelanggan || ""}! Terima kasih telah berkunjung di ${tenantInfo.nama_bisnis}. Total tagihan: ${formatRp(lastOrder.total)}. Lihat struk digital: ${receiptUrl}`;
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(waMsg)}`, "_blank");
    } finally {
      setIsSendingWa(false);
    }
  };

  // Void Handler (FR-POS-09)
  const openVoidModal = (order: TodayOrder) => {
    setOrderToVoid(order);
    setVoidReason("");
    setIsVoidModalOpen(true);
  };

  const handleConfirmVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderToVoid || !voidReason.trim()) {
      toast.error("Alasan pembatalan (void) wajib diisi");
      return;
    }
    if (!selectedApproverId || !approvalPin) {
      toast.error("Pilih Manager dan masukkan 6-digit PIN Approval");
      return;
    }

    setIsSubmittingVoid(true);
    try {
      // 1. Verifikasi PIN Approval Manager (FR-205 Skenario 2)
      await api.post("/audit/verify-pin", {
        approverId: selectedApproverId,
        pin: approvalPin,
        action: "VOID_TRANSACTION",
        targetId: orderToVoid.id,
        reason: voidReason.trim(),
      });

      // 2. Eksekusi Pembatalan Order
      await api.post(`/orders/${orderToVoid.id}/void`, {
        alasan: voidReason.trim(),
      });

      toast.success(
        `Transaksi #${orderToVoid.id.slice(-6).toUpperCase()} berhasil di-void dengan persetujuan Manager.`
      );
      setIsVoidModalOpen(false);
      setApprovalPin("");
      fetchTodayOrders();
      checkActiveShift();
      fetchTables();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || "Gagal membatalkan transaksi / PIN salah");
    } finally {
      setIsSubmittingVoid(false);
    }
  };

  const formatRp = (num: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(num);

  const handlePrint = () => {
    window.print();
  };

  if (isLoadingShift) {
    return (
      <div className="flex h-screen items-center justify-center bg-brand-background font-sans text-sm text-brand-ink-muted">
        Memuat sistem kasir…
      </div>
    );
  }

  // Layar Buka Shift Baru
  if (!activeShift) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-brand-background p-4 font-sans print:hidden">
        <div className="w-full max-w-sm rounded-xl border border-brand-line bg-brand-surface p-6 text-center shadow-xs sm:p-8">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-brand-primary-soft text-brand-primary">
            <LockKeyhole size={24} aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-brand-ink-dark">Buka Shift Kasir</h1>
          <p className="mt-1 text-xs text-brand-ink-muted leading-relaxed">
            Masukkan jumlah modal kas laci awal untuk memulai shift operasional.
          </p>

          <form onSubmit={handleOpenShift} className="mt-6 space-y-4 text-left">
            <div>
              <label
                htmlFor="modalAwal"
                className="mb-1.5 block text-xs font-semibold text-brand-ink-dark"
              >
                Modal Awal (Rp)
              </label>
              <Input
                id="modalAwal"
                type="number"
                required
                min="0"
                value={modalAwal}
                onChange={(e) => setModalAwal(e.target.value)}
                placeholder="Contoh: 200000"
                className="h-11 text-base tabular-nums"
                autoFocus
              />
            </div>
            <Button
              type="submit"
              className="h-11 w-full text-sm font-semibold"
            >
              Mulai Bertugas
            </Button>
          </form>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-ink-muted hover:text-brand-primary transition-colors"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Kembali ke dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-brand-background font-sans text-brand-ink print:bg-white">
      {/* AREA KIRI: Katalog Menu & Navigasi Kasir */}
      <div className="flex flex-1 flex-col overflow-hidden border-r border-brand-line print:hidden">
        {/* Topbar Kasir */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-brand-line bg-brand-surface px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-brand-line bg-brand-surface text-brand-ink-dark transition-colors duration-150 hover:bg-brand-surface-alt focus-visible:ring-2 focus-visible:ring-brand-primary"
              title="Kembali ke Dashboard"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <div>
              <h1 className="text-base font-bold text-brand-ink-dark leading-tight">Layar Kasir POS</h1>
              <p className="text-[11px] text-brand-ink-muted">
                Shift Aktif · Kas Laci: <strong className="text-brand-primary font-semibold tabular-nums">{formatRp(activeShift.kas_sistem)}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tombol Akses KDS Dapur (Sprint 4) */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.open("/dashboard/kds", "_blank")}
              className="gap-1.5 text-xs font-medium"
              title="Buka monitor Kitchen Display System (KDS) di tab baru"
            >
              <ChefHat size={14} className="text-brand-primary" aria-hidden="true" />
              <span className="hidden sm:inline">Layar Dapur (KDS)</span>
            </Button>

            {/* Tombol Riwayat Transaksi Hari Ini */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openHistoryDrawer}
              className="gap-1.5 text-xs font-medium"
            >
              <History size={14} aria-hidden="true" />
              <span>Riwayat Hari Ini</span>
            </Button>

            {/* Tombol Tutup Shift */}
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setIsCloseShiftModalOpen(true)}
              className="gap-1.5 text-xs font-medium"
            >
              <LockKeyhole size={14} aria-hidden="true" />
              <span>Tutup Shift</span>
            </Button>
          </div>
        </header>

        {/* Banner Mode Offline & Antrean Sinkronisasi (Sprint 3 - FR-POS-08) */}
        {(isOffline || offlineQueue.length > 0) && (
          <div
            className={`flex items-center justify-between border-b px-4 py-2.5 text-xs font-medium transition-colors ${
              isOffline
                ? "border-warning/30 bg-warning-soft text-warning"
                : "border-brand-primary/20 bg-brand-primary-soft text-brand-primary"
            }`}
          >
            <div className="flex items-center gap-2">
              <WifiOff size={16} className="shrink-0" aria-hidden="true" />
              <span>
                {isOffline
                  ? "Mode Offline Aktif — Transaksi tersimpan lokal dan akan otomatis sinkron saat terhubung kembali."
                  : `Tersambung online — ${offlineQueue.length} transaksi offline siap disinkronkan ke server.`}
              </span>
            </div>
            {!isOffline && offlineQueue.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isSyncingOffline}
                onClick={syncOfflineOrders}
                className="h-7 gap-1.5 text-xs font-semibold"
              >
                <RefreshCw
                  size={12}
                  className={isSyncingOffline ? "animate-spin" : ""}
                  aria-hidden="true"
                />
                <span>{isSyncingOffline ? "Sinkronisasi…" : "Sinkronkan Sekarang"}</span>
              </Button>
            )}
          </div>
        )}

        {/* Katalog Menu Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-semibold text-brand-ink-muted">
              Pilih item menu untuk ditambahkan ke keranjang transaksi
            </p>
            <span className="text-xs text-brand-ink-muted">
              {menus.length} menu tersedia
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {menus.map((menu) => (
              <button
                key={menu.id}
                type="button"
                onClick={() => addToCart(menu)}
                className="group flex flex-col justify-between rounded-xl border border-brand-line bg-brand-surface p-3.5 text-left shadow-xs transition-colors duration-150 hover:border-brand-primary hover:shadow-sm focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                <div>
                  <h3 className="text-sm font-semibold text-brand-ink-dark line-clamp-2 leading-snug group-hover:text-brand-primary transition-colors">
                    {menu.nama}
                  </h3>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-brand-line/60 pt-2.5">
                  <p className="text-sm font-bold text-brand-primary tabular-nums">
                    {formatRp(menu.harga_jual)}
                  </p>
                  <span className="flex size-6 items-center justify-center rounded-md bg-brand-primary-soft text-brand-primary group-hover:bg-brand-primary group-hover:text-white transition-colors">
                    <Plus size={14} aria-hidden="true" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* AREA KANAN: Keranjang & Panel Pembayaran (Sprint 2) */}
      <div className="flex w-full max-w-md shrink-0 flex-col bg-brand-surface border-l border-brand-line shadow-xs print:hidden">
        {/* Header Keranjang & Switch Layanan */}
        <div className="border-b border-brand-line p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-primary">
                <ShoppingCart size={16} aria-hidden="true" />
              </span>
              <h2 className="text-sm font-bold text-brand-ink-dark">Pesanan Kasir</h2>
            </div>
            <span className="rounded-full bg-brand-surface-alt px-2.5 py-0.5 text-[11px] font-semibold text-brand-ink-muted">
              {cart.reduce((sum, item) => sum + item.qty, 0)} item
            </span>
          </div>

          {/* V2: Channel Selector (Direct / Ojek Online) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedChannel("DIRECT")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors flex items-center gap-1 shrink-0 ${
                selectedChannel === "DIRECT"
                  ? "bg-brand-primary text-white"
                  : "bg-brand-surface-alt text-brand-ink hover:text-brand-ink-dark border border-brand-line"
              }`}
            >
              <span>Langsung</span>
            </button>
            {channels
              .filter((c) => c.isActive)
              .map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannel(ch.channel)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors flex items-center gap-1 shrink-0 ${
                    selectedChannel === ch.channel
                      ? "bg-brand-primary text-white"
                      : "bg-brand-surface-alt text-brand-ink hover:text-brand-ink-dark border border-brand-line"
                  }`}
                >
                  <Share2 size={11} />
                  <span>{ch.nama}</span>
                  {ch.markupPersen > 0 && (
                    <span className="text-[9px] opacity-80">(+{ch.markupPersen}%)</span>
                  )}
                </button>
              ))}
          </div>

          {/* Toggle Layanan (Dine-In vs Takeaway) */}
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-brand-line bg-brand-surface-alt p-1">
            <button
              type="button"
              onClick={() => {
                setOrderType("TAKEAWAY");
                setSelectedTableId("");
              }}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                orderType === "TAKEAWAY"
                  ? "bg-brand-surface text-brand-primary shadow-xs"
                  : "text-brand-ink-muted hover:text-brand-ink-dark"
              }`}
            >
              <ShoppingBag size={14} aria-hidden="true" />
              <span>Bungkus (Takeaway)</span>
            </button>
            <button
              type="button"
              onClick={() => setOrderType("DINE_IN")}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                orderType === "DINE_IN"
                  ? "bg-brand-surface text-brand-primary shadow-xs"
                  : "text-brand-ink-muted hover:text-brand-ink-dark"
              }`}
            >
              <UtensilsCrossed size={14} aria-hidden="true" />
              <span>Makan di Tempat</span>
            </button>
          </div>

          {/* Selector Nomor Meja jika Dine-In */}
          {orderType === "DINE_IN" && (
            <div className="flex items-center gap-2 pt-1">
              <div className="flex-1">
                <label htmlFor="tableSelect" className="sr-only">
                  Pilih Meja
                </label>
                <select
                  id="tableSelect"
                  value={selectedTableId}
                  onChange={(e) => setSelectedTableId(e.target.value)}
                  className="h-9 w-full rounded-md border border-brand-line-strong bg-brand-surface px-2.5 text-xs text-brand-ink-dark outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                >
                  <option value="" disabled>Pilih Nomor Meja…</option>
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      Meja {t.nomor_meja} {t.area ? `(${t.area})` : ""} {t.status === "TERISI" ? "· (Terisi)" : "· (Kosong)"}
                    </option>
                  ))}
                </select>
              </div>

              {selectedTableId && (
                (() => {
                  const currTable = tables.find((t) => t.id === selectedTableId);
                  if (currTable?.status === "TERISI") {
                    return (
                      <button
                        type="button"
                        onClick={() => handleClearTable(selectedTableId)}
                        title="Kosongkan meja ini"
                        className="h-9 rounded-md border border-warning/40 bg-warning-soft px-2.5 text-[11px] font-semibold text-warning hover:bg-warning hover:text-white transition-colors"
                      >
                        Kosongkan
                      </button>
                    );
                  }
                  return null;
                })()
              )}
            </div>
          )}

          {/* Input Data Pelanggan Sederhana (Sprint 4 - FR-CUST-01) */}
          <div className="border-t border-brand-line/60 pt-2">
            <button
              type="button"
              onClick={() => setIsCustomerExpanded(!isCustomerExpanded)}
              className="flex w-full items-center justify-between text-[11px] font-semibold text-brand-ink-muted hover:text-brand-ink-dark transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <User size={13} className="text-brand-primary" aria-hidden="true" />
                <span>
                  {customerName ? `Pelanggan: ${customerName}` : "Data Pelanggan (Opsional)"}
                </span>
              </span>
              <span className="text-[10px] font-bold text-brand-primary">
                {isCustomerExpanded ? "Tutup" : customerName ? "Ubah" : "+ Tambah"}
              </span>
            </button>

            {isCustomerExpanded && (
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg border border-brand-line bg-brand-surface-alt/50 p-2">
                <div>
                  <label htmlFor="customerNameInput" className="sr-only">Nama Pelanggan</label>
                  <Input
                    id="customerNameInput"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nama Pelanggan"
                    className="h-8 text-xs font-medium"
                  />
                </div>
                <div>
                  <label htmlFor="customerPhoneInput" className="sr-only">No WhatsApp</label>
                  <Input
                    id="customerPhoneInput"
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="No WA (0812...)"
                    className="h-8 text-xs font-medium"
                  />
                </div>

                {/* V2: Checkbox Opt-in WA & Estimasi Stamp */}
                <div className="col-span-2 pt-1 border-t border-brand-line/40 space-y-1">
                  <label className="flex items-center gap-1.5 cursor-pointer text-[10px] text-brand-ink-dark">
                    <input
                      type="checkbox"
                      checked={marketingConsent}
                      onChange={(e) => setMarketingConsent(e.target.checked)}
                      className="rounded border-brand-line-strong text-brand-primary focus:ring-brand-primary size-3"
                    />
                    <span>Setuju terima promosi via WhatsApp (Opt-in)</span>
                  </label>

                  {estimatedStamps > 0 && (
                    <div className="flex items-center gap-1 text-[10px] text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded">
                      <Award size={12} className="text-indigo-600" />
                      <span>Pelanggan berhak dapat +{estimatedStamps} Stempel Loyalitas</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* List Item Keranjang */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {cart.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center text-xs text-brand-ink-muted">
              <ShoppingCart size={32} className="mb-2 text-brand-line-strong" aria-hidden="true" />
              <p className="font-semibold text-brand-ink-dark">Keranjang masih kosong</p>
              <p className="mt-0.5">Sentuh menu di sebelah kiri untuk menambahkan pesanan.</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="flex flex-col rounded-lg border border-brand-line bg-brand-surface p-3 shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-semibold text-brand-ink-dark">{item.nama}</h4>
                    <p className="text-xs font-bold text-brand-primary tabular-nums mt-0.5">
                      {formatRp(item.harga_jual * item.qty)}
                    </p>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      className="inline-flex size-6 items-center justify-center rounded border border-brand-line bg-brand-surface text-brand-ink-muted hover:bg-brand-surface-alt transition-colors"
                      aria-label="Kurangi qty"
                    >
                      <Minus size={12} aria-hidden="true" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      className="inline-flex size-6 items-center justify-center rounded border border-brand-line bg-brand-surface text-brand-ink-muted hover:bg-brand-surface-alt transition-colors"
                      aria-label="Tambah qty"
                    >
                      <Plus size={12} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCart((prev) => prev.filter((i) => i.id !== item.id))}
                      className="ml-1 inline-flex size-6 items-center justify-center rounded text-danger hover:bg-danger-soft transition-colors"
                      aria-label="Hapus item"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Input Catatan Pesanan */}
                <input
                  type="text"
                  placeholder="Catatan (cth: es sedikit, pedas)…"
                  value={item.catatan}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCart((prev) =>
                      prev.map((i) => (i.id === item.id ? { ...i, catatan: val } : i))
                    );
                  }}
                  className="mt-2 h-7 w-full rounded border border-brand-line-strong bg-brand-surface px-2 text-[11px] text-brand-ink-dark placeholder:text-brand-ink-muted outline-none focus-visible:ring-1 focus-visible:ring-brand-primary"
                />
              </div>
            ))
          )}
        </div>

        {/* Panel Kalkulasi & Checkout */}
        <div className="border-t border-brand-line bg-brand-surface p-4 space-y-3">
          {/* Tombol Pilih Promo */}
          <button
            type="button"
            onClick={() => setIsDiscountModalOpen(true)}
            className="flex w-full items-center justify-between rounded-lg border border-brand-line bg-brand-surface-alt px-3 py-2 text-xs font-medium text-brand-ink-dark hover:bg-brand-surface-alt/70 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Tag size={15} className="text-brand-primary" aria-hidden="true" />
              <span>{selectedDiscount ? selectedDiscount.nama : "Pilih Voucher / Promo"}</span>
            </div>
            {selectedDiscount ? (
              <span className="font-bold text-success">
                -{formatRp(diskonNominal)}
              </span>
            ) : (
              <span className="text-brand-ink-muted">Pilih</span>
            )}
          </button>

          {/* Rincian Harga */}
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-brand-ink-muted">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatRp(subtotal)}</span>
            </div>
            {diskonNominal > 0 && (
              <div className="flex justify-between text-success font-medium">
                <span>Diskon Promo</span>
                <span className="tabular-nums">-{formatRp(diskonNominal)}</span>
              </div>
            )}
            <div className="flex justify-between text-brand-ink-muted">
              <span>PB1 / Pajak ({tenantInfo.pajak_persen}%)</span>
              <span className="tabular-nums">{formatRp(pajak)}</span>
            </div>
            <div className="flex justify-between border-t border-brand-line pt-2 text-sm font-bold text-brand-ink-dark">
              <span>Total Tagihan</span>
              <span className="text-brand-primary tabular-nums text-base">
                {formatRp(total)}
              </span>
            </div>
          </div>

          {/* Selector Metode Pembayaran (Sprint 2 & V2 Kasbon) */}
          <div className="space-y-2 border-t border-brand-line pt-2">
            <p className="text-[11px] font-semibold text-brand-ink-dark">Metode Pembayaran:</p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setMetodeBayar("TUNAI")}
                className={`flex items-center justify-center gap-1 rounded-lg border py-2 text-[11px] font-semibold transition-colors ${
                  metodeBayar === "TUNAI"
                    ? "border-brand-primary bg-brand-primary-soft text-brand-primary"
                    : "border-brand-line bg-brand-surface text-brand-ink-dark hover:bg-brand-surface-alt"
                }`}
              >
                <Banknote size={13} aria-hidden="true" />
                <span>Tunai</span>
              </button>
              <button
                type="button"
                onClick={() => setMetodeBayar("QRIS")}
                className={`flex items-center justify-center gap-1 rounded-lg border py-2 text-[11px] font-semibold transition-colors ${
                  metodeBayar === "QRIS"
                    ? "border-brand-primary bg-brand-primary-soft text-brand-primary"
                    : "border-brand-line bg-brand-surface text-brand-ink-dark hover:bg-brand-surface-alt"
                }`}
              >
                <QrCode size={13} aria-hidden="true" />
                <span>QRIS</span>
              </button>
              <button
                type="button"
                onClick={() => setMetodeBayar("KASBON")}
                className={`flex items-center justify-center gap-1 rounded-lg border py-2 text-[11px] font-semibold transition-colors ${
                  metodeBayar === "KASBON"
                    ? "border-amber-600 bg-amber-50 text-amber-700 font-bold"
                    : "border-brand-line bg-brand-surface text-brand-ink-dark hover:bg-brand-surface-alt"
                }`}
              >
                <BookOpen size={13} aria-hidden="true" />
                <span>Kasbon</span>
              </button>
            </div>

            {/* Input Tunai & Kembalian jika Pembayaran Tunai */}
            {metodeBayar === "TUNAI" ? (
              <div className="space-y-2 rounded-lg border border-brand-line bg-brand-surface-alt p-3 text-xs">
                <div>
                  <label htmlFor="uangDiterimaInput" className="mb-1 block font-semibold text-brand-ink-dark">
                    Uang Diterima (Rp)
                  </label>
                  <Input
                    id="uangDiterimaInput"
                    type="number"
                    min="0"
                    step="1000"
                    value={uangDiterima}
                    onChange={(e) => setUangDiterima(e.target.value)}
                    placeholder="Contoh: 50000"
                    className="h-9 text-sm font-bold tabular-nums"
                  />
                </div>

                {/* Chips Nominal Uang Cepat */}
                <div className="flex flex-wrap gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => setUangDiterima(String(total))}
                    className="rounded bg-brand-surface px-2 py-0.5 text-[10px] font-semibold text-brand-primary border border-brand-line hover:bg-brand-primary-soft transition-colors"
                  >
                    Uang Pas
                  </button>
                  {[20000, 50000, 100000].map((nom) => (
                    <button
                      key={nom}
                      type="button"
                      onClick={() => setUangDiterima(String(nom))}
                      className="rounded bg-brand-surface px-2 py-0.5 text-[10px] font-medium text-brand-ink-dark border border-brand-line hover:bg-brand-surface-alt transition-colors"
                    >
                      {formatRp(nom)}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-brand-line pt-2">
                  <span className="font-semibold text-brand-ink-dark">Uang Kembalian:</span>
                  <span
                    className={`font-bold tabular-nums text-sm ${
                      nominalUangDiterima < total ? "text-danger" : "text-success"
                    }`}
                  >
                    {nominalUangDiterima >= total ? formatRp(kembalian) : "Uang Kurang"}
                  </span>
                </div>
              </div>
            ) : metodeBayar === "QRIS" ? (
              <div className="flex items-center justify-between rounded-lg border border-brand-line bg-brand-surface-alt p-3 text-xs">
                <div className="flex items-center gap-2">
                  <QrCode size={18} className="text-brand-primary" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-brand-ink-dark">Pembayaran QRIS</p>
                    <p className="text-[11px] text-brand-ink-muted">Tampilkan QR code ke pelanggan</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsQrisModalOpen(true)}
                  className="rounded-md border border-brand-primary bg-brand-primary-soft px-2.5 py-1 text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-white transition-colors"
                >
                  Buka QR
                </button>
              </div>
            ) : (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-xs space-y-1">
                <p className="font-bold flex items-center gap-1.5 text-amber-900">
                  <BookOpen size={14} className="text-amber-700" />
                  Buku Piutang Kasbon Pelanggan
                </p>
                <p className="text-[11px] text-amber-800">
                  Tagihan akan dibebankan ke saldo kasbon pelanggan. Jika melampaui limit kredit, akan memerlukan PIN Approval Manager.
                </p>
              </div>
            )}
          </div>

          {/* Tombol Final Eksekusi Transaksi */}
          <Button
            type="button"
            onClick={() => handleCheckout()}
            disabled={
              cart.length === 0 ||
              isProcessing ||
              (metodeBayar === "TUNAI" && nominalUangDiterima < total) ||
              (orderType === "DINE_IN" && !selectedTableId)
            }
            className="h-11 w-full text-sm font-bold gap-2"
          >
            <Wallet size={16} aria-hidden="true" />
            <span>
              {isProcessing
                ? "Memproses Transaksi…"
                : isOffline
                ? `Simpan Offline (${formatRp(total)})`
                : `Bayar ${formatRp(total)}`}
            </span>
          </Button>
        </div>
      </div>

      {/* MODAL QRIS SIMULATOR (Sprint 2) */}
      {isQrisModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-overlay/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-xs rounded-xl border border-brand-line bg-brand-surface p-6 text-center shadow-md">
            <h3 className="text-base font-bold text-brand-ink-dark">Pindai QRIS</h3>
            <p className="mt-1 text-xs text-brand-ink-muted">
              Arahkan kamera e-wallet pelanggan ke kode QR di bawah ini.
            </p>

            <div className="my-5 mx-auto flex size-44 items-center justify-center rounded-xl border border-dashed border-brand-line bg-white p-3 shadow-inner">
              <QrCode size={130} className="text-brand-ink-dark" aria-hidden="true" />
            </div>

            <p className="text-base font-bold text-brand-primary tabular-nums">
              {formatRp(total)}
            </p>

            <div className="mt-5 flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsQrisModalOpen(false)}
                className="flex-1 text-xs"
              >
                Tutup
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setIsQrisModalOpen(false);
                  handleCheckout();
                }}
                disabled={isProcessing}
                className="flex-1 text-xs font-semibold"
              >
                Sudah Bayar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PILIH DISKON */}
      {isDiscountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-overlay/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-xl border border-brand-line bg-brand-surface p-5 shadow-md">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-brand-ink-dark">Pilih Diskon Promo</h3>
              <button
                type="button"
                onClick={() => setIsDiscountModalOpen(false)}
                className="rounded-md p-1.5 text-brand-ink-muted hover:bg-brand-surface-alt hover:text-brand-ink-dark"
                aria-label="Tutup modal diskon"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2">
              {discounts.length === 0 ? (
                <p className="text-center text-xs text-brand-ink-muted py-4">
                  Tidak ada promo aktif saat ini.
                </p>
              ) : (
                discounts.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSelectedDiscount(d);
                      setIsDiscountModalOpen(false);
                    }}
                    className="flex w-full flex-col rounded-lg border border-brand-line p-3 text-left transition-colors hover:border-brand-primary hover:bg-brand-primary-soft focus-visible:ring-2 focus-visible:ring-brand-primary"
                  >
                    <p className="text-xs font-semibold text-brand-ink-dark">{d.nama}</p>
                    <p className="mt-0.5 text-xs font-bold text-brand-primary">
                      {d.tipe === "PERSENTASE" ? `${d.nilai}% OFF` : `Potongan ${formatRp(d.nilai)}`}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL CETAK STRUK THERMAL (Sprint 2 & Sprint 4) */}
      {isReceiptModalOpen && lastOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-overlay/60 backdrop-blur-xs p-4 print:p-0 print:bg-white">
          <div
            className={`w-full mx-auto rounded-xl border border-brand-line bg-white p-5 shadow-md print:rounded-none print:border-none print:shadow-none print:p-0 ${
              lastOrder.lebarPrinter === 80 ? "max-w-[340px]" : "max-w-[280px]"
            }`}
          >
            {/* Template Struk Thermal */}
            <div className="mb-6 text-center font-mono text-xs text-brand-ink-dark print:mb-0">
              <h2 className="text-base font-bold">{tenantInfo.nama_bisnis || "NusaKasir"}</h2>
              {tenantInfo.alamat && (
                <p className="text-[10px] text-gray-500 leading-tight mt-0.5">{tenantInfo.alamat}</p>
              )}
              {tenantInfo.no_hp && (
                <p className="text-[10px] text-gray-500 mt-0.5">Telp/WA: {tenantInfo.no_hp}</p>
              )}
              <p className="text-[11px] text-gray-500 mt-1">Struk Transaksi Penjualan</p>
              <p className="mt-1 text-[11px] text-gray-500">{lastOrder.waktu}</p>
              <p className="mt-0.5 text-[11px] font-semibold text-gray-600">
                {lastOrder.tipe} {lastOrder.nomorMeja ? `· Meja ${lastOrder.nomorMeja}` : ""}
              </p>
              <div className="my-3 border-t border-dashed border-gray-300" />

              <div className="space-y-1.5 text-left">
                {lastOrder.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-xs">
                    <span className="truncate pr-2">
                      {item.qty}x {item.nama}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatRp(item.harga_jual * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="my-3 border-t border-dashed border-gray-300" />
              <div className="space-y-1 text-left text-xs font-medium">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatRp(lastOrder.subtotal)}</span>
                </div>
                {lastOrder.diskonNominal > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Diskon ({lastOrder.diskonNama})</span>
                    <span className="tabular-nums">-{formatRp(lastOrder.diskonNominal)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>PB1 / Pajak ({tenantInfo.pajak_persen}%)</span>
                  <span className="tabular-nums">{formatRp(lastOrder.pajak)}</span>
                </div>
                <div className="mt-2 flex justify-between border-t border-gray-300 pt-1.5 text-sm font-bold">
                  <span>TOTAL</span>
                  <span className="tabular-nums">{formatRp(lastOrder.total)}</span>
                </div>
                <div className="flex justify-between pt-1 text-[11px] text-gray-600">
                  <span>Metode Bayar</span>
                  <span>{lastOrder.metodeBayar}</span>
                </div>
                {lastOrder.namaPelanggan && (
                  <div className="flex justify-between pt-1 text-[11px] text-gray-600">
                    <span>Pelanggan</span>
                    <span className="truncate max-w-[140px] font-medium">
                      {lastOrder.namaPelanggan}
                      {lastOrder.noHpPelanggan ? ` (${lastOrder.noHpPelanggan})` : ""}
                    </span>
                  </div>
                )}
                {lastOrder.metodeBayar === "TUNAI" && (
                  <>
                    <div className="flex justify-between text-[11px] text-gray-600">
                      <span>Uang Diterima</span>
                      <span className="tabular-nums">{formatRp(lastOrder.uangDiterima)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] font-semibold text-gray-800">
                      <span>Kembalian</span>
                      <span className="tabular-nums">{formatRp(lastOrder.kembalian)}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="my-3 border-t border-dashed border-gray-300" />
              <p className="text-[11px] font-semibold text-gray-700">
                {lastOrder.footerStruk || tenantInfo.footer_struk || "Terima Kasih Atas Kunjungan Anda"}
              </p>
            </div>

            {/* Aksi Modal Struk V2 */}
            <div className="space-y-2 print:hidden">
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsReceiptModalOpen(false)}
                  className="flex-1"
                >
                  Tutup
                </Button>
                <Button
                  type="button"
                  onClick={handlePrint}
                  className="flex-1 gap-1.5"
                >
                  <Printer size={15} aria-hidden="true" />
                  <span>Cetak Struk</span>
                </Button>
              </div>

              {/* Tombol Kirim WA & Tautan Struk Digital */}
              {lastOrder.noHpPelanggan && (
                <Button
                  type="button"
                  onClick={handleSendWhatsAppReceipt}
                  disabled={isSendingWa}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs font-semibold h-9"
                >
                  <Send size={14} />
                  <span>{isSendingWa ? "Mengirim WA..." : "Kirim Struk via WhatsApp"}</span>
                </Button>
              )}

              {lastReceiptToken && (
                <a
                  href={`/r/${lastReceiptToken}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 w-full py-1.5 text-xs font-semibold text-brand-primary hover:underline text-center"
                >
                  <ExternalLink size={13} />
                  <span>Buka Struk Digital Publik</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DRAWER RIWAYAT HARI INI & VOID (Sprint 2) */}
      {isHistoryDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-brand-overlay/50 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-brand-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-brand-line px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-brand-ink-dark">Riwayat Shift Kasir Hari Ini</h3>
                <p className="text-xs text-brand-ink-muted">Pantau transaksi atau batalkan transaksi salah (void).</p>
              </div>
              <button
                type="button"
                onClick={() => setIsHistoryDrawerOpen(false)}
                className="rounded-md p-1.5 text-brand-ink-muted hover:bg-brand-surface-alt hover:text-brand-ink-dark"
                aria-label="Tutup riwayat"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {isLoadingHistory ? (
                <div className="flex h-40 items-center justify-center text-xs text-brand-ink-muted">
                  Memuat data riwayat…
                </div>
              ) : todayOrders.length === 0 ? (
                <div className="flex h-40 flex-col items-center justify-center text-center text-xs text-brand-ink-muted">
                  <History size={28} className="mb-2 text-brand-line-strong" aria-hidden="true" />
                  <p className="font-semibold text-brand-ink-dark">Belum ada transaksi</p>
                  <p className="mt-0.5">Seluruh pesanan selesai pada shift ini akan muncul di sini.</p>
                </div>
              ) : (
                todayOrders.map((ord) => {
                  const isCancelled = ord.status === "CANCELLED";
                  return (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between rounded-lg border border-brand-line bg-brand-surface p-3 text-xs shadow-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-brand-primary">
                            #{ord.id.slice(-6).toUpperCase()}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isCancelled
                                ? "bg-danger-soft text-danger"
                                : "bg-success-soft text-success"
                            }`}
                          >
                            {isCancelled ? "Void" : "Selesai"}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-brand-ink-muted">
                          {ord.tipe} {ord.table ? `(Meja ${ord.table.nomor_meja})` : ""} · {ord.metode_bayar}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`font-bold tabular-nums ${isCancelled ? "line-through opacity-50" : "text-brand-ink-dark"}`}>
                          {formatRp(ord.total)}
                        </span>
                        {!isCancelled && (
                          <button
                            type="button"
                            onClick={() => openVoidModal(ord)}
                            className="rounded border border-danger/30 bg-danger-soft px-2 py-1 text-[11px] font-semibold text-danger hover:bg-danger hover:text-white transition-colors"
                            title="Batalkan pesanan ini"
                          >
                            Void
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI VOID POS (Sprint 2) */}
      {isVoidModalOpen && orderToVoid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-overlay/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-xl border border-brand-line bg-brand-surface shadow-md overflow-hidden">
            <div className="flex items-center justify-between border-b border-brand-line px-5 py-4 bg-danger-soft/40">
              <div className="flex items-center gap-2 text-danger">
                <AlertTriangle size={18} aria-hidden="true" />
                <h3 className="text-base font-bold text-danger">Void Pesanan POS</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsVoidModalOpen(false)}
                className="rounded-md p-1.5 text-brand-ink-muted hover:bg-brand-surface-alt hover:text-brand-ink-dark"
                aria-label="Tutup modal void"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleConfirmVoid} className="p-5 space-y-4">
              <p className="text-xs text-brand-ink-muted leading-relaxed">
                Batalkan pesanan <strong className="text-brand-ink-dark font-semibold">#{orderToVoid.id.slice(-6).toUpperCase()}</strong> ({formatRp(orderToVoid.total)}).
                Stok bahan baku akan dikembalikan dan kas laci shift akan disesuaikan.
              </p>

              <div>
                <label htmlFor="posVoidReason" className="mb-1.5 block text-xs font-semibold text-brand-ink-dark">
                  Alasan Pembatalan (Wajib)
                </label>
                <Input
                  id="posVoidReason"
                  type="text"
                  required
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder="Contoh: Pelanggan ganti pesanan / salah menu"
                  className="h-10 text-sm"
                  autoFocus
                />
              </div>

              {/* V2: Otorisasi PIN Manager (FR-205 Skenario 2) */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <Lock size={14} className="text-amber-700" />
                  <span>Otorisasi PIN Manager (Wajib)</span>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-amber-900">
                    Pilih Manager / Owner
                  </label>
                  <select
                    value={selectedApproverId}
                    onChange={(e) => setSelectedApproverId(e.target.value)}
                    className="h-8 w-full rounded border border-amber-300 bg-white px-2 text-xs text-brand-ink-dark outline-none"
                  >
                    {approvers.map((app) => (
                      <option key={app.id} value={app.id}>
                        {app.name} ({app.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-amber-900">
                    Masukkan 6-Digit PIN
                  </label>
                  <Input
                    type="password"
                    maxLength={6}
                    required
                    value={approvalPin}
                    onChange={(e) => setApprovalPin(e.target.value)}
                    placeholder="••••••"
                    className="h-8 text-center font-mono tracking-widest text-sm bg-white border-amber-300"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsVoidModalOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingVoid}
                  className="bg-danger text-white hover:bg-danger/90"
                >
                  {isSubmittingVoid ? "Memproses…" : "Konfirmasi Void"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DIALOG PIN APPROVAL REUSABLE (V2 - FR-205 & FR-211) */}
      {isPinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-overlay/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-xl border border-brand-line bg-brand-surface p-5 shadow-md space-y-4">
            <div className="flex items-center gap-2 text-brand-primary">
              <Lock size={20} />
              <h3 className="text-base font-bold text-brand-ink-dark">Persetujuan PIN Manager</h3>
            </div>
            <p className="text-xs text-brand-ink-muted leading-relaxed">
              {pinPromptMessage || "Tindakan ini memerlukan otorisasi PIN 6-digit dari Manager atau Owner."}
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (onPinApproved) {
                  onPinApproved(approvalPin);
                  setIsPinModalOpen(false);
                  setApprovalPin("");
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-brand-ink-dark">
                  Pilih Manager / Owner
                </label>
                <select
                  value={selectedApproverId}
                  onChange={(e) => setSelectedApproverId(e.target.value)}
                  className="h-9 w-full rounded border border-brand-line bg-brand-surface px-2.5 text-xs text-brand-ink-dark"
                >
                  {approvers.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.name} ({app.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-brand-ink-dark">
                  6-Digit PIN Approval
                </label>
                <Input
                  type="password"
                  maxLength={6}
                  required
                  autoFocus
                  value={approvalPin}
                  onChange={(e) => setApprovalPin(e.target.value)}
                  placeholder="••••••"
                  className="h-10 text-center font-mono tracking-widest text-base"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsPinModalOpen(false);
                    setApprovalPin("");
                  }}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  className="bg-brand-primary text-white font-semibold"
                >
                  Setujui
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TUTUP SHIFT */}
      {isCloseShiftModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-overlay/50 backdrop-blur-xs p-4 print:hidden">
          <div className="w-full max-w-sm rounded-xl border border-brand-line bg-brand-surface p-5 shadow-md sm:p-6">
            <h3 className="text-base font-bold text-brand-ink-dark">Tutup Shift Kasir</h3>
            <p className="mt-1 text-xs text-brand-ink-muted leading-relaxed">
              Hitung uang fisik di laci kasir untuk rekonsiliasi dengan kas sistem.
            </p>

            <form onSubmit={handleCloseShift} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="kasFisik"
                  className="mb-1.5 block text-xs font-semibold text-brand-ink-dark"
                >
                  Total Uang Fisik Laci (Rp)
                </label>
                <Input
                  id="kasFisik"
                  type="number"
                  required
                  min="0"
                  value={kasFisik}
                  onChange={(e) => setKasFisik(e.target.value)}
                  placeholder="Jumlah uang kas di laci"
                  className="h-10 text-sm tabular-nums"
                  autoFocus
                />
              </div>

              <div className="flex gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCloseShiftModalOpen(false)}
                  className="flex-1"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  className="flex-1"
                >
                  Tutup Shift
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
