import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Lock,
  Sparkles,
  Heart,
  Flame,
  Moon,
  Crown,
  Gem,
  Star,
} from "lucide-react";
import { getAllProducts, getStoreSettings } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import { calcInstallment, calcPixPrice, formatBRL } from "@/lib/format";
import { Product } from "@/types";

export const dynamic = "force-dynamic";

const HIGHLIGHTS = [
  {
    label: "Lingeries",
    href: "/catalogo?categoria=lingeries",
    image: "/images/lingeries/corset-rubi-1.jpg",
    icon: Heart,
  },
  {
    label: "Victoria's Secret",
    href: "/catalogo?categoria=victoria_secret",
    image: "/images/hero-editorial.jpg",
    icon: Crown,
  },
  {
    label: "Sex Shop",
    href: "/catalogo?categoria=sex_shop",
    image: "/images/sexshop/kit-bdsm-pink.jpg",
    icon: Flame,
  },
  {
    label: "Linha Noite",
    href: "/catalogo?categoria=linha_noite",
    image: "/images/lingeries/corset-cacau-1.jpg",
    icon: Moon,
  },
  {
    label: "Acessórios",
    href: "/catalogo?categoria=acessorios",
    image: "/images/sexshop/varinha-vidro.jpg",
    icon: Gem,
  },
  {
    label: "Vibradores",
    href: "/catalogo?categoria=vibradores",
    image: "/images/sexshop/magic-rose-2.jpg",
    icon: Sparkles,
  },
];

function prioritizeRealPhotos(list: Product[]): Product[] {
  return [...list].sort((a, b) => {
    const aReal =
      a.images[0]?.includes("/lingeries/") || a.images[0]?.includes("/sexshop/")
        ? 1
        : 0;
    const bReal =
      b.images[0]?.includes("/lingeries/") || b.images[0]?.includes("/sexshop/")
        ? 1
        : 0;
    if (bReal !== aReal) return bReal - aReal;
    return Number(b.best_seller) - Number(a.best_seller);
  });
}

