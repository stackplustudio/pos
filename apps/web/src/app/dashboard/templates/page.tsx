"use client";

import { useState, useEffect } from "react";
import {
  Coffee,
  Utensils,
  Soup,
  Eye,
  X,
  Layers,
  ArrowRight,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { api } from "@/lib/axios";
import toast from "react-hot-toast";
import { ErrorState, LoadingState, EmptyState } from "@/components/ui/state-views";
import { ModalSurface } from "@/components/ui/modal-surface";

interface BusinessTemplate {
  id: string;
  slug: string;
  name: string;
  description?: string;
  data: {
    categories?: Array<{ name: string }>;
    menuItems?: Array<{
      name: string;
      categoryName: string;
      harga_jual: number;
      recipes?: Array<{ ingredientName: string; jumlah_takaran: number }>;
    }>;
    ingredients?: Array<{ name: string; satuan: string; stok_minimum?: number }>;
  };
  version: number;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<BusinessTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<BusinessTemplate | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/templates");
      setTemplates(res.data);
    } catch {
      setLoadError("Template bisnis gagal dimuat.");
      toast.error("Gagal memuat daftar template bisnis");
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyTemplate = async (slug: string) => {
    setIsApplying(true);
    try {
      const res = await api.post(`/templates/${slug}/apply`);
      toast.success(
        `Template berhasil diterapkan. ${res.data.appliedMenuItems} menu dan ${res.data.appliedIngredients} bahan ditambahkan. ${res.data.skippedItems} menu yang sudah ada dilewati.`
      );
      setIsPreviewOpen(false);
    } catch {
      toast.error("Gagal menerapkan template bisnis. Silakan coba lagi.");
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
        return <Layers className="size-6 text-brand-ink-muted" />;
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
    <div className="workspace space-y-6">
      {/* Title */}
      <div className="workspace-header"><div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-ink-dark">
          Mulai dari template usaha
        </h1>
        <p className="text-xs text-brand-ink-muted mt-1">
          Pilih template yang sesuai untuk menambahkan kategori, menu, bahan baku, dan perkiraan takaran resep ke outlet Anda.
        </p>
      </div></div>

      {/* Info Banner */}
      <div className="p-4 rounded-xl border border-brand-primary/20 bg-brand-primary-soft/50 flex items-start gap-3">
        <Layers className="size-5 text-brand-primary shrink-0 mt-0.5" />
        <div>
          <h2 className="text-sm font-semibold text-brand-ink-dark">
            Periksa resep, lalu sesuaikan dengan outlet Anda
          </h2>
          <p className="text-xs text-brand-ink-muted mt-0.5">
            Stok awal bahan adalah 0. Takaran resep merupakan estimasi, konfirmasikan sebelum digunakan. Isi harga beli bahan agar HPP dapat dihitung.
          </p>
        </div>
      </div>

      {/* Grid of Templates */}
      {loadError ? <ErrorState message={loadError} onRetry={fetchTemplates} /> : isLoading ? (
        <LoadingState label="Memuat template usaha..." />
      ) : templates.length === 0 ? (
        <EmptyState icon={<Layers size={24} />} title="Template belum tersedia" description="Anda tetap dapat menambahkan menu, bahan, dan resep secara manual." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {templates.map((tpl) => {
            const menuCount = tpl.data?.menuItems?.length || 0;
            const ingCount = tpl.data?.ingredients?.length || 0;
            const catCount = tpl.data?.categories?.length || 0;

            return (
              <Card
                key={tpl.id}
                className="flex flex-col justify-between border border-brand-line bg-brand-surface"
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
                  <p className="text-sm leading-relaxed text-brand-ink-muted">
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
                  <ConfirmAction
                    onConfirm={() => handleApplyTemplate(tpl.slug)}
                    confirmTitle={`Terapkan template ${tpl.name}?`}
                    description="Kategori, menu, bahan baku, dan resep akan ditambahkan. Periksa takaran estimasi dan isi harga beli sebelum digunakan untuk transaksi."
                    confirmLabel="Terapkan template"
                    confirmVariant="primary"
                    disabled={isApplying}
                    className={buttonVariants({ size: "sm", className: "flex-1" })}
                  >
                    Terapkan
                    <ArrowRight size={14} className="ml-1" />
                  </ConfirmAction>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detail Preview Modal */}
      {isPreviewOpen && selectedTemplate && (
        <ModalSurface title="Pratinjau template usaha" onClose={() => setIsPreviewOpen(false)}>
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
                    Periksa menu, harga, dan takaran sebelum ditambahkan ke katalog outlet Anda.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPreviewOpen(false)}
                aria-label="Tutup pratinjau template"
                className="text-brand-ink-muted hover:text-brand-ink-dark"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Menu Items */}
              <div>
                <h2 className="text-base font-semibold text-brand-ink-dark mb-2 flex items-center gap-1.5">
                  <Utensils size={14} className="text-brand-primary" />
                  Daftar Menu ({selectedTemplate.data?.menuItems?.length || 0})
                </h2>
                <div className="border border-brand-line rounded-lg overflow-x-auto" role="region" aria-label="Menu dalam template, geser untuk melihat semua kolom" tabIndex={0}>
                  <table className="data-table">
                    <thead className="bg-brand-surface-alt text-brand-ink-muted">
                      <tr>
                        <th className="py-2 px-3">Nama Menu</th>
                        <th className="py-2 px-3">Kategori</th>
                        <th className="py-2 px-3 text-right">Harga Rekomendasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-line">
                      {selectedTemplate.data?.menuItems?.map((m, idx) => (
                        <tr key={idx} className="hover:bg-brand-surface-alt/30">
                          <td className="py-2 px-3 font-medium text-brand-ink-dark">{m.name}</td>
                          <td className="py-2 px-3 text-brand-ink-muted">{m.categoryName}</td>
                          <td className="py-2 px-3 text-right font-semibold text-brand-ink tabular-nums">
                            {formatRupiah(m.harga_jual)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Ingredients */}
              <section aria-labelledby="template-recipes">
                <h2 id="template-recipes" className="mb-2 text-base font-semibold text-brand-ink-dark">Resep dan takaran estimasi</h2>
                <p className="mb-4 text-sm text-brand-ink-muted">Konfirmasikan takaran sebelum dipakai. HPP belum lengkap sampai seluruh harga beli bahan diisi.</p>
                <div className="divide-y divide-brand-line">
                  {selectedTemplate.data?.menuItems?.map((menu) => (
                    <div key={menu.name} className="py-3">
                      <h3 className="text-sm font-semibold">{menu.name}</h3>
                      {menu.recipes?.length ? (
                        <ul className="mt-2 space-y-1 text-sm text-brand-ink">
                          {menu.recipes.map((recipe) => (
                            <li key={recipe.ingredientName} className="flex flex-wrap justify-between gap-2">
                              <span>{recipe.ingredientName}</span>
                              <span className="tabular-nums">
                                {new Intl.NumberFormat("id-ID").format(recipe.jumlah_takaran)}{" "}
                                {selectedTemplate.data.ingredients?.find((ingredient) => ingredient.name === recipe.ingredientName)?.satuan}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : <p className="mt-1 text-sm text-brand-ink-muted">Resep belum tersedia. Lengkapi setelah template diterapkan.</p>}
                    </div>
                  ))}
                </div>
              </section>
              <div>
                <h2 className="text-base font-semibold text-brand-ink-dark mb-2 flex items-center gap-1.5">
                  <Coffee size={14} className="text-brand-primary" />
                  Bahan Baku Terintegrasi ({selectedTemplate.data?.ingredients?.length || 0})
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {selectedTemplate.data?.ingredients?.map((ing, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg border border-brand-line bg-brand-surface-alt/40 text-xs"
                    >
                      <span className="font-semibold text-brand-ink-dark block break-words">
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
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 border-t border-brand-line bg-brand-surface-alt/30">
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
                <ConfirmAction
                  onConfirm={() => handleApplyTemplate(selectedTemplate.slug)}
                  confirmTitle={`Terapkan template ${selectedTemplate.name}?`}
                  description="Kategori, menu, bahan baku, dan resep akan ditambahkan. Data yang sudah ada tetap tersimpan. Periksa takaran dan harga beli sesudahnya."
                  confirmLabel="Terapkan template"
                  confirmVariant="primary"
                  disabled={isApplying}
                  className={buttonVariants({ size: "sm" })}
                >
                  {isApplying ? "Menerapkan..." : "Terapkan Sekarang"}
                </ConfirmAction>
              </div>
            </div>
          </div>
        </ModalSurface>
      )}
    </div>
  );
}
