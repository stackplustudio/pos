"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Store,
  CheckCircle2,
  ShieldCheck,
  User,
  Phone,
  Mail,
  Lock,
} from "lucide-react";
import { api } from "@/lib/axios";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Cookies from "js-cookie";

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    nama_bisnis: "",
    email: "",
    no_hp: "",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    try {
      const response = await api.post("/auth/register", formData);

      // Simpan token & profil user
      Cookies.set("token", response.data.access_token, { expires: 1 });
      localStorage.setItem("user", JSON.stringify(response.data.user));

      toast.success("Registrasi berhasil! Selamat datang di NusaKasir.");
      router.push("/dashboard");
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && !error.response) {
        const networkError = "Gagal terhubung ke server backend (port 3001). Pastikan API sedang berjalan.";
        setErrorMsg(networkError);
        toast.error(networkError);
        return;
      }

      const message =
        axios.isAxiosError<{ message?: unknown }>(error) &&
        typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : "Gagal mendaftarkan akun. Silakan periksa kembali data Anda.";

      setErrorMsg(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    window.location.href = `${apiUrl}/auth/google`;
  };

  return (
    <div className="mx-auto grid min-h-screen w-full max-w-5xl items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_440px] lg:gap-14 lg:px-8 font-sans">
      {/* Kolom Kiri: Branding & Value Proposition */}
      <section className="mx-auto w-full max-w-lg">
        <Link
          href="/"
          className="mb-8 inline-flex h-10 items-center gap-2.5 text-brand-ink-dark transition-colors hover:text-brand-primary"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-brand-primary text-white shadow-xs">
            <Store size={20} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-brand-ink-dark">
            NusaKasir<span className="text-brand-primary">.</span>
          </span>
        </Link>

        <h1 className="mb-4 text-3xl font-bold tracking-tight text-brand-ink-dark sm:text-4xl">
          Mulai kelola bisnis F&amp;B Anda lebih modern
        </h1>
        <p className="text-sm leading-relaxed text-brand-ink-muted">
          Daftarkan bisnis F&amp;B Anda dalam hitungan detik. Nikmati fitur kasir POS lengkap,
          kalkulasi HPP resep otomatis, dan laporan laba rugi real-time.
        </p>

        <div className="mt-8 space-y-3 hidden sm:block">
          <div className="flex items-start gap-3 rounded-xl border border-brand-line bg-brand-surface p-4 shadow-xs">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-primary-soft text-brand-primary">
              <CheckCircle2 size={16} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-brand-ink-dark">
                Otomatis Menjadi Owner Outlet
              </p>
              <p className="mt-0.5 text-[11px] text-brand-ink-muted leading-relaxed">
                Akses penuh ke modul inventori, resep menu, kasir POS, dan laporan keuangan.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-brand-line bg-brand-surface p-4 shadow-xs">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success">
              <ShieldCheck size={16} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-brand-ink-dark">
                Multi-Tenant Terisolasi Aman
              </p>
              <p className="mt-0.5 text-[11px] text-brand-ink-muted leading-relaxed">
                Data master dan transaksi kasir bisnis Anda terisolasi dengan enkripsi JWT &amp; RBAC.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Kolom Kanan: Card Form Pendaftaran */}
      <section
        aria-labelledby="register-heading"
        className="w-full rounded-2xl border border-brand-line bg-brand-surface p-6 shadow-sm sm:p-8"
      >
        <div className="mb-6">
          <h2
            id="register-heading"
            className="text-xl font-bold tracking-tight text-brand-ink-dark"
          >
            Daftar Akun Baru
          </h2>
          <p className="mt-1 text-xs text-brand-ink-muted">
            Lengkapi data diri dan nama outlet bisnis Anda di bawah ini.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-danger/30 bg-danger-soft p-3 text-xs text-danger leading-relaxed"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-3.5">
          <div>
            <label
              htmlFor="namaPemilik"
              className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-brand-ink-dark"
            >
              <User size={13} className="text-brand-primary" aria-hidden="true" />
              <span>Nama Lengkap Pemilik</span>
            </label>
            <Input
              id="namaPemilik"
              type="text"
              required
              placeholder="Contoh: Budi Cahyono"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="h-10 text-xs"
            />
          </div>

          <div>
            <label
              htmlFor="namaBisnis"
              className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-brand-ink-dark"
            >
              <Store size={13} className="text-brand-primary" aria-hidden="true" />
              <span>Nama Outlet / Bisnis</span>
            </label>
            <Input
              id="namaBisnis"
              type="text"
              required
              placeholder="Contoh: Kopi Senja Bahagia"
              value={formData.nama_bisnis}
              onChange={(e) => setFormData({ ...formData, nama_bisnis: e.target.value })}
              className="h-10 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="emailRegister"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-brand-ink-dark"
              >
                <Mail size={13} className="text-brand-primary" aria-hidden="true" />
                <span>Email Bisnis</span>
              </label>
              <Input
                id="emailRegister"
                type="email"
                required
                placeholder="nama@bisnis.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="h-10 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="noHpRegister"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-brand-ink-dark"
              >
                <Phone size={13} className="text-brand-primary" aria-hidden="true" />
                <span>No. WhatsApp</span>
              </label>
              <Input
                id="noHpRegister"
                type="text"
                placeholder="08123456789"
                value={formData.no_hp}
                onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
                className="h-10 text-xs"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="passwordRegister"
              className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-brand-ink-dark"
            >
              <Lock size={13} className="text-brand-primary" aria-hidden="true" />
              <span>Kata Sandi</span>
            </label>
            <div className="relative">
              <Input
                id="passwordRegister"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                placeholder="Minimal 6 karakter"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="h-10 pr-10 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-brand-ink-muted transition-colors hover:text-brand-ink-dark"
              >
                {showPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="h-10 w-full mt-2 rounded-lg bg-brand-primary text-xs font-semibold text-white shadow-xs hover:bg-brand-primary-dark"
          >
            {isLoading ? "Mendaftarkan Bisnis…" : "Daftar Akun Bisnis"}
          </Button>
        </form>

        <div className="my-4 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-brand-line" />
          <span className="text-xs text-brand-ink-muted">atau</span>
          <span className="h-px flex-1 bg-brand-line" />
        </div>

        {/* Tombol Daftar via Google */}
        <button
          type="button"
          onClick={handleGoogleAuth}
          className="inline-flex h-10 w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-lg border border-brand-line bg-brand-surface px-4 text-xs font-medium text-brand-ink-dark transition-colors duration-150 hover:bg-brand-surface-alt focus-visible:ring-2 focus-visible:ring-brand-primary"
        >
          <svg aria-hidden="true" viewBox="0 0 48 48" className="size-4 shrink-0">
            <path
              fill="#4285F4"
              d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"
            />
            <path
              fill="#34A853"
              d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"
            />
            <path
              fill="#FBBC05"
              d="M12.6 27.5a12 12 0 0 1 0-7v-5.3H5.8a20 20 0 0 0 0 17.6l6.8-5.3Z"
            />
            <path
              fill="#EA4335"
              d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6 29.5 4 24 4A20 20 0 0 0 5.8 15.2l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4Z"
            />
          </svg>
          <span>Daftar dengan Google</span>
        </button>

        <div className="mt-5 border-t border-brand-line pt-4 text-center text-xs text-brand-ink-muted">
          <span>Sudah memiliki akun outlet? </span>
          <Link
            href="/auth/login"
            className="font-semibold text-brand-primary hover:underline"
          >
            Masuk di sini
          </Link>
        </div>

        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-ink-muted transition-colors hover:text-brand-primary"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke beranda</span>
        </Link>
      </section>
    </div>
  );
}
