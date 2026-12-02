"use client";

import React from "react";
import {
  Printer,
  Send,
  ExternalLink,
  History,
  AlertTriangle,
  Lock,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { EmptyState, LoadingState } from "@/components/ui/state-views";
import { formatRupiah } from "@/lib/format";
import { ModalSurface } from "@/components/ui/modal-surface";

export interface CartItem {
  id: string;
  nama: string;
  harga_jual: number;
  status: boolean;
  qty: number;
  catatan: string;
}

export interface Discount {
  id: string;
  nama: string;
  tipe: string;
  nilai: number;
}

export interface OrderReceipt {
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

export interface TodayOrder {
  id: string;
  tipe: string;
  status: string;
  total: number;
  metode_bayar: string;
  createdAt: string;
  table?: { nomor_meja: string } | null;
}

export interface ApproverUser {
  id: string;
  name: string;
  role: string;
}

export interface TenantInfo {
  nama_bisnis: string;
  alamat?: string | null;
  no_hp?: string | null;
  pajak_persen: number;
  lebar_printer: number;
  footer_struk?: string | null;
}

export function QrisModal({
  open,
  onClose,
  total,
  isProcessing,
  onConfirmPaid,
}: {
  open: boolean;
  onClose: () => void;
  total: number;
  isProcessing: boolean;
  onConfirmPaid: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Pembayaran QRIS outlet"
      description="Gunakan kode QRIS resmi yang tersedia di outlet."
      size="sm"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Tutup
          </Button>
          <Button
            type="button"
            onClick={onConfirmPaid}
            disabled={isProcessing}
            aria-busy={isProcessing}
            className="flex-1"
          >
            Sudah Bayar
          </Button>
        </>
      }
    >
      <div className="text-center">
        <p className="rounded-lg border border-warning bg-warning-soft p-4 text-sm text-warning">Minta pelanggan memindai QRIS outlet. Konfirmasikan setelah pembayaran diterima di akun merchant.</p>
        <p className="mt-3 text-lg font-bold text-brand-primary tabular-nums">
          {formatRupiah(total)}
        </p>
      </div>
    </Dialog>
  );
}

export function DiscountModal({
  open,
  onClose,
  discounts,
  onSelectDiscount,
  onClearDiscount,
}: {
  open: boolean;
  onClose: () => void;
  discounts: Discount[];
  onSelectDiscount: (d: Discount) => void;
  onClearDiscount: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Pilih Voucher atau Diskon"
      size="sm"
      footer={
        <Button type="button" variant="outline" onClick={onClearDiscount}>
          Hapus Diskon
        </Button>
      }
    >
      {discounts.length === 0 ? (
        <p className="py-6 text-center text-sm text-brand-ink-muted">
          Tidak ada promo aktif saat ini.
        </p>
      ) : (
        <div className="space-y-2">
          {discounts.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDiscount(d)}
              className="flex min-h-12 w-full items-center justify-between rounded-lg border border-brand-line bg-brand-surface px-4 py-3 text-left transition-colors hover:border-brand-primary hover:bg-brand-primary-soft"
            >
              <span className="text-sm font-semibold text-brand-ink-dark">{d.nama}</span>
              <span className="text-sm font-bold text-brand-primary tabular-nums">
                {d.tipe === "PERSENTASE"
                  ? `${d.nilai}%`
                  : `-${formatRupiah(d.nilai)}`}
              </span>
            </button>
          ))}
        </div>
      )}
    </Dialog>
  );
}

