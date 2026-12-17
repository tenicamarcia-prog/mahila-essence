"use client";

import React from "react";
import Link from "next/link";
import { Instagram, Lock, ShieldCheck, Truck, CreditCard } from "lucide-react";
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
              aria-label="Chamar no WhatsApp"
              title="Chamar no WhatsApp"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-sm hover:scale-105 transition-all"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 32 32"
                className="w-5 h-5 fill-current"
                aria-hidden="true"
              >
                <path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.256.59 4.46 1.71 6.404L3.2 28.8l6.564-1.692a12.74 12.74 0 0 0 6.24 1.624h.006c7.058 0 12.796-5.74 12.796-12.8 0-3.42-1.334-6.634-3.756-9.052A12.72 12.72 0 0 0 16.004 3.2zm0 23.36h-.004a10.6 10.6 0 0 1-5.406-1.482l-.388-.23-3.896 1.004 1.04-3.798-.252-.402a10.56 10.56 0 0 1-1.626-5.652c0-5.844 4.756-10.6 10.604-10.6 2.832 0 5.492 1.104 7.494 3.108a10.53 10.53 0 0 1 3.104 7.496c0 5.844-4.756 10.556-10.67 10.556zm5.814-7.938c-.318-.16-1.886-.93-2.178-1.036-.292-.106-.504-.16-.716.16-.212.318-.822 1.036-1.008 1.248-.186.212-.372.238-.69.08-.318-.16-1.344-.496-2.56-1.58-.946-.844-1.586-1.886-1.772-2.204-.186-.318-.02-.49.14-.648.144-.142.318-.372.478-.558.16-.186.212-.318.318-.53.106-.212.054-.398-.026-.558-.08-.16-.716-1.726-.982-2.364-.258-.62-.52-.536-.716-.546l-.61-.01c-.212 0-.558.08-.85.398-.292.318-1.114 1.088-1.114 2.654s1.14 3.078 1.3 3.29c.16.212 2.244 3.428 5.436 4.806.76.328 1.352.524 1.814.67.762.242 1.456.208 2.004.126.612-.092 1.886-.77 2.152-1.514.266-.744.266-1.38.186-1.514-.08-.132-.292-.212-.61-.372z" />
              </svg>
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
