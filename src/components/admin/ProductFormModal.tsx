"use client";

import React, { useState } from "react";
import { X, Plus, Trash2, Upload, Loader2 } from "lucide-react";
import { CATEGORY_LABELS, Product, ProductCategory, ProductVariant } from "@/types";

interface ProductFormModalProps {
  product?: Product | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ProductFormModal({
  product,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const isEditing = Boolean(product);
  const [name, setName] = useState(product?.name || "");
  const [subtitle, setSubtitle] = useState(product?.subtitle || "");
  const [description, setDescription] = useState(product?.description || "");
  const [category, setCategory] = useState<ProductCategory>(
    product?.category || "lingeries"
  );
  const [price, setPrice] = useState(String(product?.price ?? ""));
  const [compareAtPrice, setCompareAtPrice] = useState(
    product?.compare_at_price ? String(product.compare_at_price) : ""
  );
  const [pixDiscount, setPixDiscount] = useState(
    String(product?.pix_discount_percent ?? 5)
  );
  const [weightGrams, setWeightGrams] = useState(
    String(product?.weight_grams ?? 250)
  );
  const [lengthCm, setLengthCm] = useState(String(product?.length_cm ?? 22));
  const [widthCm, setWidthCm] = useState(String(product?.width_cm ?? 16));
  const [heightCm, setHeightCm] = useState(String(product?.height_cm ?? 6));
  const [careGuide, setCareGuide] = useState(product?.care_guide || "");
  const [sizeGuide, setSizeGuide] = useState(product?.size_guide || "");
  const [featured, setFeatured] = useState(
    product ? Boolean(product.featured) : true
  );
  const [bestSeller, setBestSeller] = useState(Boolean(product?.best_seller));
  const [isPromo, setIsPromo] = useState(Boolean(product?.is_promo));
  const [images, setImages] = useState<string[]>(
    product?.images?.length ? product.images : []
  );
  const [variants, setVariants] = useState<
    Array<Omit<ProductVariant, "id" | "product_id"> & { id?: string }>
  >(
    product?.variants?.length
      ? product.variants
      : [
          {
            sku: "",
            size: "M",
            color: "Cacau",
            color_hex: "#4A3525",
            voltage: null,
            stock: 10,
            active: true,
          },
        ]
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setImages((prev) => [data.url, ...prev]);
      } else {
        setError(data.error || "Erro ao enviar imagem.");
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        sku: "",
        size: "G",
        color: "Champagne",
        color_hex: "#E5D3B3",
        voltage: null,
        stock: 5,
        active: true,
      },
    ]);
  };

  const updateVariant = (idx: number, field: string, value: string | number | null) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v))
    );
  };

  const removeVariant = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || !price) {
      setError("Informe o nome e o preço do produto.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        subtitle: subtitle.trim(),
        description: description.trim(),
        category,
        price: Number(price),
        compare_at_price: compareAtPrice ? Number(compareAtPrice) : null,
        pix_discount_percent: Number(pixDiscount || 5),
        weight_grams: Number(weightGrams || 250),
        length_cm: Number(lengthCm || 22),
        width_cm: Number(widthCm || 16),
        height_cm: Number(heightCm || 6),
        care_guide: careGuide.trim(),
        size_guide: sizeGuide.trim(),
        featured,
        best_seller: bestSeller,
        is_promo: isPromo,
        images,
        variants,
      };

      const url = isEditing ? `/api/products/${product!.id}` : "/api/products";
      const method = isEditing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao salvar produto.");
        return;
      }
      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="surface-elevated max-w-3xl w-full rounded-3xl shadow-2xl border border-brand my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-brand flex items-center justify-between bg-[#F2E9E1]/60 dark:bg-[#241A14]">
          <h2 className="font-serif-display text-2xl font-semibold">
            {isEditing ? "Editar Produto" : "Novo Produto"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-black/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Nome do Produto *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand bg-transparent text-sm outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Subtítulo</label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand bg-transparent text-sm outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand bg-[#FAF6F2] dark:bg-[#241A14] text-sm outline-none"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium mb-1">Preço (R$) *</label>
                <input
                  type="number"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-brand bg-transparent text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Preço De</label>
                <input
                  type="number"
                  step="0.01"
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-brand bg-transparent text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">% Pix</label>
                <input
                  type="number"
                  step="1"
                  value={pixDiscount}
                  onChange={(e) => setPixDiscount(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-brand bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Descrição</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand bg-transparent text-sm outline-none"
              />
            </div>

            {/* Peso e Dimensões */}
            <div className="sm:col-span-2 grid grid-cols-4 gap-2">
              <div>
                <label className="block text-[11px] text-muted-brand mb-1">Peso (g)</label>
                <input
                  type="number"
                  value={weightGrams}
                  onChange={(e) => setWeightGrams(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-brand bg-transparent text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted-brand mb-1">Comp. (cm)</label>
                <input
                  type="number"
                  value={lengthCm}
                  onChange={(e) => setLengthCm(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-brand bg-transparent text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted-brand mb-1">Larg. (cm)</label>
                <input
                  type="number"
                  value={widthCm}
                  onChange={(e) => setWidthCm(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-brand bg-transparent text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted-brand mb-1">Alt. (cm)</label>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-brand bg-transparent text-xs outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Guia de Medidas</label>
              <input
                type="text"
                value={sizeGuide}
                onChange={(e) => setSizeGuide(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-brand bg-transparent text-xs outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Higienização & Cuidados</label>
              <input
                type="text"
                value={careGuide}
                onChange={(e) => setCareGuide(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-brand bg-transparent text-xs outline-none"
              />
            </div>
          </div>

          {/* Flags */}
          <div className="flex flex-wrap gap-5 text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[#8C6239]"
              />
              Destaque na Home
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={bestSeller}
                onChange={(e) => setBestSeller(e.target.checked)}
                className="accent-[#8C6239]"
              />
              Mais Vendido
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPromo}
                onChange={(e) => setIsPromo(e.target.checked)}
                className="accent-[#8C6239]"
              />
              Em Promoção
            </label>
          </div>

          {/* Imagens */}
          <div className="space-y-2 pt-2 border-t border-brand">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider">
                Imagens do Produto
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#8C6239] text-[#8C6239] text-xs font-medium cursor-pointer hover:bg-[#8C6239] hover:text-white transition-colors">
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                Upload Foto
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {images.map((img, i) => (
                <div key={`${img}-${i}`} className="relative group w-16 h-20 rounded-lg overflow-hidden border border-brand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Variações */}
          <div className="space-y-3 pt-2 border-t border-brand">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider">
                Variações & Estoque
              </label>
              <button
                type="button"
                onClick={addVariant}
                className="inline-flex items-center gap-1 text-xs text-[#8C6239] font-medium hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar Variação
              </button>
            </div>

            <div className="space-y-2">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 rounded-xl surface-card items-center"
                >
                  <input
                    type="text"
                    placeholder="Tamanho (P, M...)"
                    value={v.size || ""}
                    onChange={(e) => updateVariant(idx, "size", e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-brand bg-transparent text-xs outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Cor"
                    value={v.color || ""}
                    onChange={(e) => updateVariant(idx, "color", e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-brand bg-transparent text-xs outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Voltagem/Obs"
                    value={v.voltage || ""}
                    onChange={(e) => updateVariant(idx, "voltage", e.target.value || null)}
                    className="px-2.5 py-1.5 rounded-lg border border-brand bg-transparent text-xs outline-none"
                  />
                  <input
                    type="text"
                    placeholder="SKU"
                    value={v.sku || ""}
                    onChange={(e) => updateVariant(idx, "sku", e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-brand bg-transparent text-xs outline-none"
                  />
                  <input
                    type="number"
                    placeholder="Estoque"
                    value={v.stock}
                    onChange={(e) => updateVariant(idx, "stock", Number(e.target.value))}
                    className="px-2.5 py-1.5 rounded-lg border border-brand bg-transparent text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeVariant(idx)}
                    className="p-1.5 text-red-600 hover:bg-red-500/10 rounded-lg justify-self-end cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-brand flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-brand text-xs uppercase tracking-wider cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-bronze px-6 py-2.5 rounded-xl text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Salvar Produto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