export default async function HomePage() {
  const [rawProducts, settings] = await Promise.all([
    getAllProducts(),
    getStoreSettings(),
  ]);

  const products = prioritizeRealPhotos(rawProducts);

  // Peça Desejo em destaque editorial (1 produto principal)
  const spotlight =
    products.find((p) => p.slug === "conjunto-corset-rubi-renda-tule") ||
    products.find((p) => p.featured) ||
    products[0];

  // Curadoria 1: Lingeries que Encantam (apenas 4 peças selecionadas)
  const lingerieShowcase = products
    .filter((p) => p.category === "lingeries" && p.id !== spotlight?.id)
    .slice(0, 4);

  // Curadoria 2: Sex Shop, Vibradores & Acessórios (apenas 4 peças selecionadas)
  const sexShopShowcase = products
    .filter(
      (p) =>
        p.category !== "lingeries" &&
        p.id !== spotlight?.id &&
        (p.best_seller || p.featured)
    )
    .slice(0, 4);

  const fallbackSexShop =
    sexShopShowcase.length >= 4
      ? sexShopShowcase
      : products
          .filter((p) => p.category !== "lingeries" && p.id !== spotlight?.id)
          .slice(0, 4);

  return (
    <div>
      {/* HERO BANNER */}
      <section className="relative overflow-hidden border-b border-brand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F2E9E1] dark:bg-[#241A14] border border-brand text-[11px] uppercase tracking-[0.22em] text-[#8C6239] font-medium">
              <Flame className="w-3.5 h-3.5" />
              {settings.hero_badge}
            </div>

            <h1 className="font-serif-display text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[1.04] tracking-tight">
              {settings.hero_title}{" "}
              <span className="italic text-[#8C6239]">
                {settings.hero_highlight}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-muted-brand leading-relaxed max-w-xl">
              {settings.hero_subtitle}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/catalogo?categoria=lingeries"
                className="btn-bronze px-7 py-4 rounded-xl text-xs uppercase tracking-[0.18em] font-semibold inline-flex items-center gap-2"
              >
                Coleção Lingerie
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/catalogo?categoria=sex_shop"
                className="px-7 py-4 rounded-xl border border-[#8C6239] text-[#8C6239] hover:bg-[#8C6239] hover:text-[#FAF6F2] transition-colors text-xs uppercase tracking-[0.18em] font-semibold"
              >
                Explorar Sex Shop
              </Link>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-brand">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#8C6239]" />
                Caixa parda sem identificação
              </span>
              <span>• {settings.pix_discount_percent}% OFF automático no Pix</span>
              {settings.free_shipping_threshold > 0 && (
                <span>
                  • Frete grátis acima de{" "}
                  {formatBRL(settings.free_shipping_threshold)}
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-[#8C6239]/20 aspect-[4/3] lg:aspect-[5/4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.hero_image_url || "/images/hero-editorial.jpg"}
                alt={settings.store_name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#4A3525]/60 via-transparent to-transparent" />
              {settings.hero_coupon_code && (
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-[#FAF6F2]">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.25em] text-[#F2E9E1]/90">
                      {settings.hero_coupon_label}
                    </p>
                    <p className="font-serif-display text-2xl sm:text-3xl font-medium">
                      Use o cupom{" "}
                      <span className="underline">
                        {settings.hero_coupon_code}
                      </span>
                    </p>
                  </div>
                  {settings.hero_coupon_badge && (
                    <span className="hidden sm:inline-block px-3.5 py-1.5 rounded-full bg-[#FAF6F2]/90 text-[#4A3525] text-xs font-semibold">
                      {settings.hero_coupon_badge}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ATALHOS CIRCULARES DE CATEGORIAS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-center justify-start sm:justify-center gap-6 sm:gap-9 overflow-x-auto pb-2">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className="group flex flex-col items-center gap-2.5 shrink-0"
              >
                <div className="p-1 rounded-full bg-gradient-to-tr from-[#8C6239] via-[#B08968] to-[#E5D3B3] transition-transform duration-300 group-hover:scale-105">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-[#FAF6F2] dark:border-[#18110D] relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.label}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-[#4A3525]/25 group-hover:bg-[#4A3525]/10 transition-colors flex items-center justify-center">
                      <Icon className="w-5 h-5 text-[#FAF6F2] drop-shadow" />
                    </div>
                  </div>
                </div>
                <span className="text-xs font-medium tracking-wide group-hover:text-[#8C6239] transition-colors">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* PEÇA DESEJO EM DESTAQUE EDITORIAL */}
      {spotlight && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <div className="surface-card rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-xl border border-[#8C6239]/20">
            <div className="lg:col-span-6 relative aspect-[4/3] lg:aspect-auto min-h-[340px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={spotlight.images[0] || "/images/lingeries/corset-rubi-1.jpg"}
                alt={spotlight.name}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-5 left-5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#4A3525]/90 text-[#FAF6F2] text-[11px] uppercase tracking-[0.2em] font-semibold backdrop-blur-xs">
                <Star className="w-3.5 h-3.5 text-[#D9B48F] fill-[#D9B48F]" />
                Peça Desejo da Semana
              </span>
            </div>

            <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center space-y-5">
              <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-semibold">
                Escolha das Clientes • Estoque Limitado
              </p>
              <h2 className="font-serif-display text-3xl sm:text-5xl font-semibold leading-tight">
                {spotlight.name}
              </h2>
              <p className="text-sm sm:text-base text-muted-brand leading-relaxed">
                {spotlight.description}
              </p>

              <div className="pt-2 space-y-1">
                {spotlight.compare_at_price && (
                  <p className="text-sm text-muted-brand line-through">
                    De {formatBRL(spotlight.compare_at_price)}
                  </p>
                )}
                <div className="flex items-baseline gap-2.5">
                  <span className="text-3xl font-bold text-[#8C6239]">
                    {formatBRL(
                      calcPixPrice(
                        spotlight.price,
                        spotlight.pix_discount_percent
                      )
                    )}
                  </span>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#8C6239]/15 text-[#8C6239]">
                    no Pix ({spotlight.pix_discount_percent}% OFF)
                  </span>
                </div>
                <p className="text-xs text-muted-brand">
                  ou {formatBRL(spotlight.price)} em até{" "}
                  {settings.max_installments}x de{" "}
                  {formatBRL(
                    calcInstallment(spotlight.price, settings.max_installments)
                  )}
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  href={`/produto/${spotlight.slug}`}
                  className="btn-bronze px-8 py-4 rounded-xl text-xs uppercase tracking-[0.2em] font-semibold inline-flex items-center gap-2"
                >
                  Quero esta peça
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/catalogo"
                  className="px-6 py-4 rounded-xl border border-brand hover:border-[#8C6239] text-xs uppercase tracking-[0.18em] font-medium transition-colors"
                >
                  Ver coleção completa
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* VITRINE CURADA 1: LINGERIES QUE ENCANTAM (APENAS 4 PEÇAS) */}
      {lingerieShowcase.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
                Seleção Especial
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold mt-1">
                Lingeries que Despertam Desejo
              </h2>
            </div>
            <Link
              href="/catalogo?categoria=lingeries"
              className="text-xs uppercase tracking-[0.18em] text-[#8C6239] font-semibold inline-flex items-center gap-1.5 hover:underline"
            >
              Ver todas as Lingeries
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {lingerieShowcase.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* BANNER EDITORIAL DE DISCRIÇÃO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="surface-card rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
              Compromisso {settings.store_name}
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold">
              {settings.discretion_title}
            </h2>
            <p className="text-sm sm:text-base text-muted-brand leading-relaxed">
              {settings.discretion_description}
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3">
            <Link
              href="/catalogo?categoria=victoria_secret"
              className="btn-bronze px-6 py-4 rounded-xl text-xs uppercase tracking-[0.18em] font-semibold text-center"
            >
              Conhecer Victoria&apos;s Secret
            </Link>
            <Link
              href="/catalogo"
              className="px-6 py-4 rounded-xl border border-brand text-xs uppercase tracking-[0.18em] font-semibold text-center hover:border-[#8C6239] transition-colors"
            >
              Ver Catálogo Completo
            </Link>
          </div>
        </div>
      </section>

      {/* VITRINE CURADA 2: SEX SHOP & VIBRADORES (APENAS 4 PEÇAS) */}
      {fallbackSexShop.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
                Favoritos das Clientes
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold mt-1">
                Mais Desejados • Sex Shop &amp; Vibradores
              </h2>
            </div>
            <Link
              href="/catalogo?categoria=sex_shop"
              className="text-xs uppercase tracking-[0.18em] text-[#8C6239] font-semibold inline-flex items-center gap-1.5 hover:underline"
            >
              Explorar catálogo
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {fallbackSexShop.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
