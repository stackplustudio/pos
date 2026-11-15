"use client";

import { useState, useEffect } from "react";
import {
  Sparkles,
  Coffee,
  Utensils,
  Soup,
  Eye,
  X,
  Layers,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";

interface BusinessTemplate {
  id: string;
  slug: string;
  name: string;
  description?: string;
  data: any;
  version: number;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<BusinessTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<BusinessTemplate | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setIsLoading(true);
    try {
      const res = await api.get("/templates");
      setTemplates(res.data);
    } catch {
      toast.error("Gagal memuat daftar template bisnis");
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyTemplate = async (slug: string) => {
    if (
      !confirm(
        "Terapkan template ini ke outlet Anda? Kategori, menu, bahan baku, dan resep standar akan otomatis ditambahkan ke sistem Anda."
      )
    ) {
      return;
    }

    setIsApplying(true);
    try {
      const res = await api.post(`/templates/${slug}/apply`);
      toast.success(
        `Sukses menerapkan template! Ditambahkan: ${res.data.summary.createdMenuItems} menu, ${res.data.summary.createdIngredients} bahan baku.`
      );
      setIsPreviewOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Gagal menerapkan template bisnis");
    } finally {
      setIsApplying(false);
    }
  };

  const getTemplateIcon = (slug: string) => {
    switch (slug) {
      case "kedai-kopi":
        return <Coffee className="size-6 text-amber-700" />;
      case "ayam-geprek":
        return <Utensils className="size-6 text-rose-600" />;
      case "warteg-bahari":
        return <Layers className="size-6 text-emerald-600" />;
      case "bakso-mie":
        return <Soup className="size-6 text-orange-600" />;
      default:
        return <Sparkles className="size-6 text-brand-primary" />;
    }
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark">
          Template Bisnis Siap Pakai (1-Click Setup)
        </h1>
        <p className="text-xs text-brand-ink-muted mt-1">
          Pilih jenis usaha kuliner Anda untuk langsung mengisi kategori, daftar menu, bahan baku, dan formula resep standar F&amp;B.
        </p>
      </div>

      {/* Info Banner */}
      <div className="p-4 rounded-xl border border-brand-primary/20 bg-brand-primary-soft/50 flex items-start gap-3">
        <Sparkles className="size-5 text-brand-primary shrink-0 mt-0.5" />
        <div>
          <h4 className="text-xs font-bold text-brand-ink-dark">
            Memulai Cepat Tanpa Input Manual dari Nol
          </h4>
          <p className="text-xs text-brand-ink-muted mt-0.5">
            Saat template diterapkan, sistem membuat stok bahan baku awal = 0. Cukup lakukan pembelian pertama untuk mengaktifkan perhitungan HPP otomatis!
          </p>
        </div>
      </div>

      {/* Grid of Templates */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-brand-ink-muted">
          Memuat template kuliner...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {templates.map((tpl) => {
            const menuCount = tpl.data?.menuItems?.length || 0;
            const ingCount = tpl.data?.ingredients?.length || 0;
            const catCount = tpl.data?.categories?.length || 0;

            return (
              <Card
                key={tpl.id}
                className="flex flex-col justify-between border border-brand-line bg-brand-surface hover:shadow-md transition-shadow"
              >
                <CardHeader className="p-5 pb-3">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="size-11 rounded-lg bg-brand-surface-alt border border-brand-line flex items-center justify-center">
                      {getTemplateIcon(tpl.slug)}
                    </div>
                    <div>
                      <CardTitle className="text-sm font-bold text-brand-ink-dark">
                        {tpl.name}
                      </CardTitle>
                      <span className="text-[11px] font-medium text-brand-primary">
                        Preset v{tpl.version}.0
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-brand-ink-muted line-clamp-2">
                    {tpl.description || "Koleksi menu dan takaran resep siap pakai."}
                  </p>
                </CardHeader>

                <CardContent className="px-5 py-3">
                  <div className="grid grid-cols-3 gap-2 py-2 px-3 bg-brand-surface-alt/60 rounded-lg border border-brand-line text-center text-xs">
                    <div>
                      <span className="text-[10px] text-brand-ink-muted block">Kategori</span>
                      <span className="font-bold text-brand-ink-dark">{catCount}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-brand-ink-muted block">Menu Jual</span>
                      <span className="font-bold text-brand-ink-dark">{menuCount}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-brand-ink-muted block">Bahan Baku</span>
                      <span className="font-bold text-brand-ink-dark">{ingCount}</span>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-5 pt-2 flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedTemplate(tpl);
                      setIsPreviewOpen(true);
                    }}
                    className="flex-1 h-9 text-xs"
                  >
                    <Eye size={14} className="mr-1.5" />
                    Lihat Detail
                  </Button>
                  <Button
                    onClick={() => handleApplyTemplate(tpl.slug)}
                    disabled={isApplying}
                    className="flex-1 h-9 text-xs bg-brand-primary text-white hover:bg-brand-primary-dark"
                  >
                    Terapkan
                    <ArrowRight size={14} className="ml-1" />
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detail Preview Modal */}
      {isPreviewOpen && selectedTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-2xl max-h-[85vh] bg-brand-surface rounded-xl border border-brand-line shadow-xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-brand-line">
              <div className="flex items-center gap-2.5">
                {getTemplateIcon(selectedTemplate.slug)}
                <div>
                  <h3 className="text-sm font-bold text-brand-ink-dark">
                    {selectedTemplate.name}
                  </h3>
                  <p className="text-[11px] text-brand-ink-muted">
                    Pratinjau konten bawaan template sebelum dimasukkan ke database Anda
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPreviewOpen(false)}
                className="text-brand-ink-muted hover:text-brand-ink-dark"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Menu Items */}
              <div>
                <h4 className="text-xs font-bold text-brand-ink-dark mb-2 flex items-center gap-1.5">
                  <Utensils size={14} className="text-brand-primary" />
                  Daftar Menu ({selectedTemplate.data?.menuItems?.length || 0})
                </h4>
                <div className="border border-brand-line rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-brand-surface-alt text-brand-ink-muted">
                      <tr>
                        <th className="py-2 px-3">Nama Menu</th>
                        <th className="py-2 px-3">Kategori</th>
                        <th className="py-2 px-3 text-right">Harga Rekomendasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-line">
                      {selectedTemplate.data?.menuItems?.map((m: any, idx: number) => (
                        <tr key={idx} className="hover:bg-brand-surface-alt/30">
                          <td className="py-2 px-3 font-medium text-brand-ink-dark">{m.name}</td>
                          <td className="py-2 px-3 text-brand-ink-muted">{m.categoryName}</td>
                          <td className="py-2 px-3 text-right font-semibold text-brand-ink tabular-nums">
                            {formatRupiah(m.hargaJual)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Ingredients */}
              <div>
                <h4 className="text-xs font-bold text-brand-ink-dark mb-2 flex items-center gap-1.5">
                  <Coffee size={14} className="text-brand-primary" />
                  Bahan Baku Terintegrasi ({selectedTemplate.data?.ingredients?.length || 0})
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {selectedTemplate.data?.ingredients?.map((ing: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg border border-brand-line bg-brand-surface-alt/40 text-xs"
                    >
                      <span className="font-semibold text-brand-ink-dark block truncate">
                        {ing.name}
                      </span>
                      <span className="text-[11px] text-brand-ink-muted">
                        Satuan: {ing.satuan} | Min: {ing.stok_minimum || 0}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between p-4 border-t border-brand-line bg-brand-surface-alt/30">
              <span className="text-[11px] text-brand-ink-muted">
                Menu &amp; bahan baku yang ada tidak akan terhapus.
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsPreviewOpen(false)}
                  className="h-9 px-4 text-xs"
                >
                  Tutup
                </Button>
                <Button
                  onClick={() => handleApplyTemplate(selectedTemplate.slug)}
                  disabled={isApplying}
                  className="h-9 px-4 text-xs bg-brand-primary text-white hover:bg-brand-primary-dark"
                >
                  {isApplying ? "Menerapkan..." : "Terapkan Sekarang"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
