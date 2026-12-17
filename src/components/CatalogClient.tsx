"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORY_LABELS, Product, ProductCategory } from "@/types";
import { ProductCard } from "./ProductCard";

interface CatalogClientProps {
  products: Product[];
  initialCategory?: string;
  initialQuery?: string;
  initialPromo?: boolean;
}

const SIZES = ["P", "M", "G", "GG", "Único"];
const CATEGORIES: Array<{ key: ProductCategory | "all"; label: string }> = [
  { key: "all", label: "Todas" },
  { key: "lingeries", label: CATEGORY_LABELS.lingeries },
  { key: "victoria_secret", label: CATEGORY_LABELS.victoria_secret },
  { key: "sex_shop", label: CATEGORY_LABELS.sex_shop },
  { key: "linha_noite", label: CATEGORY_LABELS.linha_noite },
  { key: "acessorios", label: CATEGORY_LABELS.acessorios },
  { key: "vibradores", label: CATEGORY_LABELS.vibradores },
];

export function CatalogClient({
  products,
  initialCategory = "all",
  initialQuery = "",
  initialPromo = false,
}: CatalogClientProps) {
  const maxAvailablePrice = useMemo(() => {
    const highest = products.reduce((acc, p) => Math.max(acc, p.price), 0);
    return Math.max(600, Math.ceil(highest / 50) * 50);
  }, [products]);

  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState<string>(initialCategory || "all");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<number>(maxAvailablePrice);
  const [onlyPromo, setOnlyPromo] = useState<boolean>(initialPromo);
  const [sortBy, setSortBy] = useState<string>("featured");

  // Sincroniza os filtros sempre que o cliente clicar em outra categoria/busca no menu do topo
  useEffect(() => {
    setCategory(initialCategory || "all");
    setSearch(initialQuery || "");
    setOnlyPromo(Boolean(initialPromo));
  }, [initialCategory, initialQuery, initialPromo]);

  const availableColors = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      for (const v of p.variants) {
        if (v.color) {
          map.set(v.color, v.color_hex || "#8C6239");
        }
      }
    }
    return Array.from(map.entries());
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (onlyPromo && !p.is_promo) return false;
      if (p.price > maxPrice) return false;
      if (q) {
        const hay = `${p.name} ${p.subtitle || ""} ${p.description} ${p.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedSize) {
        const hasSize = p.variants.some(
          (v) => v.size?.toUpperCase() === selectedSize.toUpperCase() && v.stock > 0
        );
        if (!hasSize) return false;
      }
      if (selectedColor) {
        const hasColor = p.variants.some(
          (v) => v.color?.toLowerCase() === selectedColor.toLowerCase()
        );
        if (!hasColor) return false;
      }
      return true;
    });

    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, search, category, selectedSize, selectedColor, maxPrice, onlyPromo, sortBy]);

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setSelectedSize("");
    setSelectedColor("");
    setMaxPrice(maxAvailablePrice);
    setOnlyPromo(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
            Boutique Mahila Essence
          </p>
          <h1 className="font-serif-display text-4xl sm:text-5xl font-semibold mt-1">
            Catálogo Completo
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-muted-brand absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Busca instantânea..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl surface-elevated text-sm outline-none focus:ring-2 focus:ring-[#8C6239]/40"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2.5 rounded-xl surface-elevated text-sm outline-none cursor-pointer"
          >
            <option value="featured">Destaques</option>
            <option value="price_asc">Menor preço</option>
            <option value="price_desc">Maior preço</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar de Filtros */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="surface-card rounded-2xl p-5 space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.2em] font-semibold flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#8C6239]" />
                Filtros
              </span>
              <button
                onClick={clearFilters}
                className="text-xs text-[#8C6239] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Limpar
              </button>
            </div>

            {/* Categorias */}
            <div>
              <h3 className="text-xs uppercase tracking-wider font-semibold mb-3">
                Categoria
              </h3>
              <div className="flex flex-col gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.key}
                    onClick={() => setCategory(cat.key)}
                    className={`text-left px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                      category === cat.key
                        ? "bg-[#8C6239] text-[#FAF6F2] font-medium"
                        : "hover:bg-[#FAF6F2] dark:hover:bg-[#18110D]"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Faixa de Preço */}
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="uppercase tracking-wider font-semibold">
                  Preço Máximo
                </span>
                <span className="font-semibold text-[#8C6239]">
                  até R$ {maxPrice}
                </span>
              </div>
              <input
                type="range"
                min={80}
                max={maxAvailablePrice}
                step={20}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#8C6239] cursor-pointer"
              />
            </div>

            {/* Tamanho */}
            <div>
              <h3 className="text-xs uppercase tracking-wider font-semibold mb-3">
                Tamanho
              </h3>
              <div className="flex flex-wrap gap-2">
                {SIZES.map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setSelectedSize(selectedSize === sz ? "" : sz)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selectedSize === sz
                        ? "border-[#8C6239] bg-[#8C6239] text-[#FAF6F2]"
                        : "border-brand hover:border-[#8C6239]"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Cor */}
            <div>
              <h3 className="text-xs uppercase tracking-wider font-semibold mb-3">
                Cor / Acabamento
              </h3>
              <div className="flex flex-wrap gap-2">
                {availableColors.map(([colorName, hex]) => (
                  <button
                    key={colorName}
                    onClick={() =>
                      setSelectedColor(selectedColor === colorName ? "" : colorName)
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
                      selectedColor === colorName
                        ? "border-[#8C6239] bg-[#8C6239]/15 font-medium"
                        : "border-brand hover:border-[#8C6239]"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/20"
                      style={{ backgroundColor: hex }}
                    />
                    {colorName}
                  </button>
                ))}
              </div>
            </div>

            {/* Promoção */}
            <label className="flex items-center gap-2.5 text-sm cursor-pointer pt-2 border-t border-brand">
              <input
                type="checkbox"
                checked={onlyPromo}
                onChange={(e) => setOnlyPromo(e.target.checked)}
                className="accent-[#8C6239] w-4 h-4"
              />
              <span>Apenas ofertas especiais</span>
            </label>
          </div>
        </aside>

        {/* Grid de Produtos */}
        <div className="lg:col-span-9">
          <p className="text-xs text-muted-brand mb-4">
            Exibindo <strong>{filtered.length}</strong>{" "}
            {filtered.length === 1 ? "produto" : "produtos"}
          </p>

          {filtered.length === 0 ? (
            <div className="surface-card rounded-2xl p-12 text-center space-y-3">
              <p className="font-serif-display text-2xl font-medium">
                Nenhum produto encontrado
              </p>
              <p className="text-sm text-muted-brand">
                Tente ajustar os filtros ou buscar por outro termo.
              </p>
              <button
                onClick={clearFilters}
                className="btn-bronze px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider font-medium cursor-pointer"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
