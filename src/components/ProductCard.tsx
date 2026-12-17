"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, Flame, ArrowRight } from "lucide-react";
import { CATEGORY_LABELS, Product } from "@/types";
import { calcInstallment, calcPixPrice, formatBRL } from "@/lib/format";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const pixPrice = calcPixPrice(product.price, product.pix_discount_percent);
  const installment = calcInstallment(product.price, 6);
  const totalStock = product.variants.reduce((acc, v) => acc + v.stock, 0);
  const lowStock = totalStock > 0 && totalStock <= 5;
  const savings =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round(
          ((product.compare_at_price - product.price) /
            product.compare_at_price) *
            100
        )
      : 0;

  return (
    <Link
      href={`/produto/${product.slug}`}
      className="group flex flex-col surface-card rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-1.5"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-[#E9DDD2] dark:bg-[#2A1F18]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.images[0] || "/images/lingeries/corset-rubi-1.jpg"}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />

        {/* Gradiente sutil inferior para destacar o botão no hover */}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#18110D]/70 via-[#18110D]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Badges de desejo e economia */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.best_seller && (
            <span className="inline-flex items-center gap-1 w-fit px-2.5 py-1 rounded-full bg-[#8C6239] text-[#FAF6F2] text-[10px] font-semibold uppercase tracking-wider shadow-sm">
              <Flame className="w-3 h-3" />
              Mais Desejado
            </span>
          )}
          <span className="inline-flex items-center gap-1 w-fit px-2.5 py-1 rounded-full bg-[#4A3525]/90 text-[#FAF6F2] text-[10px] font-medium uppercase tracking-wider backdrop-blur-xs">
            <Sparkles className="w-3 h-3 text-[#D9B48F]" />
            {product.pix_discount_percent}% OFF no Pix
          </span>
          {savings > 0 && (
            <span className="inline-block w-fit px-2.5 py-1 rounded-full bg-emerald-700/90 text-white text-[10px] font-semibold uppercase tracking-wider">
              -{savings}% OFF
            </span>
          )}
          {lowStock && (
            <span className="inline-block w-fit px-2.5 py-1 rounded-full bg-amber-900/90 text-[#FAF6F2] text-[10px] font-medium uppercase tracking-wider">
              Últimas unidades
            </span>
          )}
          {totalStock === 0 && (
            <span className="inline-block w-fit px-2.5 py-1 rounded-full bg-neutral-800 text-white text-[10px] uppercase tracking-wider">
              Esgotado
            </span>
          )}
        </div>

        {/* Botão flutuante de desejo no hover */}
        <div className="absolute bottom-3 left-3 right-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <span className="w-full py-2.5 px-4 rounded-xl bg-[#FAF6F2]/95 text-[#4A3525] text-[11px] font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-1.5 shadow-lg">
            Quero esta peça
            <ArrowRight className="w-3.5 h-3.5 text-[#8C6239]" />
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#8C6239] font-medium">
            {CATEGORY_LABELS[product.category] || "Sex Shop"}
          </p>
          <h3 className="font-serif-display text-xl font-semibold leading-snug mt-1 group-hover:text-[#8C6239] transition-colors line-clamp-2">
            {product.name}
          </h3>
          {product.subtitle && (
            <p className="text-xs text-muted-brand mt-1 line-clamp-1">
              {product.subtitle}
            </p>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-brand">
          {product.compare_at_price && (
            <p className="text-xs text-muted-brand line-through">
              {formatBRL(product.compare_at_price)}
            </p>
          )}
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-[#8C6239]">
              {formatBRL(pixPrice)}
            </span>
            <span className="text-[11px] text-muted-brand">no Pix</span>
          </div>
          <p className="text-[11px] text-muted-brand mt-0.5">
            ou {formatBRL(product.price)} em até 6x de {formatBRL(installment)}
          </p>
        </div>
      </div>
    </Link>
  );
}
