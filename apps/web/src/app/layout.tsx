import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./tokens.css";
import "./globals.css";
import "./base.css";
import "./workspace.css";
import { Toaster } from "react-hot-toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "StackPlus POS | Sistem Kasir dan Inventori F&B",
  description:
    "Sistem kasir, dapur, dan kontrol inventori bahan baku untuk operasional bisnis F&B dari StackPlus Studio.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={`${inter.variable} font-sans antialiased bg-brand-background text-brand-ink selection:bg-brand-primary-soft selection:text-brand-primary-dark`}>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "var(--brand-surface)",
              color: "var(--brand-ink-dark)",
              border: "1px solid var(--brand-line)",
              borderRadius: "12px",
              boxShadow: "var(--shadow-md)",
              fontSize: "14px",
            },
            success: {
              iconTheme: {
                primary: "var(--success)",
                secondary: "var(--success-soft)",
              },
            },
            error: {
              iconTheme: {
                primary: "var(--danger)",
                secondary: "var(--danger-soft)",
              },
            },
          }}
        />
      </body>
    </html>
  );
}
