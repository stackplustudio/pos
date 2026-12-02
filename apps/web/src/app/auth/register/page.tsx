"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { ArrowLeft, Eye, EyeOff, ShieldAlert } from "lucide-react";
import { api } from "@/lib/axios";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Cookies from "js-cookie";
import { BrandLogo } from "@/components/BrandLogo";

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

      Cookies.set("token", response.data.access_token, { expires: 1 });
      localStorage.setItem("user", JSON.stringify(response.data.user));

      toast.success("Registrasi berhasil! Selamat datang di StackPlus POS.");
      router.push("/dashboard");
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && !error.response) {
        const networkError =
          "Belum dapat terhubung. Periksa koneksi internet, lalu coba daftarkan outlet lagi.";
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
    <main className="flex min-h-dvh flex-col items-center justify-center bg-brand-background px-4 py-8 font-sans">
      <div className="w-full max-w-[480px]">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-lg focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            <BrandLogo variant="light" priority />
          </Link>

          <Link
            href="/"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand-ink-muted transition-colors hover:text-brand-primary"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Beranda</span>
          </Link>
        </div>

        <section
          aria-labelledby="register-heading"
          className="w-full rounded-2xl border border-brand-line bg-brand-surface p-6 shadow-sm sm:p-8"
        >
          <div className="mb-6">
            <h1
              id="register-heading"
              className="text-2xl font-bold tracking-tight text-brand-ink-dark"
            >
              Daftarkan outlet baru
            </h1>
            <p className="mt-1 text-sm text-brand-ink-muted">
              Buat akun owner untuk mulai mengelola kasir, menu, dan stok bahan baku.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-xs text-danger-dark leading-relaxed"
            >
              <ShieldAlert
                size={16}
                className="mt-0.5 shrink-0 text-danger"
                aria-hidden="true"
              />
              <p>{errorMsg}</p>
            </div>
          )}

          <form onSubmit={handleRegister} aria-busy={isLoading} className="space-y-4">
            <div>
              <label
                htmlFor="namaPemilik"
                className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
              >
                Nama lengkap pemilik
              </label>
              <Input
                id="namaPemilik"
                  name="name"
                  autoComplete="name"
                type="text"
                required
                placeholder="Nama lengkap Anda"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="h-11"
              />
            </div>

            <div>
              <label
                htmlFor="namaBisnis"
                className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
              >
                Nama outlet / bisnis
              </label>
              <Input
                id="namaBisnis"
                  name="organization"
                  autoComplete="organization"
                type="text"
                required
                  placeholder="Nama outlet Anda"
                value={formData.nama_bisnis}
                onChange={(e) =>
                  setFormData({ ...formData, nama_bisnis: e.target.value })
                }
                className="h-11"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="emailRegister"
                  className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
                >
                  Email bisnis
                </label>
                <Input
                  id="emailRegister"
                    name="email"
                    autoComplete="email"
                  type="email"
                  required
                  placeholder="nama@bisnis.com"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="h-11"
                />
              </div>

              <div>
                <label
                  htmlFor="noHpRegister"
                  className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
                >
                  No. WhatsApp
                </label>
                <Input
                  id="noHpRegister"
                    name="tel"
                    autoComplete="tel"
                  type="tel"
                    placeholder="Nomor WhatsApp aktif"
                  value={formData.no_hp}
                  onChange={(e) =>
                    setFormData({ ...formData, no_hp: e.target.value })
                  }
                  className="h-11"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="passwordRegister"
                className="mb-1.5 block text-sm font-medium text-brand-ink-dark"
              >
                Kata sandi
              </label>
              <div className="relative">
                <Input
                  id="passwordRegister"
                    name="password"
                    autoComplete="new-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="Minimal 6 karakter"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  className="h-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                    aria-pressed={showPassword}
                  aria-label={
                    showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                  }
                  className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-brand-ink-muted transition-colors hover:text-brand-ink-dark"
                >
                  {showPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={isLoading}
              aria-busy={isLoading}
              className="w-full"
            >
                {isLoading ? "Mendaftarkan outlet..." : "Buat akun outlet"}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-brand-line" />
            <span className="text-xs text-brand-ink-muted">atau</span>
            <span className="h-px flex-1 bg-brand-line" />
          </div>

          <button
            type="button"
            onClick={handleGoogleAuth}
              disabled={isLoading}
            className="inline-flex h-11 w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-lg border border-brand-line-strong bg-brand-surface px-4 text-sm font-medium text-brand-ink-dark transition-colors duration-150 hover:bg-brand-surface-alt"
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

          <p className="mt-6 border-t border-brand-line pt-4 text-center text-xs text-brand-ink-muted">
            Sudah memiliki akun outlet?{" "}
            <Link
              href="/auth/login"
              className="font-semibold text-brand-primary hover:underline"
            >
                Masuk ke akun outlet
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
