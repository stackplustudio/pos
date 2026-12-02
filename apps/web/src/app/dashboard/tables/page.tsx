"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, LayoutGrid, QrCode } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/axios";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorState, LoadingState } from "@/components/ui/state-views";

interface Table {
  id: string;
  tenantId: string;
  qrToken?: string | null;
  nomor_meja: string;
  area: string;
  status: string;
}

export default function TablesPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Form State
  const [nomorMeja, setNomorMeja] = useState("");
  const [area, setArea] = useState("");

  useEffect(() => {
    fetchTables();
  }, []);

  const fetchTables = async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const response = await api.get("/tables");
      setTables(response.data);
    } catch {
      setLoadError("Status meja gagal dimuat.");
      toast.error("Gagal mengambil data meja");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomorMeja) return;

    try {
      await api.post("/tables", { nomor_meja: nomorMeja, area });
      toast.success("Meja berhasil ditambahkan");
      setNomorMeja("");
      setArea("");
      fetchTables();
    } catch {
      toast.error("Gagal menambahkan meja");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/tables/${id}`);
      toast.success("Meja berhasil dihapus");
      fetchTables();
    } catch {
      toast.error("Gagal menghapus meja");
    }
  };

  return (
    <div className="workspace font-sans text-brand-ink">
      {/* Header Halaman */}
      <div className="workspace-header">
        <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark sm:text-3xl">
          Manajemen Meja
        </h1>
        <p className="mt-1 text-sm text-brand-ink-muted">
          Atur nomor, area, dan tautan menu QR untuk pesanan makan di tempat.
        </p>
        </div>
        <p className="text-sm text-brand-ink-muted" role="status">{isLoading ? "Memeriksa status meja..." : loadError ? "Status meja belum tersedia" : `${tables.filter((table) => table.status === "KOSONG").length} kosong · ${tables.filter((table) => table.status !== "KOSONG").length} terisi`}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Kolom Kiri: Form Tambah Meja */}
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-brand-line bg-brand-surface p-5 shadow-xs sticky top-20">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-brand-ink-dark">
              <Plus size={16} className="text-brand-primary" aria-hidden="true" />
              <span>Tambah Meja Baru</span>
            </h2>

            <form onSubmit={handleAddTable} className="space-y-4">
              <div>
                <label
                  htmlFor="nomorMeja"
                  className="mb-1.5 block text-xs font-semibold text-brand-ink-dark"
                >
                  Nomor Meja
                </label>
                <Input
                  id="nomorMeja"
                  type="text"
                  required
                  value={nomorMeja}
                  onChange={(e) => setNomorMeja(e.target.value)}
                  placeholder="Contoh: A1, Teras-2"
                  className="h-10 text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="areaMeja"
                  className="mb-1.5 block text-xs font-semibold text-brand-ink-dark"
                >
                  Area (Opsional)
                </label>
                <Input
                  id="areaMeja"
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="Contoh: Indoor, Outdoor"
                  className="h-10 text-xs"
                />
              </div>

              <Button
                type="submit"
                className="w-full text-xs font-semibold"
              >
                Simpan Meja
              </Button>
            </form>
          </div>
        </div>

        {/* Kolom Kanan: Grid Meja */}
        <div className="lg:col-span-2">
          {loadError ? <ErrorState message={loadError} onRetry={fetchTables} /> : isLoading ? (
            <LoadingState label="Memuat status meja..." />
          ) : tables.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-brand-line bg-brand-surface p-6 text-center text-xs text-brand-ink-muted">
              <LayoutGrid size={32} className="mb-2 text-brand-line-strong" aria-hidden="true" />
              <p className="font-semibold text-brand-ink-dark">Belum ada meja terdaftar</p>
              <p className="mt-1 text-brand-ink-muted">Isi nomor meja pada formulir tambah meja untuk mulai menerima pesanan di tempat.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-4">
              {tables.map((table) => {
                const isVacant = table.status === "KOSONG";
                return (
                  <div
                    key={table.id}
                    className="relative flex min-w-0 flex-col items-center justify-center rounded-xl border border-brand-line bg-brand-surface px-4 pb-5 pt-14"
                  >
                    <span
                      className={`absolute top-3 left-3 size-2 rounded-full ${
                        isVacant ? "bg-success" : "bg-danger"
                      }`}
                      title={isVacant ? "Meja Kosong" : "Meja Terisi"}
                      aria-hidden="true"
                    />

                    <div className="absolute top-2 right-2">
                      <button
                        type="button"
                        onClick={() => handleDelete(table.id)}
                        className="inline-flex size-11 items-center justify-center rounded-lg text-brand-ink-muted hover:bg-danger-soft hover:text-danger transition-colors"
                        aria-label={`Hapus meja ${table.nomor_meja}`}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>

                    <p className="mt-1 max-w-full break-words text-center text-2xl font-semibold tracking-tight text-brand-ink-dark">
                      {table.nomor_meja}
                    </p>
                    <p className="mt-1 rounded-md bg-brand-surface-alt px-2 py-0.5 text-[10px] font-medium text-brand-ink-muted">
                      {table.area || "Umum"}
                    </p>
                    <p className={`mt-2 text-xs font-medium ${isVacant ? "text-success" : "text-warning"}`}>{isVacant ? "Kosong" : "Terisi"}</p>

                    <Link
                      href={`/o/${encodeURIComponent(table.tenantId)}/${encodeURIComponent(table.qrToken || table.id)}`}
                      target="_blank"
                      className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-brand-line bg-brand-surface px-3 py-2 text-center text-xs font-medium text-brand-ink-dark hover:bg-brand-surface-alt transition-colors"
                      title="Buka Halaman Self-Order Tamu Meja ini"
                    >
                      <QrCode size={12} />
                      <span>Buka menu meja</span>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
