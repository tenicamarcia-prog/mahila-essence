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
} from "lucide-react";
import { getAllProducts, getStoreSettings } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import { formatBRL } from "@/lib/format";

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

export default async function HomePage() {
  const [products, settings] = await Promise.all([
    getAllProducts(),
    getStoreSettings(),
  ]);
  const featuredList = products.filter((p) => p.featured);
  const featured = (featuredList.length > 0 ? featuredList : products).slice(0, 8);
  const bestSellers = products.filter((p) => p.best_seller).slice(0, 4);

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
                  • Frete grátis acima de {formatBRL(settings.free_shipping_threshold)}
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
                      Use o cupom <span className="underline">{settings.hero_coupon_code}</span>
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

      {/* ATALHOS CIRCULARES ESTILO DESTAQUES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-10">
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

      {/* VITRINE DE DESTAQUES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
              Curadoria Exclusiva
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold mt-1">
              Destaques da Boutique
            </h2>
          </div>
          <Link
            href="/catalogo"
            className="text-xs uppercase tracking-[0.18em] text-[#8C6239] font-semibold inline-flex items-center gap-1.5 hover:underline"
          >
            Ver tudo
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* BANNER EDITORIAL DE DISCRIÇÃO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="surface-card rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
              Compromisso Mahila Essence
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

      {/* MAIS VENDIDOS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
              Favoritos das Clientes
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold mt-1">
              Mais Vendidos
            </h2>
          </div>
          <Link
            href="/catalogo"
            className="text-xs uppercase tracking-[0.18em] text-[#8C6239] font-semibold inline-flex items-center gap-1.5 hover:underline"
          >
            Explorar
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
