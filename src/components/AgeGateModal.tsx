"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Lock } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

const AGE_KEY = "mahila_age_verified_v1";

export function AgeGateModal() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const verified = localStorage.getItem(AGE_KEY);
      if (!verified) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const handleConfirm = () => {
    try {
      localStorage.setItem(AGE_KEY, "true");
    } catch {
      // ignore
    }
    setVisible(false);
  };

  const handleLeave = () => {
    window.location.href = "https://www.google.com";
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-md p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
    >
      <div className="surface-elevated max-w-md w-full rounded-2xl p-8 text-center shadow-2xl border border-[#8C6239]/25">
        <div className="flex justify-center mb-5">
          <BrandLogo size="lg" showText={false} />
        </div>

        <p className="text-xs uppercase tracking-[0.28em] text-[#8C6239] font-medium mb-2">
          Acesso Restrito • +18
        </p>

        <h2
          id="age-gate-title"
          className="font-serif-display text-3xl font-semibold mb-3"
        >
          Bem-vinda à Mahila Essence
        </h2>

        <p className="text-sm text-muted-brand leading-relaxed mb-6">
          Nossa boutique sensorial oferece lingeries autorais, perfumaria e
          acessórios íntimos destinados exclusivamente a maiores de{" "}
          <strong>18 anos</strong>.
        </p>

        <div className="flex items-center justify-center gap-2 text-xs text-muted-brand bg-[#F2E9E1]/80 dark:bg-[#241A14] rounded-lg px-3 py-2.5 mb-6">
          <Lock className="w-3.5 h-3.5 text-[#8C6239] shrink-0" />
          <span>Navegação segura e entregas em embalagem 100% discreta</span>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={handleConfirm}
            className="btn-bronze w-full py-3.5 px-6 rounded-xl text-sm font-medium tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            Tenho 18 anos ou mais — Entrar
          </button>

          <button
            onClick={handleLeave}
            className="w-full py-2.5 px-6 rounded-xl text-xs text-muted-brand hover:underline cursor-pointer"
          >
            Sou menor de 18 anos — Sair
          </button>
        </div>
      </div>
    </div>
  );
}
