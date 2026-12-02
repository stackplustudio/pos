"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "react-hot-toast";
import { ArrowLeft } from "lucide-react";

export default function CreateUserPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "USER",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post("/users", formData);
      toast.success("Berhasil menambahkan pengguna baru!");
      router.push("/dashboard/users");
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error("Gagal: " + (err.response?.data?.message || "Terjadi kesalahan"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="workspace max-w-2xl font-sans text-brand-ink">
      <div className="workspace-header">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark sm:text-3xl">
            Tambah Pengguna Baru
          </h1>
          <p className="mt-1 text-sm text-brand-ink-muted">
            Buat akun staf dan tentukan hak aksesnya ke outlet.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => router.back()}
          variant="outline"
          className="gap-1.5"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Batal</span>
        </Button>
      </div>

      <div className="rounded-2xl border border-brand-line bg-brand-surface p-4 sm:p-6">
        <form onSubmit={handleSubmit} aria-busy={loading} className="space-y-5">
          <div>
            <label
              htmlFor="name"
              className="mb-1.5 block text-xs font-semibold text-brand-ink-dark"
            >
              Nama Lengkap
            </label>
            <Input
              id="name"
              type="text"
              name="name"
              autoComplete="name"
              required
              value={formData.name}
              onChange={handleChange}
              className="h-10 text-xs"
              placeholder="Masukkan nama lengkap"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-semibold text-brand-ink-dark"
            >
              Email
            </label>
            <Input
              id="email"
              type="email"
              name="email"
              autoComplete="email"
              required
              value={formData.email}
              onChange={handleChange}
              className="h-10 text-xs"
              placeholder="nama@outlet.com"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold text-brand-ink-dark"
            >
              Kata sandi
            </label>
            <Input
              id="password"
              type="password"
              name="password"
              autoComplete="new-password"
              required
              value={formData.password}
              onChange={handleChange}
              className="h-10 text-xs"
              placeholder="Minimal 6 karakter"
            />
          </div>

          <div>
            <label
              htmlFor="role"
              className="mb-1.5 block text-xs font-semibold text-brand-ink-dark"
            >
              Hak akses
            </label>
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="h-10 w-full rounded-md border border-brand-line-strong bg-brand-surface px-3 text-xs text-brand-ink-dark outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              <option value="USER">User Reguler</option>
              <option value="ADMIN">Administrator</option>
              <option value="KASIR">Kasir</option>
              <option value="MANAGER">Manager outlet</option>
              <option value="STAFF_DAPUR">Staf dapur</option>
              <option value="DAPUR">Dapur</option>
            </select>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-brand-line pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={loading}
            >
              {loading ? "Menyimpan…" : "Simpan Pengguna"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
