"use client";

import React, { useEffect, useState } from "react";
import {
  Save,
  Upload,
  Loader2,
  CheckCircle2,
  Store,
  Truck,
  MapPin,
  CreditCard,
  Palette,
  Image as ImageIcon,
} from "lucide-react";
import { StoreSettings } from "@/types";
import { DEFAULT_STORE_SETTINGS } from "@/lib/default-settings";
import { useStore } from "@/context/StoreContext";

export function StoreSettingsPanel() {
  const { refreshSettings } = useStore();
  const [form, setForm] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) setForm({ ...DEFAULT_STORE_SETTINGS, ...d.settings });
      })
      .finally(() => setLoading(false));
  }, []);

  const updateField = <K extends keyof StoreSettings>(
    key: K,
    value: StoreSettings[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSavedOk(false);
  };

  const handleUpload = async (
    field: "logo_url" | "hero_image_url",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        updateField(field, data.url);
      }
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedOk(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        await refreshSettings();
        setSavedOk(true);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#8C6239]" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      {/* Barra fixa de salvar */}
      <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-display text-2xl font-semibold">
            Personalizar Loja, Frete & Endereços
          </h2>
          <p className="text-xs text-muted-brand">
            Altere qualquer texto, banner, endereço de remetente, tabela de frete,
            WhatsApp ou cor — tudo atualiza a loja imediatamente.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-bronze px-6 py-3 rounded-xl text-xs uppercase tracking-wider font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : savedOk ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {savedOk ? "Alterações Salvas!" : "Salvar Tudo"}
        </button>
      </div>

      {/* 1. IDENTIDADE & CONTATO */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <h3 className="font-serif-display text-xl font-semibold flex items-center gap-2 border-b border-brand pb-3">
          <Store className="w-5 h-5 text-[#8C6239]" />
          1. Identidade, Logo & Contato
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Nome da Loja</label>
            <input
              type="text"
              value={form.store_name}
              onChange={(e) => updateField("store_name", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Slogan</label>
            <input
              type="text"
              value={form.slogan}
              onChange={(e) => updateField("slogan", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              WhatsApp para Pedidos (com DDI + DDD, ex.: 5511999999999)
            </label>
            <input
              type="text"
              value={form.whatsapp_number}
              onChange={(e) => updateField("whatsapp_number", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Instagram</label>
            <input
              type="text"
              value={form.instagram_handle}
              onChange={(e) => updateField("instagram_handle", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">E-mail de Contato</label>
            <input
              type="email"
              value={form.contact_email}
              onChange={(e) => updateField("contact_email", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Logo da Marca</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={form.logo_url}
                onChange={(e) => updateField("logo_url", e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl surface-elevated text-xs outline-none"
              />
              <label className="px-3.5 py-2.5 rounded-xl border border-[#8C6239] text-[#8C6239] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#8C6239] hover:text-white transition-colors">
                {uploadingField === "logo_url" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                Upload
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUpload("logo_url", e)}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1">
              Texto da Barra Superior Fixa (Discrição & Envio)
            </label>
            <input
              type="text"
              value={form.top_bar_text}
              onChange={(e) => updateField("top_bar_text", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
        </div>
      </section>

      {/* 2. BANNER PRINCIPAL (HOME) */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <h3 className="font-serif-display text-xl font-semibold flex items-center gap-2 border-b border-brand pb-3">
          <ImageIcon className="w-5 h-5 text-[#8C6239]" />
          2. Vitrine & Banner Principal (Home)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Selo acima do título</label>
            <input
              type="text"
              value={form.hero_badge}
              onChange={(e) => updateField("hero_badge", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Imagem do Banner Principal</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={form.hero_image_url}
                onChange={(e) => updateField("hero_image_url", e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl surface-elevated text-xs outline-none"
              />
              <label className="px-3.5 py-2.5 rounded-xl border border-[#8C6239] text-[#8C6239] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#8C6239] hover:text-white transition-colors">
                {uploadingField === "hero_image_url" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                Upload
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUpload("hero_image_url", e)}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Título Principal</label>
            <input
              type="text"
              value={form.hero_title}
              onChange={(e) => updateField("hero_title", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Palavra em Destaque (Itálico)</label>
            <input
              type="text"
              value={form.hero_highlight}
              onChange={(e) => updateField("hero_highlight", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1">Subtítulo do Banner</label>
            <textarea
              rows={2}
              value={form.hero_subtitle}
              onChange={(e) => updateField("hero_subtitle", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-2 md:col-span-2">
            <div>
              <label className="block text-xs font-medium mb-1">Chamada do Cupom</label>
              <input
                type="text"
                value={form.hero_coupon_label}
                onChange={(e) => updateField("hero_coupon_label", e.target.value)}
                className="w-full px-3 py-2 rounded-xl surface-elevated text-xs outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Código no Banner</label>
              <input
                type="text"
                value={form.hero_coupon_code}
                onChange={(e) => updateField("hero_coupon_code", e.target.value.toUpperCase())}
                className="w-full px-3 py-2 rounded-xl surface-elevated text-xs uppercase outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Selo do Cupom</label>
              <input
                type="text"
                value={form.hero_coupon_badge}
                onChange={(e) => updateField("hero_coupon_badge", e.target.value)}
                className="w-full px-3 py-2 rounded-xl surface-elevated text-xs outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. ENDEREÇO DO REMETENTE & ORIGEM */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <h3 className="font-serif-display text-xl font-semibold flex items-center gap-2 border-b border-brand pb-3">
          <MapPin className="w-5 h-5 text-[#8C6239]" />
          3. Endereço de Origem & Remetente Discreto (Etiquetas)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div className="md:col-span-4">
            <label className="block text-xs font-medium mb-1">
              Nome do Remetente Discreto (sai na etiqueta dos Correios)
            </label>
            <input
              type="text"
              value={form.sender_discreet_name}
              onChange={(e) => updateField("sender_discreet_name", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1">CEP de Origem</label>
            <input
              type="text"
              value={form.origin_cep}
              onChange={(e) => updateField("origin_cep", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-medium mb-1">Endereço / Bairro</label>
            <input
              type="text"
              value={form.origin_address}
              onChange={(e) => updateField("origin_address", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1">Cidade</label>
            <input
              type="text"
              value={form.origin_city}
              onChange={(e) => updateField("origin_city", e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div className="md:col-span-1">
            <label className="block text-xs font-medium mb-1">UF</label>
            <input
              type="text"
              maxLength={2}
              value={form.origin_state}
              onChange={(e) => updateField("origin_state", e.target.value.toUpperCase())}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm uppercase outline-none"
            />
          </div>
        </div>
      </section>

      {/* 4. FRETE & ENTREGAS */}
      <section className="surface-card rounded-2xl p-6 space-y-5">
        <h3 className="font-serif-display text-xl font-semibold flex items-center gap-2 border-b border-brand pb-3">
          <Truck className="w-5 h-5 text-[#8C6239]" />
          4. Tabela de Frete & Retirada Local
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">
              Frete Grátis PAC acima de (R$) — coloque 0 para desativar
            </label>
            <input
              type="number"
              step="0.01"
              value={form.free_shipping_threshold}
              onChange={(e) =>
                updateField("free_shipping_threshold", Number(e.target.value))
              }
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Adicional por kg excedente (R$)
            </label>
            <input
              type="number"
              step="0.01"
              value={form.extra_price_per_kg}
              onChange={(e) =>
                updateField("extra_price_per_kg", Number(e.target.value))
              }
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>
        </div>

        {/* PAC */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8C6239]">
            PAC Correios (Preço Base R$ e Prazo)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl surface-elevated space-y-2">
              <p className="text-xs font-semibold">Sudeste (SP, RJ, MG, ES)</p>
              <input
                type="number"
                step="0.01"
                value={form.pac_price_se}
                onChange={(e) => updateField("pac_price_se", Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
              <input
                type="text"
                value={form.pac_days_se}
                onChange={(e) => updateField("pac_days_se", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
            </div>
            <div className="p-3 rounded-xl surface-elevated space-y-2">
              <p className="text-xs font-semibold">Sul e Centro-Oeste</p>
              <input
                type="number"
                step="0.01"
                value={form.pac_price_sul_co}
                onChange={(e) =>
                  updateField("pac_price_sul_co", Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
              <input
                type="text"
                value={form.pac_days_sul_co}
                onChange={(e) => updateField("pac_days_sul_co", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
            </div>
            <div className="p-3 rounded-xl surface-elevated space-y-2">
              <p className="text-xs font-semibold">Norte e Nordeste</p>
              <input
                type="number"
                step="0.01"
                value={form.pac_price_n_ne}
                onChange={(e) =>
                  updateField("pac_price_n_ne", Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
              <input
                type="text"
                value={form.pac_days_n_ne}
                onChange={(e) => updateField("pac_days_n_ne", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
            </div>
          </div>
        </div>

        {/* SEDEX */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8C6239]">
            SEDEX Expresso (Preço Base R$ e Prazo)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl surface-elevated space-y-2">
              <p className="text-xs font-semibold">Sudeste (SP, RJ, MG, ES)</p>
              <input
                type="number"
                step="0.01"
                value={form.sedex_price_se}
                onChange={(e) =>
                  updateField("sedex_price_se", Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
              <input
                type="text"
                value={form.sedex_days_se}
                onChange={(e) => updateField("sedex_days_se", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
            </div>
            <div className="p-3 rounded-xl surface-elevated space-y-2">
              <p className="text-xs font-semibold">Sul e Centro-Oeste</p>
              <input
                type="number"
                step="0.01"
                value={form.sedex_price_sul_co}
                onChange={(e) =>
                  updateField("sedex_price_sul_co", Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
              <input
                type="text"
                value={form.sedex_days_sul_co}
                onChange={(e) => updateField("sedex_days_sul_co", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
            </div>
            <div className="p-3 rounded-xl surface-elevated space-y-2">
              <p className="text-xs font-semibold">Norte e Nordeste</p>
              <input
                type="number"
                step="0.01"
                value={form.sedex_price_n_ne}
                onChange={(e) =>
                  updateField("sedex_price_n_ne", Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
              <input
                type="text"
                value={form.sedex_days_n_ne}
                onChange={(e) => updateField("sedex_days_n_ne", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-brand bg-transparent text-xs"
              />
            </div>
          </div>
        </div>

        {/* Entrega / Retirada Local */}
        <div className="pt-2 border-t border-brand space-y-3">
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={form.local_delivery_enabled}
              onChange={(e) =>
                updateField("local_delivery_enabled", e.target.checked)
              }
              className="accent-[#8C6239] w-4 h-4"
            />
            Ativar opção de Retirada Discreta / Motoboy Local
          </label>
          {form.local_delivery_enabled && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-muted-brand mb-1">
                  Nome da opção
                </label>
                <input
                  type="text"
                  value={form.local_delivery_name}
                  onChange={(e) =>
                    updateField("local_delivery_name", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-xl surface-elevated text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted-brand mb-1">
                  Taxa (R$ — 0 para Grátis)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={form.local_delivery_price}
                  onChange={(e) =>
                    updateField("local_delivery_price", Number(e.target.value))
                  }
                  className="w-full px-3 py-2 rounded-xl surface-elevated text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted-brand mb-1">
                  Prazo / Instrução
                </label>
                <input
                  type="text"
                  value={form.local_delivery_days}
                  onChange={(e) =>
                    updateField("local_delivery_days", e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-xl surface-elevated text-xs outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. PAGAMENTO & CORES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="surface-card rounded-2xl p-6 space-y-4">
          <h3 className="font-serif-display text-xl font-semibold flex items-center gap-2 border-b border-brand pb-3">
            <CreditCard className="w-5 h-5 text-[#8C6239]" />
            5. Regras de Pagamento
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">
                Desconto no Pix (%)
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={form.pix_discount_percent}
                onChange={(e) =>
                  updateField("pix_discount_percent", Number(e.target.value))
                }
                className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Máx. Parcelas Cartão
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={form.max_installments}
                onChange={(e) =>
                  updateField("max_installments", Number(e.target.value))
                }
                className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 pt-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.enable_pix}
                onChange={(e) => updateField("enable_pix", e.target.checked)}
                className="accent-[#8C6239]"
              />
              Pix Dinâmico
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.enable_card}
                onChange={(e) => updateField("enable_card", e.target.checked)}
                className="accent-[#8C6239]"
              />
              Cartão de Crédito
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.enable_whatsapp}
                onChange={(e) =>
                  updateField("enable_whatsapp", e.target.checked)
                }
                className="accent-[#8C6239]"
              />
              Finalizar pelo WhatsApp
            </label>
          </div>

          <div className="pt-3 border-t border-brand space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8C6239]">
                Chave Pix Direta da Loja (Opcional — Taxa Zero)
              </p>
              <p className="text-[11px] text-muted-brand mt-0.5">
                Preencha sua chave Pix (CPF, CNPJ, e-mail, telefone ou aleatória)
                para o site gerar QR Code Pix direto para sua conta sem precisar de
                Asaas. Se preferir enviar a chave manualmente no WhatsApp, deixe em
                branco.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Sua Chave Pix
              </label>
              <input
                type="text"
                value={form.direct_pix_key || ""}
                onChange={(e) => updateField("direct_pix_key", e.target.value)}
                placeholder="Ex.: mahilaessence2026@gmail.com ou seu CPF/telefone"
                className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Nome do Titular Pix
                </label>
                <input
                  type="text"
                  value={form.direct_pix_holder || ""}
                  onChange={(e) =>
                    updateField("direct_pix_holder", e.target.value)
                  }
                  placeholder="Ex.: MARCIA CARDOSO"
                  className="w-full px-3.5 py-2 rounded-xl surface-elevated text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Cidade do Titular
                </label>
                <input
                  type="text"
                  value={form.direct_pix_city || ""}
                  onChange={(e) =>
                    updateField("direct_pix_city", e.target.value)
                  }
                  placeholder="Ex.: SAO PAULO"
                  className="w-full px-3.5 py-2 rounded-xl surface-elevated text-xs outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="surface-card rounded-2xl p-6 space-y-4">
          <h3 className="font-serif-display text-xl font-semibold flex items-center gap-2 border-b border-brand pb-3">
            <Palette className="w-5 h-5 text-[#8C6239]" />
            6. Cores da Marca (Modo Claro)
          </h3>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl surface-elevated">
              <span>Fundo Principal</span>
              <input
                type="color"
                value={form.color_bg}
                onChange={(e) => updateField("color_bg", e.target.value)}
                className="w-8 h-8 rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl surface-elevated">
              <span>Cards / Blocos</span>
              <input
                type="color"
                value={form.color_card}
                onChange={(e) => updateField("color_card", e.target.value)}
                className="w-8 h-8 rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl surface-elevated">
              <span>Textos</span>
              <input
                type="color"
                value={form.color_text}
                onChange={(e) => updateField("color_text", e.target.value)}
                className="w-8 h-8 rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl surface-elevated">
              <span>Botões / Destaque</span>
              <input
                type="color"
                value={form.color_accent}
                onChange={(e) => updateField("color_accent", e.target.value)}
                className="w-8 h-8 rounded cursor-pointer"
              />
            </label>
          </div>
        </section>
      </div>
    </form>
  );
}
