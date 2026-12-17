"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { cleanDigits } from "@/lib/format";

export function WhatsAppFloat() {
  const pathname = usePathname();
  const { settings } = useStore();

  // Oculta no painel administrativo
  if (pathname?.startsWith("/admin")) return null;

  const phone = cleanDigits(settings.whatsapp_number || "5591985375009");
  if (!phone) return null;

  const text = `Olá, ${settings.store_name}! Vim pelo site e gostaria de atendimento.`;
  const href = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Chamar no WhatsApp"
      className="no-print fixed bottom-5 right-5 z-40 group inline-flex items-center gap-2.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white pl-4 pr-4 sm:pr-5 py-3.5 rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-0.5"
    >
      <MessageCircle className="w-5 h-5 fill-white/15 shrink-0" />
      <span className="hidden sm:inline text-xs font-semibold tracking-wide">
        Chamar no WhatsApp
      </span>
    </a>
  );
}
