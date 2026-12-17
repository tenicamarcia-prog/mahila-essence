"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  X,
  Plus,
  Minus,
  Trash2,
  Lock,
  Tag,
  Truck,
  ArrowRight,
  CheckCircle2,
  ShoppingBag,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ShippingOption } from "@/types";
import {
  calcPixPrice,
  formatBRL,
  formatCEP,
  formatVariantLabel,
} from "@/lib/format";

export function CartDrawer() {
  const {
    items,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
    subtotal,
    totalWeightGrams,
    appliedCoupon,
    couponDiscount,
    applyCoupon,
    removeCoupon,
    selectedShipping,
    shippingCep,
    setSelectedShipping,
    settings,
  } = useStore();

  const [couponCode, setCouponCode] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  const [cepInput, setCepInput] = useState(shippingCep || "");
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [shippingCity, setShippingCity] = useState("");
  const [shippingError, setShippingError] = useState("");
  const [shippingLoading, setShippingLoading] = useState(false);

  if (!isCartOpen) return null;

  const freeThreshold = settings.free_shipping_threshold || 0;
  const remainingForFreeShipping =
    freeThreshold > 0 ? Math.max(0, freeThreshold - subtotal) : 0;
  const freeShippingProgress =
    freeThreshold > 0 ? Math.min(100, (subtotal / freeThreshold) * 100) : 100;

  const afterCoupon = Math.max(0, subtotal - couponDiscount);
  const pixPrice = calcPixPrice(afterCoupon, settings.pix_discount_percent);
  const shippingCost = selectedShipping?.price ?? 0;
  const totalWithShipping = afterCoupon + shippingCost;
  const totalPixWithShipping = pixPrice + shippingCost;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponError("");
    setCouponLoading(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode.trim(), subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponError(data.error || "Cupom inválido.");
      } else {
        applyCoupon(data.coupon, data.discountAmount);
        setCouponCode("");
      }
    } catch {
      setCouponError("Erro ao validar cupom.");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCalcShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    setShippingError("");
    setShippingLoading(true);
    try {
      const res = await fetch("/api/shipping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cep: cepInput,
          subtotal,
          weightGrams: totalWeightGrams,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setShippingError(data.error || "CEP inválido.");
      } else {
        setShippingOptions(data.options || []);
        if (data.address?.city) {
          setShippingCity(`${data.address.city}/${data.address.state}`);
        }
        if (data.options?.length > 0) {
          setSelectedShipping(data.options[0], cepInput);
        }
      }
    } catch {
      setShippingError("Erro ao calcular frete.");
    } finally {
      setShippingLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={closeCart}
      />

      {/* Drawer */}
      <aside className="relative z-10 w-full max-w-md bg-[#FAF6F2] dark:bg-[#18110D] h-full shadow-2xl flex flex-col border-l border-brand">
        {/* Topo */}
        <div className="px-6 py-4 border-b border-brand flex items-center justify-between">
          <div>
            <h2 className="font-serif-display text-2xl font-semibold">
              Sua Sacola
            </h2>
            <p className="text-[11px] text-muted-brand flex items-center gap-1 mt-0.5">
              <Lock className="w-3 h-3 text-[#8C6239]" />
              Embalagem 100% discreta sem identificação externa
            </p>
          </div>
          <button
            onClick={closeCart}
            className="p-2 rounded-full hover:bg-[#F2E9E1] dark:hover:bg-[#241A14] cursor-pointer"
            aria-label="Fechar sacola"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de Frete Grátis */}
        <div className="px-6 py-3 bg-[#F2E9E1]/80 dark:bg-[#241A14] border-b border-brand">
          <div className="flex items-center justify-between text-xs mb-1.5">
            {remainingForFreeShipping > 0 ? (
              <span>
                Faltam{" "}
                <strong className="text-[#8C6239]">
                  {formatBRL(remainingForFreeShipping)}
                </strong>{" "}
                para <strong>Frete Grátis</strong>
              </span>
            ) : (
              <span className="text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Parabéns! Você ganhou Frete Grátis (PAC)
              </span>
            )}
            <span className="text-[11px] text-muted-brand">
              {Math.round(freeShippingProgress)}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#4A3525]/15 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#8C6239] transition-all duration-500 rounded-full"
              style={{ width: `${freeShippingProgress}%` }}
            />
          </div>
        </div>

        {/* Lista de Itens */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#F2E9E1] dark:bg-[#241A14] mx-auto flex items-center justify-center">
                <ShoppingBag className="w-7 h-7 text-[#8C6239]" />
              </div>
              <div>
                <p className="font-serif-display text-2xl font-medium">
                  Sua sacola está vazia
                </p>
                <p className="text-xs text-muted-brand mt-1">
                  Explore nossas coleções de Lingeries, Victoria&apos;s Secret,
                  Linha Noite, Sex Shop, Acessórios e Vibradores.
                </p>
              </div>
              <Link
                href="/catalogo"
                onClick={closeCart}
                className="btn-bronze inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs uppercase tracking-wider font-medium"
              >
                Explorar Catálogo
              </Link>
            </div>
          ) : (
            <>
              {items.map((item) => {
                const unitPrice = item.variant.price_override ?? item.product.price;
                return (
                  <div
                    key={item.variant.id}
                    className="flex gap-3.5 pb-4 border-b border-brand"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.product.images[0] || "/images/lingerie-editorial.jpg"}
                      alt={item.product.name}
                      className="w-20 h-24 rounded-xl object-cover shrink-0 bg-[#F2E9E1]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/produto/${item.product.slug}`}
                          onClick={closeCart}
                          className="text-sm font-medium leading-snug hover:text-[#8C6239] line-clamp-2"
                        >
                          {item.product.name}
                        </Link>
                        <button
                          onClick={() => removeFromCart(item.variant.id)}
                          className="text-muted-brand hover:text-red-600 p-1 cursor-pointer"
                          aria-label="Remover item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-muted-brand mt-0.5">
                        {formatVariantLabel(item.variant)}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-brand rounded-lg">
                          <button
                            onClick={() =>
                              updateQuantity(item.variant.id, item.quantity - 1)
                            }
                            className="p-1.5 hover:bg-[#F2E9E1] dark:hover:bg-[#241A14] cursor-pointer"
                            aria-label="Diminuir quantidade"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-xs font-medium">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateQuantity(item.variant.id, item.quantity + 1)
                            }
                            className="p-1.5 hover:bg-[#F2E9E1] dark:hover:bg-[#241A14] cursor-pointer"
                            aria-label="Aumentar quantidade"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold">
                          {formatBRL(unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Cupom de Desconto */}
              <div className="pt-2">
                <label className="text-xs font-medium flex items-center gap-1.5 mb-2">
                  <Tag className="w-3.5 h-3.5 text-[#8C6239]" />
                  Cupom de Desconto{" "}
                  <span className="text-muted-brand font-normal">
                    (ex.: MAHILA10)
                  </span>
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-600/30 text-xs">
                    <span className="font-medium text-emerald-800 dark:text-emerald-300">
                      {appliedCoupon.code} aplicado (-{formatBRL(couponDiscount)})
                    </span>
                    <button
                      onClick={removeCoupon}
                      className="text-muted-brand hover:underline cursor-pointer"
                    >
                      Remover
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="Digite seu cupom"
                      className="flex-1 px-3 py-2 rounded-xl surface-elevated text-xs uppercase outline-none"
                    />
                    <button
                      type="submit"
                      disabled={couponLoading}
                      className="px-4 py-2 rounded-xl border border-[#8C6239] text-[#8C6239] text-xs font-medium hover:bg-[#8C6239] hover:text-white transition-colors cursor-pointer"
                    >
                      {couponLoading ? "..." : "Aplicar"}
                    </button>
                  </form>
                )}
                {couponError && (
                  <p className="text-xs text-red-600 mt-1">{couponError}</p>
                )}
              </div>

              {/* Calculadora de Frete */}
              <div className="pt-2">
                <label className="text-xs font-medium flex items-center gap-1.5 mb-2">
                  <Truck className="w-3.5 h-3.5 text-[#8C6239]" />
                  Calcular Frete por CEP
                </label>
                <form onSubmit={handleCalcShipping} className="flex gap-2">
                  <input
                    type="text"
                    value={cepInput}
                    onChange={(e) => setCepInput(formatCEP(e.target.value))}
                    placeholder="00000-000"
                    maxLength={9}
                    className="flex-1 px-3 py-2 rounded-xl surface-elevated text-xs outline-none"
                  />
                  <button
                    type="submit"
                    disabled={shippingLoading}
                    className="px-4 py-2 rounded-xl border border-[#8C6239] text-[#8C6239] text-xs font-medium hover:bg-[#8C6239] hover:text-white transition-colors cursor-pointer"
                  >
                    {shippingLoading ? "..." : "Calcular"}
                  </button>
                </form>
                {shippingError && (
                  <p className="text-xs text-red-600 mt-1">{shippingError}</p>
                )}
                {shippingCity && (
                  <p className="text-[11px] text-muted-brand mt-1.5">
                    Destino: <strong>{shippingCity}</strong>
                  </p>
                )}
                {shippingOptions.length > 0 && (
                  <div className="mt-2.5 space-y-2">
                    {shippingOptions.map((opt) => (
                      <label
                        key={opt.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                          selectedShipping?.id === opt.id
                            ? "border-[#8C6239] bg-[#F2E9E1]/80 dark:bg-[#241A14]"
                            : "border-brand"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="cart_shipping"
                            checked={selectedShipping?.id === opt.id}
                            onChange={() => setSelectedShipping(opt, cepInput)}
                            className="accent-[#8C6239]"
                          />
                          <div>
                            <p className="font-medium">{opt.name}</p>
                            <p className="text-[11px] text-muted-brand">
                              {opt.estimated_days}
                            </p>
                          </div>
                        </div>
                        <span className="font-semibold">
                          {opt.price === 0 ? "Grátis" : formatBRL(opt.price)}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Rodapé do Carrinho */}
        {items.length > 0 && (
          <div className="p-6 border-t border-brand bg-[#F2E9E1]/50 dark:bg-[#201610] space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-muted-brand">
                <span>Subtotal</span>
                <span>{formatBRL(subtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Desconto ({appliedCoupon?.code})</span>
                  <span>-{formatBRL(couponDiscount)}</span>
                </div>
              )}
              {selectedShipping && (
                <div className="flex justify-between text-muted-brand">
                  <span>Frete ({selectedShipping.name})</span>
                  <span>
                    {selectedShipping.price === 0
                      ? "Grátis"
                      : formatBRL(selectedShipping.price)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold pt-2 border-t border-brand">
                <span>Total</span>
                <span>{formatBRL(totalWithShipping)}</span>
              </div>
              <div className="flex justify-between text-xs text-[#8C6239] font-medium">
                <span>No Pix ({settings.pix_discount_percent}% OFF automático)</span>
                <span>{formatBRL(totalPixWithShipping)}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={closeCart}
              className="btn-bronze w-full py-3.5 px-6 rounded-xl text-xs uppercase tracking-[0.18em] font-semibold flex items-center justify-center gap-2"
            >
              Finalizar Pedido
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
