"use client";

import { useState, useEffect, useCallback, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/axios";
import { toast } from "react-hot-toast";
import {
  ShoppingCart,
  ArrowLeft,
  LockKeyhole,
  Tag,
  X,
  Plus,
  Minus,
  Trash2,
  Wallet,
  QrCode,
  Banknote,
  UtensilsCrossed,
  ShoppingBag,
  History,
  WifiOff,
  RefreshCw,
  ChefHat,
  User,
  Share2,
  Award,
  BookOpen,
  Search,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { ModalSurface } from "@/components/ui/modal-surface";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { EmptyState, LoadingState, ErrorState } from "@/components/ui/state-views";
import { formatRupiah } from "@/lib/format";
import {
  QrisModal,
  DiscountModal,
  ReceiptModal,
  HistoryDrawer,
  VoidModal,
  PinApprovalModal,
  CloseShiftModal,
  type CartItem,
  type Discount,
  type OrderReceipt,
  type TodayOrder,
  type ApproverUser,
  type TenantInfo,
} from "@/components/pos/PosModals";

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
  category?: { id: string; nama_kategori: string } | null;
}

interface Table {
  id: string;
  nomor_meja: string;
  area: string | null;
  status: string;
}

interface Shift {
  id: string;
  modal_awal: number;
  kas_sistem: number;
  waktu_buka: string;
}

interface ChannelConfig {
  id: string;
  channel: string;
  nama?: string;
  markupPersen?: number;
  komisiPersen?: number;
  commissionBps?: number;
  isActive: boolean;
}

interface LoyaltyProgram {
  minSpend: number;
  stampsForReward: number;
  rewardNote: string;
  isActive: boolean;
}

function subscribeViewport(callback: () => void) {
  const query = window.matchMedia("(min-width: 1024px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

export default function POSPage() {
  const router = useRouter();
  const isDesktop = useSyncExternalStore(subscribeViewport, () => window.matchMedia("(min-width: 1024px)").matches, () => false);

  // Menu & Keranjang
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [isLoadingMenus, setIsLoadingMenus] = useState(true);
  const [menuError, setMenuError] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [isProcessing, setIsProcessing] = useState(false);

  // Mobile sheet state untuk keranjang (< lg)
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);

  // Mode Layanan & Meja
  const [orderType, setOrderType] = useState<"TAKEAWAY" | "DINE_IN">("TAKEAWAY");
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTableId, setSelectedTableId] = useState("");
  const [channels, setChannels] = useState<ChannelConfig[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<string>("DIRECT");
  const [channelPrices, setChannelPrices] = useState<Record<string, number>>({});
  const [isLoadingPrices, setIsLoadingPrices] = useState(false);

  // Metode Pembayaran
  const [metodeBayar, setMetodeBayar] = useState<"TUNAI" | "QRIS" | "KASBON">("TUNAI");
  const [uangDiterima, setUangDiterima] = useState("");
  const [isQrisModalOpen, setIsQrisModalOpen] = useState(false);

  // Approval PIN
  const [approvers, setApprovers] = useState<ApproverUser[]>([]);
  const [selectedApproverId, setSelectedApproverId] = useState("");
  const [approvalPin, setApprovalPin] = useState("");
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinPromptMessage, setPinPromptMessage] = useState("");
  const [onPinApproved, setOnPinApproved] = useState<((pin: string) => void) | null>(null);

  // Loyalty & WhatsApp
  const [loyaltyProgram, setLoyaltyProgram] = useState<LoyaltyProgram | null>(null);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [lastReceiptToken, setLastReceiptToken] = useState<string | null>(null);
  const [isSendingWa, setIsSendingWa] = useState(false);

  // Shift
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [isLoadingShift, setIsLoadingShift] = useState(true);
  const [shiftError, setShiftError] = useState("");
  const [isSubmittingShift, setIsSubmittingShift] = useState(false);
  const [modalAwal, setModalAwal] = useState("");
  const [kasFisik, setKasFisik] = useState("");
  const [isCloseShiftModalOpen, setIsCloseShiftModalOpen] = useState(false);

  // Diskon & Struk
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [selectedDiscount, setSelectedDiscount] = useState<Discount | null>(null);
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState<OrderReceipt | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // Riwayat & Void
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [todayOrders, setTodayOrders] = useState<TodayOrder[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isVoidModalOpen, setIsVoidModalOpen] = useState(false);
  const [orderToVoid, setOrderToVoid] = useState<TodayOrder | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [isSubmittingVoid, setIsSubmittingVoid] = useState(false);

  // Pengaturan Tenant
  const [tenantInfo, setTenantInfo] = useState<TenantInfo>({
    nama_bisnis: "StackPlus POS",
    alamat: "",
    no_hp: "",
    pajak_persen: 11,
    lebar_printer: 58,
    footer_struk: "Terima kasih atas kunjungan Anda!",
  });

  // Pelanggan
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [isCustomerExpanded, setIsCustomerExpanded] = useState(false);

  // Offline Queue
  const [isOffline, setIsOffline] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineOrder[]>([]);
  const [isSyncingOffline, setIsSyncingOffline] = useState(false);

  const checkActiveShift = useCallback(async () => {
    setShiftError("");
    try {
      const res = await api.get("/shifts/active");
      setActiveShift(res.data);
    } catch {
      setShiftError("Status shift gagal dimuat. Coba lagi sebelum membuka shift baru.");
      console.error("Gagal mengecek shift");
    } finally {
      setIsLoadingShift(false);
    }
  }, []);

  const fetchTables = useCallback(async () => {
    try {
      const res = await api.get("/tables");
      setTables(res.data);
    } catch {
      console.error("Gagal memuat data meja");
    }
  }, []);

  const syncOfflineOrders = useCallback(async () => {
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
      } catch {
        remainingQueue.push(pending);
      }
    }

    setOfflineQueue(remainingQueue);
    try {
      localStorage.setItem("nusakasir_offline_orders", JSON.stringify(remainingQueue));
    } catch {
      // ignore storage error
    }

    setIsSyncingOffline(false);
    if (successCount > 0) {
      toast.success(`${successCount} pesanan offline berhasil disinkronkan!`);
      checkActiveShift();
      fetchTables();
    }
  }, [checkActiveShift, fetchTables]);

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
        if (u.role === "DAPUR" || u.role === "STAFF_DAPUR") {
          router.push("/dashboard/kds");
          return;
        }
      } catch {
        // ignore
      }
    }

    checkActiveShift();
    fetchTables();

    api.get("/settings").then((res) => {
      if (res.data) {
        setTenantInfo({
          nama_bisnis: res.data.nama_bisnis || "StackPlus POS",
          alamat: res.data.alamat || "",
          no_hp: res.data.no_hp || "",
          pajak_persen: res.data.pajak_persen !== undefined ? res.data.pajak_persen : 11,
          lebar_printer: res.data.lebar_printer || 58,
          footer_struk: res.data.footer_struk || "Terima kasih atas kunjungan Anda!",
        });
      }
    }).catch(() => {});

    api.get("/menu-items").then((res) => {
      setMenus((res.data || []).filter((m: MenuItem) => m.status));
    }).catch(() => {
      setMenuError("Katalog gagal dimuat. Coba muat ulang sebelum menambahkan pesanan.");
      toast.error("Gagal memuat katalog menu");
    }).finally(() => setIsLoadingMenus(false));

    api.get("/discounts?activeOnly=true").then((res) => {
      setDiscounts(res.data || []);
    }).catch(() => {});

    api.get("/channels").then((res) => {
      setChannels(res.data || []);
    }).catch(() => {});

    api.get("/audit/approvers").then((res) => {
      const list = res.data || [];
      setApprovers(list);
      if (list.length > 0) setSelectedApproverId(list[0].id);
    }).catch(() => {});

    api.get("/loyalty/program").then((res) => {
      setLoyaltyProgram(res.data);
    }).catch(() => {});

    setIsOffline(typeof navigator !== "undefined" ? !navigator.onLine : false);

    const handleOnline = () => {
      setIsOffline(false);
      toast.success("Koneksi online pulih.");
      syncOfflineOrders();
    };

    const handleOffline = () => {
      setIsOffline(true);
      toast.error("Koneksi terputus. Mode offline POS aktif.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    try {
      const savedQueue = localStorage.getItem("nusakasir_offline_orders");
      if (savedQueue) {
        setOfflineQueue(JSON.parse(savedQueue));
      }
    } catch {
      // ignore
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [router, checkActiveShift, fetchTables, syncOfflineOrders]);

  // Kategori unik dari menu yang tersedia
  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of menus) {
      if (m.category?.id && m.category?.nama_kategori) {
        map.set(m.category.id, m.category.nama_kategori);
      }
    }
    return Array.from(map.entries()).map(([id, nama]) => ({ id, nama }));
  }, [menus]);

  // Filter menu berdasarkan pencarian dan kategori
  const filteredMenus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menus.filter((m) => {
      const matchCategory =
        selectedCategory === "ALL" || m.category?.id === selectedCategory;
      const matchQuery = !q || m.nama.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [menus, searchQuery, selectedCategory]);

  const activeChannelConfig = channels.find((c) => c.channel === selectedChannel);
  const channelMarkup = activeChannelConfig?.markupPersen ?? 0;

  const getMenuPriceForChannel = (menu: MenuItem) => {
    const basePrice = Number(menu.harga_jual);
    if (selectedChannel !== "DIRECT" && channelPrices[menu.id] !== undefined) return Number(channelPrices[menu.id]);
    if (!channelMarkup || channelMarkup === 0) return basePrice;
    return Math.round(basePrice * (1 + channelMarkup / 100));
  };

  const handleSelectChannel = async (channel: string) => {
    if (channel === selectedChannel || isLoadingPrices) return;
    setIsLoadingPrices(true);
    try {
      const prices: Record<string, number> = {};
      if (channel !== "DIRECT") {
        const response = await api.get(`/channels/${channel}/prices`);
        for (const item of response.data) prices[item.menuItemId] = Number(item.price);
      }
      const markup = channels.find((config) => config.channel === channel)?.markupPersen ?? 0;
      setCart((previous) => previous.map((item) => {
        const base = Number(menus.find((menu) => menu.id === item.id)?.harga_jual ?? item.harga_jual);
        return { ...item, harga_jual: prices[item.id] ?? Math.round(base * (1 + markup / 100)) };
      }));
      setChannelPrices(prices);
      setSelectedChannel(channel);
    } catch {
      toast.error("Harga channel gagal dimuat. Channel pesanan belum diubah.");
    } finally {
      setIsLoadingPrices(false);
    }
  };

  const addToCart = (menu: MenuItem) => {
    const adjustedPrice = getMenuPriceForChannel(menu);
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
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.qty + delta;
            return newQty > 0 ? { ...item, qty: newQty } : null;
          }
          return item;
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingShift(true);
    try {
      const res = await api.post("/shifts/open", {
        modal_awal: parseInt(modalAwal, 10) || 0,
      });
      setActiveShift(res.data);
      toast.success("Shift kasir berhasil dibuka.");
    } catch {
      toast.error("Gagal membuka shift kasir.");
    } finally {
      setIsSubmittingShift(false);
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift) return;
    setIsSubmittingShift(true);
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
      toast.error("Gagal menutup shift kasir.");
    } finally {
      setIsSubmittingShift(false);
    }
  };

  const handleClearTable = async (tableId: string) => {
    try {
      await api.patch(`/tables/${tableId}`, { status: "KOSONG" });
      toast.success("Status meja berhasil diubah menjadi Kosong.");
      fetchTables();
    } catch {
      toast.error("Gagal mengosongkan meja.");
    }
  };

  const fetchTodayOrders = async () => {
    setIsLoadingHistory(true);
    try {
      const res = await api.get("/orders");
      setTodayOrders(res.data || []);
    } catch {
      toast.error("Gagal memuat riwayat transaksi.");
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const openHistoryDrawer = () => {
    setIsHistoryDrawerOpen(true);
    fetchTodayOrders();
  };

  // Kalkulasi Pembayaran
  const subtotal = cart.reduce((sum, item) => sum + item.harga_jual * item.qty, 0);

  let diskonNominal = 0;
  if (selectedDiscount) {
    diskonNominal =
      selectedDiscount.tipe === "PERSENTASE"
        ? Math.round(subtotal * (selectedDiscount.nilai / 100))
        : selectedDiscount.nilai;
  }

  const taxRate = (tenantInfo.pajak_persen ?? 11) / 100;
  const subtotalSetelahDiskon = Math.max(0, subtotal - diskonNominal);
  const pajak = Math.round(subtotalSetelahDiskon * taxRate);
  const total = subtotalSetelahDiskon + pajak;

  const komisiPersen =
    activeChannelConfig?.komisiPersen ??
    (activeChannelConfig?.commissionBps ? activeChannelConfig.commissionBps / 100 : 0);
  const commissionAmount = activeChannelConfig
    ? Math.round(subtotal * (komisiPersen / 100))
    : 0;

  const estimatedStamps =
    loyaltyProgram?.isActive && loyaltyProgram?.minSpend > 0
      ? Math.floor(total / loyaltyProgram.minSpend)
      : 0;

  const nominalUangDiterima = parseInt(uangDiterima, 10) || 0;
  const kembalian = Math.max(0, nominalUangDiterima - total);
  const totalItemsInCart = cart.reduce((sum, item) => sum + item.qty, 0);

  const handleCheckout = async (approverPinValue?: string) => {
    if (cart.length === 0) return;

    if (orderType === "DINE_IN" && !selectedTableId) {
      toast.error("Pilih nomor meja terlebih dahulu untuk pesanan Dine-In.");
      return;
    }

    if (metodeBayar === "TUNAI" && nominalUangDiterima < total) {
      toast.error("Jumlah uang tunai yang diterima kurang dari total tagihan.");
      return;
    }

    if (metodeBayar === "KASBON" && (!customerName.trim() || !customerPhone.trim())) {
      toast.error("Nama dan No. WhatsApp pelanggan wajib diisi untuk transaksi kasbon.");
      setIsCustomerExpanded(true);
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
      tipe:
        selectedChannel !== "DIRECT"
          ? selectedChannel
          : orderType === "DINE_IN"
          ? "Dine-In"
          : "Takeaway",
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
    setLastOrderId(null);
    setLastReceiptToken(null);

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
      } catch {
        // ignore
      }

      toast.success("Transaksi disimpan offline. Struk siap dicetak.");
      setLastOrder(receiptData);
      setCart([]);
      setSelectedDiscount(null);
      setCustomerName("");
      setCustomerPhone("");
      setMarketingConsent(false);
      setUangDiterima("");
      setIsMobileCartOpen(false);
      setIsReceiptModalOpen(true);
      setIsProcessing(false);
      return;
    }

    try {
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

      if (customerPhone.trim() && loyaltyProgram?.isActive && estimatedStamps > 0) {
        try {
          await api.post("/loyalty/stamps/add", {
            orderId: createdOrder.id,
            orderTotal: total,
            customerName: customerName.trim() || undefined,
            customerPhone: customerPhone.trim(),
            marketingConsent,
          });
          toast.success(`+${estimatedStamps} stempel loyalitas ditambahkan.`);
        } catch {
          // ignore
        }
      }

      toast.success("Transaksi berhasil dicatat.");
      setLastOrder(receiptData);
      setCart([]);
      setSelectedDiscount(null);
      setCustomerName("");
      setCustomerPhone("");
      setMarketingConsent(false);
      setUangDiterima("");
      setIsMobileCartOpen(false);
      checkActiveShift();
      fetchTables();
      setIsReceiptModalOpen(true);
    } catch (err: unknown) {
      const error = err as { response?: { status?: number; data?: { message?: string } } };
      const msg = error?.response?.data?.message || "";

      if (error?.response?.status === 403 && msg.includes("PIN")) {
        setPinPromptMessage(msg);
        setOnPinApproved(() => (pin: string) => {
          handleCheckout(pin);
        });
        setIsPinModalOpen(true);
        setIsProcessing(false);
        return;
      }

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
        } catch {
          // ignore
        }

        toast.success("Koneksi terputus. Transaksi disimpan offline.");
        setLastOrder(receiptData);
        setCart([]);
        setSelectedDiscount(null);
        setUangDiterima("");
        setIsMobileCartOpen(false);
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
      toast.error("Nomor WhatsApp pelanggan belum diisi.");
      return;
    }
    if (!lastOrderId) {
      toast.error("Transaksi offline perlu disinkronkan sebelum struk WhatsApp dapat dikirim.");
      return;
    }

    setIsSendingWa(true);
    try {
      const response = await api.post("/whatsapp/send-receipt", {
        orderId: lastOrderId,
        toPhone: lastOrder.noHpPelanggan,
      });
      if (!response.data.queued) { toast.error("Nomor WhatsApp belum valid. Struk belum dikirim."); return; }
      setLastReceiptToken(response.data.receiptToken || null);
      toast.success("Struk WhatsApp masuk antrean pengiriman.");
    } catch {
      const digits = lastOrder.noHpPelanggan.replace(/\D/g, "");
      const cleanPhone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
      const receiptUrl = lastReceiptToken
        ? `${window.location.origin}/r/${lastReceiptToken}`
        : "";
      const waMsg = `Terima kasih telah berkunjung di ${tenantInfo.nama_bisnis}.\n${lastOrder.items.map((item) => `${item.qty} × ${item.nama}: ${formatRupiah(item.harga_jual * item.qty)}`).join("\n")}\nTotal: ${formatRupiah(lastOrder.total)}${receiptUrl ? `\nStruk digital: ${receiptUrl}` : ""}`;
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(waMsg)}`, "_blank");
    } finally {
      setIsSendingWa(false);
    }
  };

  const handleConfirmVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderToVoid || !voidReason.trim()) {
      toast.error("Alasan pembatalan (void) wajib diisi.");
      return;
    }
    if (!selectedApproverId || !approvalPin) {
      toast.error("Pilih Manager dan masukkan 6-digit PIN Approval.");
      return;
    }

    setIsSubmittingVoid(true);
    try {
      await api.post("/audit/verify-pin", {
        approverId: selectedApproverId,
        pin: approvalPin,
        action: "VOID_TRANSACTION",
        targetId: orderToVoid.id,
        reason: voidReason.trim(),
      });

      await api.post(`/orders/${orderToVoid.id}/void`, {
        alasan: voidReason.trim(),
      });

      toast.success(
        `Transaksi #${orderToVoid.id.slice(-6).toUpperCase()} berhasil di-void.`
      );
      setIsVoidModalOpen(false);
      setApprovalPin("");
      fetchTodayOrders();
      checkActiveShift();
      fetchTables();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || "Gagal membatalkan transaksi / PIN salah.");
    } finally {
      setIsSubmittingVoid(false);
    }
  };

  if (isLoadingShift) {
    return (
      <div className="flex h-screen items-center justify-center bg-brand-background">
        <LoadingState label="Memuat layar kasir..." />
      </div>
    );
  }

  if (!activeShift && shiftError) return <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 p-4"><h1 className="text-xl font-semibold">Layar kasir</h1><ErrorState message={shiftError} onRetry={checkActiveShift} /><a href="/dashboard" className="text-sm text-brand-primary underline">Kembali ke dashboard</a></main>;

  // Layar Buka Shift
  if (!activeShift) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-background p-4 font-sans print:hidden">
        <div className="w-full max-w-sm rounded-2xl border border-brand-line bg-brand-surface p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-brand-primary-soft text-brand-primary">
            <LockKeyhole size={24} aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-brand-ink-dark">Buka Shift Kasir</h1>
          <p className="mt-1 text-sm text-brand-ink-muted">
            Masukkan jumlah modal kas laci awal untuk memulai sesi transaksi.
          </p>

          <form onSubmit={handleOpenShift} className="mt-6 space-y-4 text-left">
            <div>
              <label
                htmlFor="modalAwal"
                className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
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
            <Button type="submit" size="lg" className="w-full" disabled={isSubmittingShift} aria-busy={isSubmittingShift}>
              {isSubmittingShift ? "Membuka shift..." : "Mulai Bertugas"}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mt-5 inline-flex h-10 items-center gap-1.5 text-xs font-medium text-brand-ink-muted hover:text-brand-primary"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Kembali ke dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  // Komponen Panel Keranjang (dipakai di desktop side-panel & mobile sheet)
  const cartPanelContent = (
    <div className="pos-workspace flex h-full flex-col overflow-y-auto bg-brand-surface">
      {/* Header Keranjang & Switch Layanan */}
      <div className="border-b border-brand-line p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart size={18} className="text-brand-primary" aria-hidden="true" />
            <h2 className="text-base font-bold text-brand-ink-dark">Pesanan Aktif</h2>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="primary" size="sm">
              {totalItemsInCart} item
            </Badge>
            <button
              type="button"
              onClick={() => setIsMobileCartOpen(false)}
              className="inline-flex size-10 items-center justify-center rounded-lg text-brand-ink-muted hover:bg-brand-surface-alt lg:hidden"
              aria-label="Tutup keranjang"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Channel Selector */}
        {channels.some((c) => c.isActive) && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => handleSelectChannel("DIRECT")}
              disabled={isLoadingPrices || isProcessing}
              aria-pressed={selectedChannel === "DIRECT"}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                selectedChannel === "DIRECT"
                  ? "bg-brand-primary text-white"
                  : "border border-brand-line bg-brand-surface-alt text-brand-ink-dark hover:bg-brand-line"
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
                  onClick={() => handleSelectChannel(ch.channel)}
                  disabled={isLoadingPrices || isProcessing}
                  aria-pressed={selectedChannel === ch.channel}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                    selectedChannel === ch.channel
                      ? "bg-brand-primary text-white"
                      : "border border-brand-line bg-brand-surface-alt text-brand-ink-dark hover:bg-brand-line"
                  }`}
                >
                  <Share2 size={12} aria-hidden="true" />
                  <span>{ch.nama || ch.channel}</span>
                  {(ch.markupPersen ?? 0) > 0 && (
                    <span className="text-[11px] opacity-85">+{ch.markupPersen}%</span>
                  )}
                </button>
              ))}
          </div>
        )}

        {/* Toggle Layanan */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-brand-line bg-brand-surface-alt p-1">
          <button
            type="button"
            onClick={() => {
              setOrderType("TAKEAWAY");
              setSelectedTableId("");
            }}
            aria-pressed={orderType === "TAKEAWAY"}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
              orderType === "TAKEAWAY"
                ? "bg-brand-surface text-brand-primary shadow-sm"
                : "text-brand-ink-muted hover:text-brand-ink-dark"
            }`}
          >
            <ShoppingBag size={15} aria-hidden="true" />
            <span>Takeaway</span>
          </button>
          <button
            type="button"
            onClick={() => setOrderType("DINE_IN")}
            aria-pressed={orderType === "DINE_IN"}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
              orderType === "DINE_IN"
                ? "bg-brand-surface text-brand-primary shadow-sm"
                : "text-brand-ink-muted hover:text-brand-ink-dark"
            }`}
          >
            <UtensilsCrossed size={15} aria-hidden="true" />
            <span>Dine-In</span>
          </button>
        </div>

        {/* Selector Meja */}
        {orderType === "DINE_IN" && (
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <label htmlFor="tableSelect" className="mb-1.5 block text-sm font-medium text-brand-ink-dark">
                Pilih Meja
              </label>
              <Select
                id="tableSelect"
                value={selectedTableId}
                onChange={(e) => setSelectedTableId(e.target.value)}
              >
                <option value="" disabled>
                  Pilih Nomor Meja...
                </option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    Meja {t.nomor_meja} {t.area ? `(${t.area})` : ""} ·{" "}
                    {t.status === "TERISI" ? "Terisi" : "Kosong"}
                  </option>
                ))}
              </Select>
            </div>
            {selectedTableId &&
              tables.find((t) => t.id === selectedTableId)?.status === "TERISI" && (
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  onClick={() => handleClearTable(selectedTableId)}
                >
                  Kosongkan
                </Button>
              )}
          </div>
        )}

        {/* Pelanggan */}
        <div className="border-t border-brand-line pt-2.5">
          <button
            type="button"
            onClick={() => setIsCustomerExpanded(!isCustomerExpanded)}
            aria-expanded={isCustomerExpanded}
            aria-controls="pos-customer-fields"
            className="flex min-h-9 w-full items-center justify-between text-xs font-medium text-brand-ink-muted hover:text-brand-ink-dark"
          >
            <span className="flex items-center gap-1.5">
              <User size={14} className="text-brand-primary" aria-hidden="true" />
              <span>
                {customerName ? `Pelanggan: ${customerName}` : "Data Pelanggan (Opsional)"}
              </span>
            </span>
            <span className="font-semibold text-brand-primary">
              {isCustomerExpanded ? "Tutup" : customerName ? "Ubah" : "Tambah"}
            </span>
          </button>

          {isCustomerExpanded && (
            <div id="pos-customer-fields" className="mt-2 grid grid-cols-1 gap-3 rounded-xl border border-brand-line bg-brand-background p-3 sm:grid-cols-2">
              <div>
                <label htmlFor="customerNameInput" className="mb-1.5 block text-sm font-medium text-brand-ink-dark">
                  Nama Pelanggan
                </label>
                <Input
                  id="customerNameInput"
                  autoComplete="name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama Pelanggan"
                  className="h-10 text-xs"
                />
              </div>
              <div>
                <label htmlFor="customerPhoneInput" className="mb-1.5 block text-sm font-medium text-brand-ink-dark">
                  No WhatsApp
                </label>
                <Input
                  id="customerPhoneInput"
                  autoComplete="tel"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="No WA (0812...)"
                  className="h-10 text-xs"
                />
              </div>

              <div className="space-y-1.5 border-t border-brand-line pt-2 sm:col-span-2">
                <label className="flex items-center gap-2 text-xs text-brand-ink-dark">
                  <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(e) => setMarketingConsent(e.target.checked)}
                    className="size-4 rounded border-brand-line-strong text-brand-primary"
                  />
                  <span>Pelanggan setuju menerima promo WhatsApp</span>
                </label>

                {estimatedStamps > 0 && (
                  <div className="flex items-center gap-1.5 rounded-md bg-brand-primary-soft px-2.5 py-1 text-xs font-semibold text-brand-primary-dark">
                    <Award size={14} aria-hidden="true" />
                    <span>Berhak +{estimatedStamps} stempel loyalitas</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Daftar Item Keranjang */}
      <div className="min-h-32 flex-1 shrink-0 overflow-y-auto p-4 space-y-2.5 lg:min-h-40">
        {cart.length === 0 ? (
          <EmptyState
            icon={<ShoppingCart size={24} aria-hidden="true" />}
            title="Keranjang kosong"
            description="Tambahkan menu dari katalog untuk mulai mencatat pesanan."
          />
        ) : (
          cart.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-brand-line bg-brand-background p-3"
            >
              <div className="pos-cart-line">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-brand-ink-dark leading-snug">
                    {item.nama}
                  </h3>
                  <p className="mt-0.5 text-sm font-bold text-brand-primary tabular-nums">
                    {formatRupiah(item.harga_jual * item.qty)}
                  </p>
                </div>

                {/* Touch-friendly stepper (40-44px) */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, -1)}
                    disabled={isProcessing}
                    className="inline-flex size-10 items-center justify-center rounded-lg border border-brand-line-strong bg-brand-surface text-brand-ink-dark hover:bg-brand-surface-alt active:scale-95"
                    aria-label={`Kurangi jumlah ${item.nama}`}
                  >
                    <Minus size={16} aria-hidden="true" />
                  </button>
                  <span aria-live="polite" className="w-7 text-center text-sm font-bold tabular-nums text-brand-ink-dark">
                    {item.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, 1)}
                    disabled={isProcessing}
                    className="inline-flex size-10 items-center justify-center rounded-lg border border-brand-line-strong bg-brand-surface text-brand-ink-dark hover:bg-brand-surface-alt active:scale-95"
                    aria-label={`Tambah jumlah ${item.nama}`}
                  >
                    <Plus size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCart((prev) => prev.filter((i) => i.id !== item.id))}
                    className="inline-flex size-10 items-center justify-center rounded-lg text-danger hover:bg-danger-soft"
                    aria-label={`Hapus ${item.nama}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                placeholder="Catatan (cth: es sedikit, pedas)..."
                value={item.catatan}
                onChange={(e) => {
                  const val = e.target.value;
                  setCart((prev) =>
                    prev.map((i) => (i.id === item.id ? { ...i, catatan: val } : i))
                  );
                }}
                aria-label={`Catatan untuk ${item.nama}`}
                className="mt-2 h-9 w-full rounded-md border border-brand-line bg-brand-surface px-2.5 text-xs text-brand-ink-dark placeholder:text-brand-ink-muted focus-visible:border-brand-primary"
              />
            </div>
          ))
        )}
      </div>

      {/* Kalkulasi & Pembayaran */}
      <div className="border-t border-brand-line bg-brand-surface p-4 space-y-3">
        <button
          type="button"
          onClick={() => setIsDiscountModalOpen(true)}
          className="flex h-10 w-full items-center justify-between rounded-lg border border-brand-line bg-brand-surface-alt px-3 text-xs font-medium text-brand-ink-dark hover:bg-brand-line/60"
        >
          <span className="flex items-center gap-2">
            <Tag size={15} className="text-brand-primary" aria-hidden="true" />
            <span>{selectedDiscount ? selectedDiscount.nama : "Pilih Voucher / Promo"}</span>
          </span>
          {selectedDiscount ? (
            <span className="font-bold text-success tabular-nums">
              -{formatRupiah(diskonNominal)}
            </span>
          ) : (
            <span className="text-brand-ink-muted">Pilih</span>
          )}
        </button>

        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-brand-ink-muted">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatRupiah(subtotal)}</span>
          </div>
          {diskonNominal > 0 && (
            <div className="flex justify-between font-medium text-success">
              <span>Diskon</span>
              <span className="tabular-nums">-{formatRupiah(diskonNominal)}</span>
            </div>
          )}
          <div className="flex justify-between text-brand-ink-muted">
            <span>Pajak ({tenantInfo.pajak_persen}%)</span>
            <span className="tabular-nums">{formatRupiah(pajak)}</span>
          </div>
          <div className="flex justify-between border-t border-brand-line pt-2 text-base font-bold text-brand-ink-dark">
            <span>Total</span>
            <span className="text-lg text-brand-primary tabular-nums">
              {formatRupiah(total)}
            </span>
          </div>
        </div>

        {/* Metode Pembayaran */}
        <div className="space-y-2 border-t border-brand-line pt-2">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "TUNAI", label: "Tunai", icon: Banknote },
                { id: "QRIS", label: "QRIS", icon: QrCode },
                { id: "KASBON", label: "Kasbon", icon: BookOpen },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = metodeBayar === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMetodeBayar(id)}
                  aria-pressed={active}
                  className={`flex h-11 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                    active
                      ? id === "KASBON"
                        ? "border-warning bg-warning-soft text-warning"
                        : "border-brand-primary bg-brand-primary-soft text-brand-primary-dark"
                      : "border-brand-line bg-brand-surface text-brand-ink-dark hover:bg-brand-surface-alt"
                  }`}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {metodeBayar === "TUNAI" ? (
            <div className="space-y-2 rounded-xl border border-brand-line bg-brand-background p-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="uangDiterimaInput"
                  className="text-xs font-semibold text-brand-ink-dark"
                >
                  Uang Diterima
                </label>
                <span
                  className={`text-xs font-bold tabular-nums ${
                    nominalUangDiterima < total ? "text-danger-dark" : "text-success"
                  }`}
                >
                  {nominalUangDiterima >= total
                    ? `Kembali: ${formatRupiah(kembalian)}`
                    : "Uang kurang"}
                </span>
              </div>
              <Input
                id="uangDiterimaInput"
                type="number"
                min="0"
                step="1000"
                value={uangDiterima}
                onChange={(e) => setUangDiterima(e.target.value)}
                placeholder="Masukkan nominal tunai"
                className="h-11 text-base font-bold tabular-nums"
              />
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setUangDiterima(String(total))}
                  className="h-9 rounded-lg border border-brand-primary/30 bg-brand-primary-soft text-xs font-semibold text-brand-primary-dark hover:bg-brand-primary hover:text-white"
                >
                  Pas
                </button>
                {[20000, 50000, 100000].map((nom) => (
                  <button
                    key={nom}
                    type="button"
                    onClick={() => setUangDiterima(String(nom))}
                    className="h-9 rounded-lg border border-brand-line bg-brand-surface text-xs font-medium text-brand-ink-dark hover:bg-brand-surface-alt tabular-nums"
                  >
                    {nom / 1000}rb
                  </button>
                ))}
              </div>
            </div>
          ) : metodeBayar === "QRIS" ? (
            <div className="flex items-center justify-between rounded-xl border border-brand-line bg-brand-background p-3 text-xs">
              <div className="flex items-center gap-2.5">
                <QrCode size={20} className="text-brand-primary" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-brand-ink-dark">Pembayaran QRIS</p>
                  <p className="text-brand-ink-muted">Tampilkan kode QR ke pelanggan</p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsQrisModalOpen(true)}
              >
                Buka QR
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-warning/30 bg-warning-soft p-3 text-xs text-warning">
              <p className="font-semibold">Dicatat ke Buku Kasbon Pelanggan</p>
              <p className="mt-0.5 opacity-90">
                Wajib isi Nama &amp; No. WhatsApp pelanggan. Melebihi batas kredit butuh PIN Manager.
              </p>
            </div>
          )}
        </div>

        <Button
          type="button"
          size="lg"
          onClick={() => handleCheckout()}
          disabled={
            cart.length === 0 ||
            isProcessing ||
            isLoadingPrices ||
            (metodeBayar === "TUNAI" && nominalUangDiterima < total) ||
            (orderType === "DINE_IN" && !selectedTableId)
          }
          aria-busy={isProcessing}
          className="h-12 w-full text-base font-bold"
        >
          <Wallet size={18} aria-hidden="true" />
          <span>
            {isProcessing
              ? "Memproses..."
              : isOffline
              ? `Simpan Offline (${formatRupiah(total)})`
              : `Bayar ${formatRupiah(total)}`}
          </span>
        </Button>
      </div>
    </div>
  );

  return (
    <main className="pos-workspace flex overflow-hidden bg-brand-background font-sans text-brand-ink print:bg-white">
      {/* AREA KIRI: Katalog Menu & Navigasi Kasir */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden lg:border-r lg:border-brand-line print:hidden">
        {/* Topbar Kasir */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-brand-line bg-brand-surface px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-brand-line bg-brand-surface text-brand-ink-dark hover:bg-brand-surface-alt"
              title="Kembali ke Dashboard"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-brand-ink-dark">
                Kasir POS
              </h1>
              <p className="truncate text-xs text-brand-ink-muted tabular-nums">
                Kas Laci:{" "}
                <strong className="font-semibold text-brand-primary">
                  {formatRupiah(activeShift.kas_sistem)}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.open("/dashboard/kds", "_blank")}
              title="Buka monitor Kitchen Display System"
              aria-label="Buka monitor dapur"
            >
              <ChefHat size={15} className="text-brand-primary" aria-hidden="true" />
              <span className="hidden md:inline">Dapur (KDS)</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openHistoryDrawer}
              aria-label="Riwayat transaksi"
            >
              <History size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Riwayat</span>
            </Button>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setIsCloseShiftModalOpen(true)}
              aria-label="Tutup shift"
            >
              <LockKeyhole size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Tutup Shift</span>
            </Button>
          </div>
        </header>

        {/* Banner Mode Offline */}
        {(isOffline || offlineQueue.length > 0) && (
          <div
            className={`flex items-center justify-between gap-3 border-b px-4 py-2.5 text-xs font-medium ${
              isOffline
                ? "border-warning/30 bg-warning-soft text-warning"
                : "border-brand-primary/20 bg-brand-primary-soft text-brand-primary-dark"
            }`}
          >
            <div className="flex items-center gap-2">
              <WifiOff size={16} className="shrink-0" aria-hidden="true" />
              <span>
                {isOffline
                  ? "Mode offline aktif. Transaksi disimpan lokal dan disinkronkan saat koneksi pulih."
                  : `${offlineQueue.length} transaksi offline siap disinkronkan.`}
              </span>
            </div>
            {!isOffline && offlineQueue.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isSyncingOffline}
                onClick={syncOfflineOrders}
              >
                <RefreshCw
                  size={13}
                  className={isSyncingOffline ? "motion-safe:animate-spin" : ""}
                  aria-hidden="true"
                />
                <span>{isSyncingOffline ? "Sinkron..." : "Sinkronkan"}</span>
              </Button>
            )}
          </div>
        )}

        {/* Toolbar Pencarian & Filter Kategori (Touch-friendly) */}
        <div className="border-b border-brand-line bg-brand-surface px-4 py-3 sm:px-6 space-y-2.5">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-ink-muted"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu cepat..."
              aria-label="Cari menu"
              className="h-11 pl-9 pr-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex size-8 items-center justify-center rounded-md text-brand-ink-muted hover:bg-brand-surface-alt"
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                aria-pressed={selectedCategory === "ALL"}
                className={`inline-flex h-9 shrink-0 items-center rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                  selectedCategory === "ALL"
                    ? "bg-brand-primary text-white"
                    : "border border-brand-line bg-brand-surface-alt text-brand-ink-dark hover:bg-brand-line"
                }`}
              >
                Semua ({menus.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  aria-pressed={selectedCategory === cat.id}
                  className={`inline-flex h-9 shrink-0 items-center rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                    selectedCategory === cat.id
                      ? "bg-brand-primary text-white"
                      : "border border-brand-line bg-brand-surface-alt text-brand-ink-dark hover:bg-brand-line"
                  }`}
                >
                  {cat.nama}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Grid Menu Touch-First */}
        <h2 className="sr-only">Pilihan menu kasir</h2>
        <div className="flex-1 overflow-y-auto p-4 pb-24 sm:p-6 lg:pb-6">
          {menuError ? <ErrorState message={menuError} onRetry={() => {
            setIsLoadingMenus(true);
            setMenuError("");
            api.get("/menu-items").then((response) => setMenus(response.data.filter((menu: MenuItem) => menu.status))).catch(() => setMenuError("Katalog gagal dimuat. Coba lagi.")).finally(() => setIsLoadingMenus(false));
          }} /> : isLoadingMenus ? <LoadingState label="Memuat katalog menu..." /> : filteredMenus.length === 0 ? (
            <EmptyState
              icon={<Search size={24} aria-hidden="true" />}
              title="Menu tidak ditemukan"
              description={
                searchQuery
                  ? `Tidak ada menu yang cocok dengan "${searchQuery}".`
                  : "Belum ada menu aktif yang tersedia untuk dijual."
              }
              action={
                (searchQuery || selectedCategory !== "ALL") && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("ALL");
                    }}
                  >
                    Reset filter
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {filteredMenus.map((menu) => {
                const inCart = cart.find((c) => c.id === menu.id);
                const displayPrice = getMenuPriceForChannel(menu);
                return (
                  <button
                    key={menu.id}
                    type="button"
                    onClick={() => addToCart(menu)}
                    disabled={isProcessing || isLoadingPrices}
                    className={`group relative flex min-h-[112px] flex-col justify-between rounded-xl border p-3.5 text-left transition-colors duration-100 active:scale-[0.98] ${
                      inCart
                        ? "border-brand-primary bg-brand-primary-soft/50"
                        : "border-brand-line bg-brand-surface hover:border-brand-primary"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-brand-ink-dark line-clamp-2 leading-snug">
                        {menu.nama}
                      </h3>
                      {inCart && (
                        <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-brand-primary px-1.5 text-xs font-bold text-white tabular-nums">
                          {inCart.qty}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between pt-2 border-t border-brand-line">
                      <span className="text-sm font-bold text-brand-primary tabular-nums">
                        {formatRupiah(displayPrice)}
                      </span>
                      <span className="flex size-8 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-primary group-hover:bg-brand-primary group-hover:text-white transition-colors">
                        <Plus size={16} aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Bottom Cart Bar untuk Mobile/Tablet (< lg) */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-line bg-brand-surface p-3 shadow-lg lg:hidden">
          <button
            type="button"
            onClick={() => setIsMobileCartOpen(true)}
            className="flex h-12 w-full items-center justify-between rounded-xl bg-brand-primary px-4 text-white transition-colors hover:bg-brand-primary-dark"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingCart size={18} aria-hidden="true" />
              <span className="text-sm font-semibold">
                Keranjang ({totalItemsInCart} item)
              </span>
            </div>
            <span className="text-base font-bold tabular-nums">
              {formatRupiah(total)}
            </span>
          </button>
        </div>
      </div>

      {/* AREA KANAN: Desktop Side Panel Keranjang */}
      <aside
        aria-label="Panel keranjang dan pembayaran"
        className="hidden w-[360px] xl:w-[400px] 2xl:w-[420px] shrink-0 lg:block print:hidden"
      >
        {isDesktop && cartPanelContent}
      </aside>

      {/* Mobile Full-Height Sheet untuk Keranjang */}
      {isMobileCartOpen && !isDesktop && (
        <ModalSurface title="Keranjang dan pembayaran" onClose={() => setIsMobileCartOpen(false)} className="mobile-cart-dialog">
          {cartPanelContent}
        </ModalSurface>
      )}

      {/* Modals & Drawers */}
      <QrisModal
        open={isQrisModalOpen}
        onClose={() => setIsQrisModalOpen(false)}
        total={total}
        isProcessing={isProcessing}
        onConfirmPaid={() => {
          setIsQrisModalOpen(false);
          handleCheckout();
        }}
      />

      <DiscountModal
        open={isDiscountModalOpen}
        onClose={() => setIsDiscountModalOpen(false)}
        discounts={discounts}
        onSelectDiscount={(d) => {
          setSelectedDiscount(d);
          setIsDiscountModalOpen(false);
        }}
        onClearDiscount={() => {
          setSelectedDiscount(null);
          setIsDiscountModalOpen(false);
        }}
      />

      <ReceiptModal
        open={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        lastOrder={lastOrder}
        tenantInfo={tenantInfo}
        lastReceiptToken={lastReceiptToken}
        isSendingWa={isSendingWa}
        onSendWhatsApp={handleSendWhatsAppReceipt}
        onPrint={() => window.print()}
      />

      <HistoryDrawer
        open={isHistoryDrawerOpen}
        onClose={() => setIsHistoryDrawerOpen(false)}
        isLoading={isLoadingHistory}
        orders={todayOrders}
        onVoidClick={(ord) => {
          setOrderToVoid(ord);
          setVoidReason("");
          setIsVoidModalOpen(true);
        }}
      />

      <VoidModal
        open={isVoidModalOpen}
        onClose={() => setIsVoidModalOpen(false)}
        orderToVoid={orderToVoid}
        voidReason={voidReason}
        setVoidReason={setVoidReason}
        approvers={approvers}
        selectedApproverId={selectedApproverId}
        setSelectedApproverId={setSelectedApproverId}
        approvalPin={approvalPin}
        setApprovalPin={setApprovalPin}
        isSubmitting={isSubmittingVoid}
        onSubmit={handleConfirmVoid}
      />

      <PinApprovalModal
        open={isPinModalOpen}
        onClose={() => {
          setIsPinModalOpen(false);
          setApprovalPin("");
        }}
        message={pinPromptMessage}
        approvers={approvers}
        selectedApproverId={selectedApproverId}
        setSelectedApproverId={setSelectedApproverId}
        approvalPin={approvalPin}
        setApprovalPin={setApprovalPin}
        onApprove={(pin) => {
          if (onPinApproved) {
            onPinApproved(pin);
            setIsPinModalOpen(false);
            setApprovalPin("");
          }
        }}
      />

      <CloseShiftModal
        open={isCloseShiftModalOpen}
        onClose={() => setIsCloseShiftModalOpen(false)}
        kasFisik={kasFisik}
        setKasFisik={setKasFisik}
        onSubmit={handleCloseShift}
        isSubmitting={isSubmittingShift}
      />
    </main>
  );
}
