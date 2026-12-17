"use client";

import React from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { CATEGORY_LABELS, Product } from "@/types";
import { calcInstallment, calcPixPrice, formatBRL } from "@/lib/format";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const pixPrice = calcPixPrice(product.price, product.pix_discount_percent);
  const installment = calcInstallment(product.price, 6);
  const totalStock = product.variants.reduce((acc, v) => acc + v.stock, 0);

  return (
    <Link
      href={`/produto/${product.slug}`}
      className="group flex flex-col surface-card rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-[#E9DDD2] dark:bg-[#2A1F18]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.images[0] || "/images/lingerie-editorial.jpg"}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#4A3525]/90 text-[#FAF6F2] text-[10px] font-medium uppercase tracking-wider backdrop-blur-xs">
            <Sparkles className="w-3 h-3 text-[#D9B48F]" />
            {product.pix_discount_percent}% OFF no Pix
          </span>
          {product.is_promo && product.compare_at_price && (
            <span className="inline-block w-fit px-2.5 py-1 rounded-full bg-[#8C6239] text-[#FAF6F2] text-[10px] font-semibold uppercase tracking-wider">
              Oferta
            </span>
          )}
          {totalStock === 0 && (
            <span className="inline-block w-fit px-2.5 py-1 rounded-full bg-neutral-800 text-white text-[10px] uppercase tracking-wider">
              Esgotado
            </span>
          )}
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
