"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-hot-toast";
import Cookies from "js-cookie";
import { Store } from "lucide-react";

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");
    const userRaw = searchParams.get("user");
    const error = searchParams.get("error");

    if (error) {
      let message = "Login dengan Google gagal. Silakan coba lagi.";

      if (error === "auth_failed") {
        message = "Autentikasi Google gagal. Pastikan akun Google Anda valid.";
      } else if (error === "no_email") {
        message = "Akun Google Anda tidak memiliki email publik. Gunakan akun lain.";
      } else if (error === "suspended") {
        message = "Akses ditolak. Akun bisnis Anda sedang dibekukan.";
      }

      toast.error(message);
      router.replace("/auth/login");
      return;
    }

    if (!token || !userRaw) {
      toast.error("Respons autentikasi tidak valid. Silakan login ulang.");
      router.replace("/auth/login");
      return;
    }

    try {
      const user = JSON.parse(decodeURIComponent(userRaw));

      // Simpan token ke cookie (berlaku 1 hari)
      Cookies.set("token", token, { expires: 1, sameSite: "lax" });

      // Simpan data user ke localStorage
      localStorage.setItem("user", JSON.stringify(user));

      toast.success(`Selamat datang, ${user.name ?? "pengguna"}!`);

      // Arahkan ke dashboard sesuai role
      if (user.role === "SUPER_ADMIN") {
        router.replace("/dashboard/superadmin");
      } else {
        router.replace("/dashboard");
      }
    } catch {
      toast.error("Data pengguna tidak dapat dibaca. Silakan login ulang.");
      router.replace("/auth/login");
    }
  }, [searchParams, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 font-sans">
      <span className="flex size-12 items-center justify-center rounded-xl bg-brand-primary text-white shadow-sm">
        <Store size={24} strokeWidth={2} aria-hidden="true" />
      </span>

      <div className="flex flex-col items-center gap-2 text-center">
        <p className="text-sm font-semibold text-brand-ink-dark">Memproses login Google…</p>
        <p className="text-xs text-brand-ink-muted">Mohon tunggu, Anda akan segera diarahkan.</p>
      </div>

      {/* Spinner */}
      <span
        aria-label="Memuat"
        className="mt-2 inline-block size-5 motion-safe:animate-spin rounded-full border-2 border-brand-line border-t-brand-primary"
      />
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center font-sans text-sm text-brand-ink-muted">
          Memuat…
        </div>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}
