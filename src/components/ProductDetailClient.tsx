"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Lock,
  Sparkles,
  Check,
  Ruler,
  ShieldCheck,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { CATEGORY_LABELS, Product, ProductVariant } from "@/types";
import {
  calcInstallment,
  calcPixPrice,
  formatBRL,
  formatVariantLabel,
} from "@/lib/format";
import { useStore } from "@/context/StoreContext";
import { ProductCard } from "./ProductCard";

interface ProductDetailClientProps {
  product: Product;
  relatedProducts: Product[];
}

export function ProductDetailClient({
  product,
  relatedProducts,
}: ProductDetailClientProps) {
  const { addToCart } = useStore();
  const [selectedImage, setSelectedImage] = useState(
    product.images[0] || "/images/lingerie-editorial.jpg"
  );
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    product.variants.length === 1 ? product.variants[0] : null
  );
  const [quantity, setQuantity] = useState(1);
  const [variantError, setVariantError] = useState(false);
  const [activeTab, setActiveTab] = useState<"descricao" | "medidas" | "cuidados">(
    "descricao"
  );

  const unitPrice = selectedVariant?.price_override ?? product.price;
  const pixPrice = calcPixPrice(unitPrice, product.pix_discount_percent);
  const installment = calcInstallment(unitPrice, 6);

  const handleAddToCart = () => {
    if (!selectedVariant) {
      setVariantError(true);
      return;
    }
    if (selectedVariant.stock <= 0) return;
    setVariantError(false);
    addToCart(product, selectedVariant, quantity);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-muted-brand mb-8">
        <Link href="/" className="hover:text-[#8C6239]">
          Início
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link
          href={`/catalogo?categoria=${product.category}`}
          className="hover:text-[#8C6239]"
        >
          {CATEGORY_LABELS[product.category]}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-current font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Galeria de Imagens */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-[3/4] rounded-3xl overflow-hidden surface-card relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedImage}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#4A3525]/90 text-[#FAF6F2] text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5 text-[#D9B48F]" />
              {product.pix_discount_percent}% OFF no Pix
            </span>
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-24 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    selectedImage === img
                      ? "border-[#8C6239] scale-[1.02]"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Informações e Seletor de Variações */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
              {CATEGORY_LABELS[product.category]}
            </p>
            <h1 className="font-serif-display text-4xl sm:text-5xl font-semibold leading-tight mt-2">
              {product.name}
            </h1>
            {product.subtitle && (
              <p className="text-sm text-muted-brand mt-2">{product.subtitle}</p>
            )}
          </div>

          {/* Preço */}
          <div className="surface-card rounded-2xl p-5 space-y-1">
            {product.compare_at_price && (
              <p className="text-sm text-muted-brand line-through">
                De {formatBRL(product.compare_at_price)}
              </p>
            )}
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-bold text-[#8C6239]">
                {formatBRL(pixPrice)}
              </span>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#8C6239]/15 text-[#8C6239]">
                no Pix ({product.pix_discount_percent}% OFF)
              </span>
            </div>
            <p className="text-sm text-muted-brand">
              ou <strong>{formatBRL(unitPrice)}</strong> em até{" "}
              <strong>6x de {formatBRL(installment)}</strong> sem juros no cartão
            </p>
          </div>

          {/* Seletor obrigatório de variação */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs uppercase tracking-[0.18em] font-semibold">
                Selecione a Variação (Tamanho / Cor / Voltagem) *
              </label>
              {selectedVariant && (
                <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  {selectedVariant.stock > 0
                    ? `${selectedVariant.stock} em estoque`
                    : "Esgotado"}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {product.variants.map((variant) => {
                const isSelected = selectedVariant?.id === variant.id;
                const outOfStock = variant.stock <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => {
                      setSelectedVariant(variant);
                      setVariantError(false);
                      setQuantity(1);
                    }}
                    className={`flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${
                      outOfStock
                        ? "opacity-45 cursor-not-allowed border-brand"
                        : isSelected
                          ? "border-[#8C6239] bg-[#8C6239]/10 ring-1 ring-[#8C6239] cursor-pointer"
                          : "border-brand hover:border-[#8C6239] cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {variant.color_hex && (
                        <span
                          className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: variant.color_hex }}
                        />
                      )}
                      <div>
                        <p className="text-sm font-medium">
                          {formatVariantLabel(variant)}
                        </p>
                        <p className="text-[11px] text-muted-brand">
                          SKU: {variant.sku}
                        </p>
                      </div>
                    </div>
                    {isSelected ? (
                      <Check className="w-4 h-4 text-[#8C6239]" />
                    ) : (
                      <span className="text-[11px] text-muted-brand">
                        {outOfStock ? "Esgotado" : `${variant.stock} un.`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {variantError && (
              <p className="text-xs text-red-600 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                Escolha uma variação antes de adicionar à sacola.
              </p>
            )}
          </div>

          {/* Quantidade + Botão Comprar */}
          <div className="flex gap-3 pt-2">
            <div className="inline-flex items-center border border-brand rounded-xl surface-elevated">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-4 py-3.5 text-sm font-medium hover:text-[#8C6239] cursor-pointer"
              >
                -
              </button>
              <span className="px-3 text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) =>
                    Math.min(selectedVariant?.stock || 10, q + 1)
                  )
                }
                className="px-4 py-3.5 text-sm font-medium hover:text-[#8C6239] cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="btn-bronze flex-1 py-4 px-6 rounded-xl text-xs uppercase tracking-[0.2em] font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              Adicionar à Sacola
            </button>
          </div>

          {/* Selo de Discrição */}
          <div className="flex items-start gap-3 p-4 rounded-xl bg-[#F2E9E1]/80 dark:bg-[#241A14] border border-brand text-xs">
            <Lock className="w-4 h-4 text-[#8C6239] shrink-0 mt-0.5" />
            <p className="text-muted-brand leading-relaxed">
              <strong className="text-current">Envio 100% discreto:</strong>{" "}
              entregue em caixa parda neutra sem qualquer referência à Mahila
              Essence ou ao conteúdo interno.
            </p>
          </div>

          {/* Abas: Descrição, Guia de Medidas, Cuidados e Higienização */}
          <div className="pt-4 border-t border-brand">
            <div className="flex gap-5 border-b border-brand mb-4">
              <button
                onClick={() => setActiveTab("descricao")}
                className={`pb-3 text-xs uppercase tracking-wider font-semibold border-b-2 transition-colors cursor-pointer ${
                  activeTab === "descricao"
                    ? "border-[#8C6239] text-[#8C6239]"
                    : "border-transparent text-muted-brand"
                }`}
              >
                Detalhes
              </button>
              <button
                onClick={() => setActiveTab("medidas")}
                className={`pb-3 text-xs uppercase tracking-wider font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "medidas"
                    ? "border-[#8C6239] text-[#8C6239]"
                    : "border-transparent text-muted-brand"
                }`}
              >
                <Ruler className="w-3.5 h-3.5" />
                Guia de Medidas
              </button>
              <button
                onClick={() => setActiveTab("cuidados")}
                className={`pb-3 text-xs uppercase tracking-wider font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "cuidados"
                    ? "border-[#8C6239] text-[#8C6239]"
                    : "border-transparent text-muted-brand"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Higienização & Cuidados
              </button>
            </div>

            <div className="text-sm text-muted-brand leading-relaxed">
              {activeTab === "descricao" && <p>{product.description}</p>}
              {activeTab === "medidas" && (
                <p>
                  {product.size_guide ||
                    "P (38-40) | M (42) | G (44) | GG (46). Em caso de dúvida, fale com nossa curadoria via WhatsApp."}
                </p>
              )}
              {activeTab === "cuidados" && (
                <p>
                  {product.care_guide ||
                    "Higienize delicadamente com sabão neutro e água fria/morna. Guarde em local seco e protegido da luz solar."}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* COMPLETE A EXPERIÊNCIA (COMPRE JUNTO) */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 pt-12 border-t border-brand">
          <div className="mb-8">
            <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
              Compre Junto
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold mt-1">
              Complete a experiência
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
