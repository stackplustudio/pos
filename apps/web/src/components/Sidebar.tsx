"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import {
  LayoutDashboard,
  List,
  Coffee,
  Package,
  Users,
  LogOut,
  ReceiptText,
  LayoutGrid,
  Settings,
  Truck,
  Tag,
  ShoppingBag,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  ShieldCheck,
  X,
  ChefHat,
  Share2,
  LayoutTemplate,
  MessageSquare,
  ClipboardCheck,
  BookOpen,
  CalendarDays,
  Award,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import Cookies from "js-cookie";
import { BrandLogo } from "@/components/BrandLogo";

interface UserData {
  name: string;
  email: string;
  role: string;
}

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const COLLAPSE_STORAGE_KEY = "nusakasir_sidebar_collapsed";

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        setUserData(JSON.parse(userStr));
      } catch {
        // Abaikan error parse sesi lokal
      }
    }

    const savedCollapsed = localStorage.getItem(COLLAPSE_STORAGE_KEY);
    if (savedCollapsed === "true") {
      setCollapsed(true);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const main = document.getElementById("workspace-shell");
    const desktop = window.matchMedia("(min-width: 1024px)");
    if (desktop.matches) return;
    const closeOnDesktop = () => { if (desktop.matches) onClose?.(); };
    desktop.addEventListener("change", closeOnDesktop);
    main?.setAttribute("inert", "");
    const focusFrame = window.requestAnimationFrame(() => {
      sidebarRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose?.();
      }
      if (event.key === "Tab") {
        const controls = Array.from(sidebarRef.current?.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)") || []).filter((element) => element.getClientRects().length > 0);
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      desktop.removeEventListener("change", closeOnDesktop);
      window.removeEventListener("keydown", handleKeyDown);
      main?.removeAttribute("inert");
      previousFocus?.focus();
    };
  }, [isOpen, onClose]);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(COLLAPSE_STORAGE_KEY, String(next));
      return next;
    });
  };

  const handleLogout = () => {
    Cookies.remove("token");
    localStorage.removeItem("user");
    router.push("/auth/login");
  };

  const menuGroups = [
    {
      title: "Ringkasan & Penjualan",
      items: [
        { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["OWNER", "MANAGER", "KASIR"] },
        { name: "Transaksi", href: "/dashboard/orders", icon: ReceiptText, roles: ["OWNER", "MANAGER"] },
        { name: "Laporan Keuangan", href: "/dashboard/reports", icon: TrendingUp, roles: ["OWNER", "MANAGER"] },
        { name: "Pengeluaran & Laba", href: "/dashboard/expenses", icon: TrendingDown, roles: ["OWNER", "MANAGER"] },
        { name: "Multi-Channel", href: "/dashboard/channels", icon: Share2, roles: ["OWNER", "MANAGER"] },
      ],
    },
    {
      title: "Katalog & Dapur",
      items: [
        { name: "Daftar Menu", href: "/dashboard/menus", icon: Coffee, roles: ["OWNER", "MANAGER", "KASIR", "DAPUR", "STAFF_DAPUR"] },
        { name: "Kategori", href: "/dashboard/categories", icon: List, roles: ["OWNER", "MANAGER", "KASIR", "DAPUR", "STAFF_DAPUR"] },
        { name: "Template Bisnis", href: "/dashboard/templates", icon: LayoutTemplate, roles: ["OWNER", "MANAGER"] },
        { name: "Kitchen Display", href: "/dashboard/kds", icon: ChefHat, roles: ["OWNER", "MANAGER", "KASIR", "DAPUR", "STAFF_DAPUR"] },
        { name: "Meja & QR", href: "/dashboard/tables", icon: LayoutGrid, roles: ["OWNER", "MANAGER", "KASIR"] },
        { name: "Pre-Order & DP", href: "/dashboard/pre-orders", icon: CalendarDays, roles: ["OWNER", "MANAGER", "KASIR", "DAPUR", "STAFF_DAPUR"] },
      ],
    },
    {
      title: "Stok & Pengadaan",
      items: [
        { name: "Stok Bahan Baku", href: "/dashboard/inventory", icon: Package, roles: ["OWNER", "MANAGER", "DAPUR", "STAFF_DAPUR"] },
        { name: "Stok Opname", href: "/dashboard/inventory/opname", icon: ClipboardCheck, roles: ["OWNER", "MANAGER", "DAPUR", "STAFF_DAPUR"] },
        { name: "Daftar Belanja", href: "/dashboard/purchase-list", icon: ShoppingBag, roles: ["OWNER", "MANAGER"] },
        { name: "Purchase Order", href: "/dashboard/purchase-orders", icon: ShoppingBag, roles: ["OWNER", "MANAGER"] },
        { name: "Supplier", href: "/dashboard/suppliers", icon: Truck, roles: ["OWNER", "MANAGER"] },
        { name: "Alert Margin", href: "/dashboard/margins", icon: TrendingDown, roles: ["OWNER", "MANAGER"] },
      ],
    },
    {
      title: "Kontrol & Pengaturan",
      items: [
        { name: "Kasbon & Hutang", href: "/dashboard/ledgers", icon: BookOpen, roles: ["OWNER", "MANAGER", "KASIR"] },
        { name: "Loyalty & Promo", href: "/dashboard/loyalty", icon: Award, roles: ["OWNER", "MANAGER"] },
        { name: "Diskon", href: "/dashboard/discounts", icon: Tag, roles: ["OWNER", "MANAGER"] },
        { name: "Audit Kasir", href: "/dashboard/audit/cashier", icon: ShieldCheck, roles: ["OWNER", "MANAGER"] },
        { name: "Pegawai", href: "/dashboard/users", icon: Users, roles: ["OWNER", "MANAGER"] },
        { name: "Notifikasi WA", href: "/dashboard/settings/whatsapp", icon: MessageSquare, roles: ["OWNER"] },
        { name: "Pengaturan Outlet", href: "/dashboard/settings", icon: Settings, roles: ["OWNER"] },
      ],
    },
    {
      title: "System Admin",
      items: [
        { name: "SaaS Control Center", href: "/dashboard/superadmin", icon: ShieldAlert, roles: ["SUPER_ADMIN"] },
      ],
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-brand-overlay lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        ref={sidebarRef}
        id="app-navigation"
        role={isOpen ? "dialog" : undefined}
        aria-modal={isOpen || undefined}
        className={`fixed inset-y-0 left-0 z-50 flex h-full w-[280px] max-w-[85vw] flex-col border-r border-brand-line bg-brand-surface font-sans transition-transform duration-200 ease-standard lg:static lg:max-w-none lg:translate-x-0 ${
          collapsed ? "lg:w-[72px]" : "lg:w-[240px]"
        } ${isOpen ? "visible translate-x-0" : "invisible -translate-x-full lg:visible"}`}
        aria-label="Navigasi utama aplikasi"
      >
        {/* Brand Header */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-brand-line ${
            collapsed ? "justify-between px-3 lg:justify-center lg:px-2" : "justify-between px-4"
          }`}
        >
          <Link
            href="/dashboard"
            className="flex min-h-11 items-center gap-2.5 text-brand-ink-dark transition-colors hover:text-brand-primary"
            onClick={onClose}
            title="StackPlus POS Dashboard"
          >
            {collapsed ? (
              <>
                <span className="lg:hidden">
                  <BrandLogo variant="light" />
                </span>
                <span className="hidden lg:inline-flex">
                  <BrandLogo variant="mark" />
                </span>
              </>
            ) : (
              <BrandLogo variant="light" />
            )}
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-10 items-center justify-center rounded-lg text-brand-ink-muted hover:bg-brand-surface-alt hover:text-brand-ink-dark lg:hidden"
            aria-label="Tutup navigasi"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Menu modul">
          {menuGroups.map((group) => {
            const filteredItems = group.items.filter((item) =>
              item.roles.includes(userData?.role || "")
            );
            if (filteredItems.length === 0) return null;

            return (
              <div key={group.title} className="space-y-1">
                  <p className={`mb-2 px-3 text-xs font-medium text-brand-ink-muted ${collapsed ? "lg:hidden" : ""}`}>
                    {group.title}
                  </p>
                <div className="space-y-0.5">
                  {filteredItems.map((item) => {
                    const isActive =
                      item.href === "/dashboard"
                        ? pathname === "/dashboard"
                        : (pathname === item.href || pathname.startsWith(`${item.href}/`)) && !group.items.some((other) => other.href !== item.href && other.href.startsWith(`${item.href}/`) && pathname.startsWith(other.href));
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onClose}
                        title={collapsed ? item.name : undefined}
                        aria-label={collapsed ? item.name : undefined}
                        className={`group relative flex min-h-11 lg:min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150 ${
                          collapsed ? "lg:justify-center lg:px-0" : ""
                        } ${
                          isActive
                            ? "bg-brand-primary-soft text-brand-primary-dark font-semibold"
                            : "font-medium text-brand-ink hover:bg-brand-surface-alt hover:text-brand-ink-dark"
                        }`}
                        aria-current={isActive ? "page" : undefined}
                      >
                        {isActive && (
                          <span
                            className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-brand-primary"
                            aria-hidden="true"
                          />
                        )}
                        <Icon
                          size={20}
                          className={`shrink-0 transition-colors ${
                            isActive
                              ? "text-brand-primary"
                              : "text-brand-ink-muted group-hover:text-brand-ink-dark"
                          }`}
                          aria-hidden="true"
                        />
                        <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Collapse Toggle + User + Logout */}
        <div className="border-t border-brand-line p-3 space-y-2">
          <button
            type="button"
            onClick={toggleCollapse}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            className="hidden h-9 w-full items-center justify-center gap-2 rounded-lg border border-brand-line bg-brand-surface px-3 text-xs font-medium text-brand-ink-muted transition-colors hover:bg-brand-surface-alt hover:text-brand-ink-dark lg:flex"
          >
            {collapsed ? (
              <PanelLeftOpen size={16} aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose size={16} aria-hidden="true" />
                <span>Ciutkan menu</span>
              </>
            )}
          </button>

          {!collapsed ? (
            <div className="flex items-center gap-2.5 rounded-lg bg-brand-surface-alt p-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-primary-soft text-xs font-bold text-brand-primary-dark">
                {userData?.name ? userData.name.slice(0, 2).toUpperCase() : "NK"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-brand-ink-dark">
                  {userData?.name || "Pengguna"}
                </p>
                <p className="truncate text-[11px] text-brand-ink-muted">
                  {userData?.role || "Staff"}
                </p>
              </div>
            </div>
          ) : (
            <div
              className="hidden lg:flex size-10 mx-auto items-center justify-center rounded-full bg-brand-primary-soft text-xs font-bold text-brand-primary-dark"
              title={`${userData?.name || "Pengguna"} (${userData?.role || "Staff"})`}
            >
              {userData?.name ? userData.name.slice(0, 2).toUpperCase() : "NK"}
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Keluar Akun" : undefined}
            aria-label={collapsed ? "Keluar Akun" : undefined}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-brand-line bg-brand-surface px-3 text-xs font-medium text-danger-dark hover:bg-danger-soft transition-colors duration-150"
          >
            <LogOut size={15} aria-hidden="true" />
            {!collapsed && <span>Keluar Akun</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
