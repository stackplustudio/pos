"use client";

import { useState, useEffect, useCallback } from "react";
import { ShieldAlert, Building2, Ban, CheckCircle2, Plus } from "lucide-react";
import { api } from "@/lib/axios";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/state-views";

interface TenantCount {
  users?: number;
  orders?: number;
}

interface Tenant {
  id: string;
  nama_bisnis: string;
  status_langganan: string;
  _count?: TenantCount;
}

export default function SuperAdminPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const router = useRouter();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    nama_bisnis: "",
    alamat: "",
    owner_name: "",
    owner_email: "",
    owner_password: "",
  });

  const [pendingToggle, setPendingToggle] = useState<Tenant | null>(null);
  const [isToggling, setIsToggling] = useState(false);

  const fetchTenants = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/tenants");
      setTenants(res.data);
    } catch {
      setLoadError("Akses ditolak atau gagal memuat daftar tenant.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user.role !== "SUPER_ADMIN") {
          router.push("/dashboard");
          return;
        }
      } catch {
        router.push("/dashboard");
        return;
      }
    }
    fetchTenants();
  }, [router, fetchTenants]);

  const handleConfirmToggleStatus = async () => {
    if (!pendingToggle) return;
    const newStatus =
      pendingToggle.status_langganan === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    setIsToggling(true);
    try {
      await api.patch(`/tenants/${pendingToggle.id}/status`, { status: newStatus });
      toast.success(
        `Status ${pendingToggle.nama_bisnis} berhasil diubah menjadi ${newStatus}`
      );
      setPendingToggle(null);
      fetchTenants();
    } catch {
      toast.error("Gagal mengubah status tenant.");
    } finally {
      setIsToggling(false);
    }
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post("/tenants", formData);
      toast.success("Klien dan akun Owner berhasil dibuat.");
      setIsModalOpen(false);
      setFormData({
        nama_bisnis: "",
        alamat: "",
        owner_name: "",
        owner_email: "",
        owner_password: "",
      });
      fetchTenants();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || "Gagal mendaftarkan klien baru.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="workspace space-y-6 font-sans text-brand-ink">
        <div className="workspace-header">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert size={22} className="text-brand-primary" aria-hidden="true" />
            <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark sm:text-3xl">
                Pengelolaan bisnis
            </h1>
          </div>
          <p className="mt-1 text-sm text-brand-ink-muted">
              Kelola akses langganan dan daftarkan bisnis beserta akun pemiliknya di StackPlus POS.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="self-start sm:self-auto"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Daftarkan Klien Baru</span>
        </Button>
      </div>

      {loadError && <ErrorState message={loadError} onRetry={fetchTenants} />}

      {isLoading ? (
        <LoadingState label="Memuat daftar tenant..." />
        ) : loadError ? null : tenants.length === 0 ? (
        <EmptyState
          icon={<Building2 size={24} aria-hidden="true" />}
          title="Belum ada tenant terdaftar"
          description="Tambahkan klien bisnis baru untuk membuat akun owner dan workspace outlet."
          action={
            <Button type="button" onClick={() => setIsModalOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              <span>Daftarkan Klien Baru</span>
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-brand-line bg-brand-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-line bg-brand-surface-alt px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Building2 size={16} className="text-brand-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-brand-ink-dark">
                Daftar Klien Terdaftar
              </h2>
            </div>
            <Badge variant="primary" size="sm">
              {tenants.length} Tenant
            </Badge>
          </div>

            <div role="region" aria-label="Tabel bisnis dan status langganan" tabIndex={0} className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr className="border-b border-brand-line bg-brand-surface-alt text-xs font-semibold text-brand-ink-muted">
                  <th className="px-5 py-3">Nama Bisnis &amp; ID</th>
                  <th className="px-5 py-3 text-right">Pegawai</th>
                  <th className="px-5 py-3 text-right">Transaksi</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-line">
                {tenants.map((tenant) => {
                  const isActive = tenant.status_langganan === "ACTIVE";
                  const isSuspended = tenant.status_langganan === "SUSPENDED";
                  return (
                    <tr
                      key={tenant.id}
                      className="transition-colors hover:bg-brand-surface-alt/50"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-brand-ink-dark">
                          {tenant.nama_bisnis}
                        </p>
                          <p className="mt-0.5 max-w-xs break-all font-mono text-xs text-brand-ink-muted">
                          {tenant.id}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-brand-ink-dark">
                        {tenant._count?.users || 0}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-brand-ink-dark">
                        {tenant._count?.orders || 0}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            isActive ? "success" : isSuspended ? "danger" : "warning"
                          }
                          size="sm"
                        >
                          {isActive && <CheckCircle2 size={12} aria-hidden="true" />}
                          {isSuspended && <Ban size={12} aria-hidden="true" />}
                          <span>{tenant.status_langganan}</span>
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          type="button"
                          variant={isActive ? "outline" : "default"}
                          size="sm"
                          onClick={() => setPendingToggle(tenant)}
                        >
                          {isActive ? "Bekukan Akses" : "Aktifkan Kembali"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Daftarkan Klien Baru"
        description="Buat workspace tenant sekaligus akun Owner pertamanya."
        size="md"
      >
        <form id="create-tenant-form" onSubmit={handleCreateTenant} className="space-y-4">
          <div>
            <label
              htmlFor="tenant-name"
              className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
            >
              Nama Bisnis / Outlet
            </label>
            <Input
              id="tenant-name"
              required
              placeholder="Contoh: Kopi Nusantara"
              value={formData.nama_bisnis}
              onChange={(e) =>
                setFormData({ ...formData, nama_bisnis: e.target.value })
              }
            />
          </div>

          <div>
            <label
              htmlFor="tenant-address"
              className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
            >
              Alamat Outlet (Opsional)
            </label>
            <Input
              id="tenant-address"
              placeholder="Alamat lengkap outlet"
              value={formData.alamat}
              onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
            />
          </div>

          <div className="border-t border-brand-line pt-4">
            <p className="mb-3 text-xs font-semibold text-brand-ink-muted">
              Akun Owner Pertama
            </p>
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="owner-name"
                  className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
                >
                  Nama Owner
                </label>
                <Input
                  id="owner-name"
                  required
                  placeholder="Nama lengkap pemilik"
                  value={formData.owner_name}
                  onChange={(e) =>
                    setFormData({ ...formData, owner_name: e.target.value })
                  }
                />
              </div>

              <div>
                <label
                  htmlFor="owner-email"
                  className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
                >
                  Email Owner
                </label>
                <Input
                  id="owner-email"
                  type="email"
                  required
                  placeholder="owner@outlet.com"
                  value={formData.owner_email}
                  onChange={(e) =>
                    setFormData({ ...formData, owner_email: e.target.value })
                  }
                />
              </div>

              <div>
                <label
                  htmlFor="owner-password"
                  className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
                >
                  Kata Sandi Awal
                </label>
                <Input
                  id="owner-password"
                  type="password"
                  required
                  minLength={6}
                  placeholder="Minimal 6 karakter"
                  value={formData.owner_password}
                  onChange={(e) =>
                    setFormData({ ...formData, owner_password: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
              {isSubmitting ? "Menyimpan..." : "Simpan Klien"}
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingToggle)}
        onClose={() => setPendingToggle(null)}
        onConfirm={handleConfirmToggleStatus}
        isLoading={isToggling}
        variant={pendingToggle?.status_langganan === "ACTIVE" ? "danger" : "primary"}
        title={
          pendingToggle?.status_langganan === "ACTIVE"
            ? `Bekukan akses ${pendingToggle?.nama_bisnis}?`
            : `Aktifkan kembali ${pendingToggle?.nama_bisnis}?`
        }
        description={
          pendingToggle?.status_langganan === "ACTIVE"
            ? "Pengguna di tenant ini tidak akan dapat masuk ke aplikasi selama status dibekukan."
            : "Seluruh pengguna di tenant ini akan dapat mengakses aplikasi kembali."
        }
        confirmLabel={
          pendingToggle?.status_langganan === "ACTIVE"
            ? "Bekukan Akses"
            : "Aktifkan Kembali"
        }
      />
    </div>
  );
}