export function ReceiptModal({
  open,
  onClose,
  lastOrder,
  tenantInfo,
  lastReceiptToken,
  isSendingWa,
  onSendWhatsApp,
  onPrint,
}: {
  open: boolean;
  onClose: () => void;
  lastOrder: OrderReceipt | null;
  tenantInfo: TenantInfo;
  lastReceiptToken: string | null;
  isSendingWa: boolean;
  onSendWhatsApp: () => void;
  onPrint: () => void;
}) {
  if (!open || !lastOrder) return null;

  return (
    <ModalSurface title="Struk transaksi" onClose={onClose} className="receipt-dialog">
      <div
        className={`w-full mx-auto rounded-xl border border-brand-line bg-white p-5 shadow-lg print:rounded-none print:border-none print:shadow-none print:p-0 ${
          lastOrder.lebarPrinter === 80 ? "max-w-[340px]" : "max-w-[300px]"
        }`}
      >
        <div className="mb-5 text-center font-mono text-xs text-brand-ink-dark print:mb-0">
          <h2 className="text-base font-bold text-brand-ink-dark">
            {tenantInfo.nama_bisnis || "StackPlus POS"}
          </h2>
          {tenantInfo.alamat && (
            <p className="mt-0.5 text-[11px] text-brand-ink-muted leading-tight">
              {tenantInfo.alamat}
            </p>
          )}
          {tenantInfo.no_hp && (
            <p className="mt-0.5 text-[11px] text-brand-ink-muted">
              Telp/WA: {tenantInfo.no_hp}
            </p>
          )}
          <p className="mt-1 text-[11px] text-brand-ink-muted">
            Struk Transaksi Penjualan
          </p>
          <p className="mt-0.5 text-[11px] text-brand-ink-muted">{lastOrder.waktu}</p>
          <p className="mt-0.5 text-[11px] font-semibold text-brand-ink">
            {lastOrder.tipe}{" "}
            {lastOrder.nomorMeja ? `· Meja ${lastOrder.nomorMeja}` : ""}
          </p>

          <div className="my-3 border-t border-dashed border-brand-line-strong" />

          <div className="space-y-1.5 text-left">
            {lastOrder.items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-xs">
                <span className="truncate pr-2">
                  {item.qty}x {item.nama}
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatRupiah(item.harga_jual * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="my-3 border-t border-dashed border-brand-line-strong" />

          <div className="space-y-1 text-left text-xs font-medium">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatRupiah(lastOrder.subtotal)}</span>
            </div>
            {lastOrder.diskonNominal > 0 && (
              <div className="flex justify-between text-brand-ink-muted">
                <span>Diskon ({lastOrder.diskonNama})</span>
                <span className="tabular-nums">
                  -{formatRupiah(lastOrder.diskonNominal)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span>PB1 / Pajak ({tenantInfo.pajak_persen}%)</span>
              <span className="tabular-nums">{formatRupiah(lastOrder.pajak)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-brand-line-strong pt-1.5 text-sm font-bold">
              <span>TOTAL</span>
              <span className="tabular-nums">{formatRupiah(lastOrder.total)}</span>
            </div>
            <div className="flex justify-between pt-1 text-[11px] text-brand-ink-muted">
              <span>Metode Bayar</span>
              <span>{lastOrder.metodeBayar}</span>
            </div>
            {lastOrder.namaPelanggan && (
              <div className="flex justify-between pt-1 text-[11px] text-brand-ink-muted">
                <span>Pelanggan</span>
                <span className="truncate max-w-[150px] font-medium">
                  {lastOrder.namaPelanggan}
                  {lastOrder.noHpPelanggan ? ` (${lastOrder.noHpPelanggan})` : ""}
                </span>
              </div>
            )}
            {lastOrder.metodeBayar === "TUNAI" && (
              <>
                <div className="flex justify-between text-[11px] text-brand-ink-muted">
                  <span>Uang Diterima</span>
                  <span className="tabular-nums">
                    {formatRupiah(lastOrder.uangDiterima)}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] font-semibold text-brand-ink-dark">
                  <span>Kembalian</span>
                  <span className="tabular-nums">
                    {formatRupiah(lastOrder.kembalian)}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="my-3 border-t border-dashed border-brand-line-strong" />
          <p className="text-[11px] font-semibold text-brand-ink">
            {lastOrder.footerStruk ||
              tenantInfo.footer_struk ||
              "Terima kasih atas kunjungan Anda"}
          </p>
        </div>

        <div className="space-y-2 print:hidden">
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Selesai
            </Button>
            <Button type="button" onClick={onPrint} className="flex-1">
              <Printer size={15} aria-hidden="true" />
              <span>Cetak Struk</span>
            </Button>
          </div>

          {lastOrder.noHpPelanggan && (
            <Button
              type="button"
              onClick={onSendWhatsApp}
              disabled={isSendingWa}
              aria-busy={isSendingWa}
              className="w-full bg-success text-white hover:opacity-90"
            >
              <Send size={14} aria-hidden="true" />
              <span>
                {isSendingWa ? "Mengirim..." : "Kirim Struk via WhatsApp"}
              </span>
            </Button>
          )}

          {lastReceiptToken && (
            <a
              href={`/r/${lastReceiptToken}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-9 w-full items-center justify-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline"
            >
              <ExternalLink size={13} aria-hidden="true" />
              <span>Buka Struk Digital Publik</span>
            </a>
          )}
        </div>
      </div>
    </ModalSurface>
  );
}

export function HistoryDrawer({
  open,
  onClose,
  isLoading,
  orders,
  onVoidClick,
}: {
  open: boolean;
  onClose: () => void;
  isLoading: boolean;
  orders: TodayOrder[];
  onVoidClick: (order: TodayOrder) => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Riwayat Transaksi Hari Ini"
      description="Pantau pesanan shift aktif atau batalkan transaksi yang salah (void)."
      size="md"
    >
      {isLoading ? (
        <LoadingState label="Memuat riwayat transaksi..." />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<History size={24} aria-hidden="true" />}
          title="Belum ada transaksi"
          description="Pesanan yang selesai pada shift ini akan muncul di sini."
        />
      ) : (
        <div className="space-y-2.5">
          {orders.map((ord) => {
            const isCancelled = ord.status === "CANCELLED";
            return (
              <div
                key={ord.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-brand-line bg-brand-background p-3.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-brand-primary">
                      #{ord.id.slice(-6).toUpperCase()}
                    </span>
                    <Badge
                      size="sm"
                      variant={isCancelled ? "danger" : "success"}
                    >
                      {isCancelled ? "Void" : "Selesai"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-brand-ink-muted">
                    {ord.tipe}{" "}
                    {ord.table ? `(Meja ${ord.table.nomor_meja})` : ""} ·{" "}
                    {ord.metode_bayar}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      isCancelled
                        ? "line-through text-brand-ink-muted"
                        : "text-brand-ink-dark"
                    }`}
                  >
                    {formatRupiah(ord.total)}
                  </span>
                  {!isCancelled && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => onVoidClick(ord)}
                    >
                      Void
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Dialog>
  );
}

export function VoidModal({
  open,
  onClose,
  orderToVoid,
  voidReason,
  setVoidReason,
  approvers,
  selectedApproverId,
  setSelectedApproverId,
  approvalPin,
  setApprovalPin,
  isSubmitting,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  orderToVoid: TodayOrder | null;
  voidReason: string;
  setVoidReason: (v: string) => void;
  approvers: ApproverUser[];
  selectedApproverId: string;
  setSelectedApproverId: (v: string) => void;
  approvalPin: string;
  setApprovalPin: (v: string) => void;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}) {
  if (!orderToVoid) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Void Pesanan POS"
      description={`Batalkan transaksi #${orderToVoid.id.slice(-6).toUpperCase()} (${formatRupiah(orderToVoid.total)}). Stok bahan baku akan dikembalikan.`}
      size="sm"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-soft p-3 text-xs text-danger-dark">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
          <span>Tindakan ini memerlukan otorisasi PIN 6-digit dari Manager atau Owner.</span>
        </div>

        <div>
          <label
            htmlFor="posVoidReason"
            className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
          >
            Alasan Pembatalan
          </label>
          <Input
            id="posVoidReason"
            type="text"
            required
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
            placeholder="Contoh: Pelanggan ganti menu / salah input"
            autoFocus
          />
        </div>

        <div className="space-y-3 rounded-xl border border-brand-line bg-brand-surface-alt p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-ink-dark">
            <Lock size={14} className="text-warning" aria-hidden="true" />
            <span>Otorisasi PIN Manager</span>
          </div>

          <div>
            <label
              htmlFor="voidApprover"
              className="mb-1 block text-xs font-medium text-brand-ink-dark"
            >
              Manager / Owner
            </label>
            <Select
              id="voidApprover"
              value={selectedApproverId}
              onChange={(e) => setSelectedApproverId(e.target.value)}
            >
              {approvers.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.name} ({app.role})
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label
              htmlFor="voidPin"
              className="mb-1 block text-xs font-medium text-brand-ink-dark"
            >
              6-Digit PIN
            </label>
            <Input
              id="voidPin"
              type="password"
              maxLength={6}
              required
              value={approvalPin}
              onChange={(e) => setApprovalPin(e.target.value)}
              placeholder="••••••"
              className="text-center font-mono tracking-widest text-base"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            type="submit"
            variant="destructive"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? "Memproses..." : "Konfirmasi Void"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function PinApprovalModal({
  open,
  onClose,
  message,
  approvers,
  selectedApproverId,
  setSelectedApproverId,
  approvalPin,
  setApprovalPin,
  onApprove,
}: {
  open: boolean;
  onClose: () => void;
  message: string;
  approvers: ApproverUser[];
  selectedApproverId: string;
  setSelectedApproverId: (v: string) => void;
  approvalPin: string;
  setApprovalPin: (v: string) => void;
  onApprove: (pin: string) => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Persetujuan PIN Manager"
      description={
        message ||
        "Tindakan ini memerlukan otorisasi PIN 6-digit dari Manager atau Owner."
      }
      size="sm"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onApprove(approvalPin);
        }}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="pinApproverSelect"
            className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
          >
            Pilih Manager / Owner
          </label>
          <Select
            id="pinApproverSelect"
            value={selectedApproverId}
            onChange={(e) => setSelectedApproverId(e.target.value)}
          >
            {approvers.map((app) => (
              <option key={app.id} value={app.id}>
                {app.name} ({app.role})
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label
            htmlFor="pinApprovalInput"
            className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
          >
            6-Digit PIN Approval
          </label>
          <Input
            id="pinApprovalInput"
            type="password"
            maxLength={6}
            required
            autoFocus
            value={approvalPin}
            onChange={(e) => setApprovalPin(e.target.value)}
            placeholder="••••••"
            className="h-11 text-center font-mono tracking-widest text-base"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit">Setujui</Button>
        </div>
      </form>
    </Dialog>
  );
}

export function CloseShiftModal({
  open,
  onClose,
  kasFisik,
  setKasFisik,
  onSubmit,
  isSubmitting = false,
}: {
  open: boolean;
  onClose: () => void;
  kasFisik: string;
  setKasFisik: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isSubmitting?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Tutup Shift Kasir"
      description="Hitung uang fisik di laci kasir untuk rekonsiliasi dengan kas sistem."
      size="sm"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="kasFisik"
            className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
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
            className="h-11 text-base tabular-nums"
            autoFocus
          />
        </div>

        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Batal
          </Button>
          <Button type="submit" variant="destructive" className="flex-1" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? "Menutup shift..." : "Tutup Shift"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
