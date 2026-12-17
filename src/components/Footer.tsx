"use client";

import React from "react";
import Link from "next/link";
import { Instagram, Lock, ShieldCheck, Truck, CreditCard, MessageCircle } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useStore } from "@/context/StoreContext";
import { cleanDigits, formatBRL } from "@/lib/format";

export function Footer() {
  const { settings } = useStore();
  const instaClean = settings.instagram_handle.replace(/^@/, "");
  const waPhone = cleanDigits(settings.whatsapp_number || "5591985375009");
  const waLink = `https://wa.me/${waPhone}?text=${encodeURIComponent(
    `Olá, ${settings.store_name}! Vim pelo site e gostaria de atendimento.`
  )}`;

  return (
    <footer className="mt-20 border-t border-brand bg-[#F2E9E1]/70 dark:bg-[#201610] no-print">
      {/* Selos de confiança */}
      <div className="border-b border-brand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#8C6239] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">
                Embalagem 100% Discreta
              </p>
              <p className="text-xs text-muted-brand mt-0.5">
                Caixa parda lacrada, sem logos ou menção ao conteúdo.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-[#8C6239] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">
                Envio para Todo o Brasil
              </p>
              <p className="text-xs text-muted-brand mt-0.5">
                {settings.free_shipping_threshold > 0
                  ? `Frete grátis PAC acima de ${formatBRL(settings.free_shipping_threshold)} com rastreio.`
                  : "Envio via PAC e SEDEX com rastreio em tempo real."}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CreditCard className="w-5 h-5 text-[#8C6239] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">
                {settings.pix_discount_percent}% OFF no Pix • {settings.max_installments}x no Cartão
              </p>
              <p className="text-xs text-muted-brand mt-0.5">
                Aprovação instantânea e extrato discreto.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#8C6239] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">
                Curadoria Hipoalergênica
              </p>
              <p className="text-xs text-muted-brand mt-0.5">
                Rendas francesas, silicone grau médico e fórmulas testadas.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Links principais */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-4">
          <BrandLogo size="md" showText />
          <p className="text-sm text-muted-brand max-w-md leading-relaxed">
            Boutique sensorial dedicada ao autocuidado, autoestima e prazer com
            elegância. Peças selecionadas para você celebrar a sua essência em
            cada detalhe.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <a
              href={`https://instagram.com/${instaClean}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#8C6239] hover:underline"
            >
              <Instagram className="w-4 h-4" />
              {settings.instagram_handle}
            </a>
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-semibold tracking-wide shadow-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Chamar no WhatsApp
            </a>
          </div>
        </div>

        <div>
          <h4 className="font-serif-display text-lg font-semibold mb-4">
            Coleções
          </h4>
          <ul className="space-y-2.5 text-sm text-muted-brand">
            <li>
              <Link href="/catalogo?categoria=lingeries" className="hover:text-[#8C6239]">
                Lingeries
              </Link>
            </li>
            <li>
              <Link href="/catalogo?categoria=victoria_secret" className="hover:text-[#8C6239]">
                Victoria&apos;s Secret
              </Link>
            </li>
            <li>
              <Link href="/catalogo?categoria=sex_shop" className="hover:text-[#8C6239]">
                Sex Shop
              </Link>
            </li>
            <li>
              <Link href="/catalogo?categoria=linha_noite" className="hover:text-[#8C6239]">
                Linha Noite
              </Link>
            </li>
            <li>
              <Link href="/catalogo?categoria=acessorios" className="hover:text-[#8C6239]">
                Acessórios
              </Link>
            </li>
            <li>
              <Link href="/catalogo?categoria=vibradores" className="hover:text-[#8C6239]">
                Vibradores
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif-display text-lg font-semibold mb-4">
            Atendimento
          </h4>
          <ul className="space-y-2.5 text-sm text-muted-brand">
            <li>
              <strong className="text-current">Endereço:</strong>{" "}
              {settings.origin_address}, {settings.origin_city}/
              {settings.origin_state} — CEP {settings.origin_cep}
            </li>
            <li>Envio para todo o Brasil • Embalagem 100% discreta</li>
            {settings.contact_email && <li>{settings.contact_email}</li>}
            {settings.hero_coupon_code && (
              <li>
                Cupom primeira compra:{" "}
                <strong className="text-[#8C6239]">{settings.hero_coupon_code}</strong>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-brand py-5 px-4 text-center text-xs text-muted-brand space-y-1">
        <p className="font-medium text-[#4A3525] dark:text-[#F5ECE4] tracking-wide">
          CEO Thamires Cavalcante
        </p>
        <p>
          © {new Date().getFullYear()} {settings.store_name} • Todos os direitos reservados • Venda proibida para menores de 18 anos.
        </p>
      </div>
    </footer>
  );
}
