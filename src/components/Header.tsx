"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Search,
  Menu,
  X,
  Moon,
  Sun,
  Lock,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { BrandLogo } from "./BrandLogo";
import { useRouter } from "next/navigation";

const NAV_LINKS = [
  { href: "/catalogo", label: "Catálogo" },
  { href: "/catalogo?categoria=lingeries", label: "Lingeries" },
  { href: "/catalogo?categoria=victoria_secret", label: "Victoria's Secret" },
  { href: "/catalogo?categoria=sex_shop", label: "Sex Shop" },
  { href: "/catalogo?categoria=linha_noite", label: "Linha Noite" },
  { href: "/catalogo?categoria=acessorios", label: "Acessórios" },
  { href: "/catalogo?categoria=vibradores", label: "Vibradores" },
];

export function Header() {
  const { itemCount, openCart, darkMode, toggleDarkMode, settings } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/catalogo?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <header className="sticky top-0 z-40 no-print">
      {/* Barra superior fixa de discrição */}
      <div className="bg-[#4A3525] text-[#FAF6F2] text-[11px] sm:text-xs py-2 px-4 text-center tracking-wide">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
          <Lock className="w-3.5 h-3.5 text-[#D9B48F] shrink-0" />
          <span>{settings.top_bar_text}</span>
        </div>
      </div>

      {/* Navegação principal */}
      <div className="backdrop-blur-md bg-[#FAF6F2]/92 dark:bg-[#18110D]/92 border-b border-brand">
        {/* Linha 1: Logo + Ações */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg hover:bg-[#F2E9E1] dark:hover:bg-[#241A14]"
              aria-label="Abrir menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link href="/" aria-label="Mahila Essence Home" className="shrink-0">
              <BrandLogo size="md" showText />
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              className="p-2.5 rounded-full hover:bg-[#F2E9E1] dark:hover:bg-[#241A14] transition-colors cursor-pointer"
              aria-label="Buscar produtos"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              onClick={toggleDarkMode}
              className="p-2.5 rounded-full hover:bg-[#F2E9E1] dark:hover:bg-[#241A14] transition-colors cursor-pointer"
              aria-label="Alternar modo escuro"
              title={darkMode ? "Modo claro" : "Modo escuro"}
            >
              {darkMode ? (
                <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-[#D9B48F]" />
              ) : (
                <Moon className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
            </button>

            <button
              onClick={openCart}
              className="relative flex items-center gap-2 py-2 px-3.5 rounded-full bg-[#F2E9E1] dark:bg-[#241A14] border border-brand hover:border-[#8C6239] transition-colors cursor-pointer"
              aria-label="Abrir sacola"
            >
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-[#8C6239]" />
              <span className="hidden sm:inline text-xs font-medium">Sacola</span>
              {itemCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#8C6239] text-[#FAF6F2] text-[11px] font-semibold flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Linha 2 (Desktop): Categorias centralizadas sem sobreposição */}
        <nav className="hidden lg:flex items-center justify-center gap-8 border-t border-brand/60 py-2.5 px-6">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[11px] uppercase tracking-[0.18em] font-medium hover:text-[#8C6239] transition-colors whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Barra de busca expansível */}
        {searchOpen && (
          <div className="border-t border-brand px-4 py-3 bg-[#FAF6F2] dark:bg-[#18110D]">
            <form
              onSubmit={handleSearch}
              className="max-w-2xl mx-auto flex items-center gap-2"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar lingerie, vibrador, óleo beijável, vela..."
                autoFocus
                className="flex-1 px-4 py-2.5 rounded-xl surface-elevated text-sm outline-none focus:ring-2 focus:ring-[#8C6239]/40"
              />
              <button
                type="submit"
                className="btn-bronze px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider font-medium cursor-pointer"
              >
                Buscar
              </button>
            </form>
          </div>
        )}

        {/* Menu Mobile */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-brand px-6 py-5 bg-[#FAF6F2] dark:bg-[#18110D] flex flex-col gap-4">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm uppercase tracking-[0.16em] py-1 border-b border-brand/60"
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
