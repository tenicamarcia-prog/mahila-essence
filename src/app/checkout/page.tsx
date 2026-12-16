"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CreditCard,
  Lock,
  MessageCircle,
  QrCode,
  Truck,
  User,
  MapPin,
  ArrowLeft,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { ShippingOption } from "@/types";
import {
  calcInstallment,
  calcPixPrice,
  cleanDigits,
  formatBRL,
  formatCEP,
  formatCPF,
  formatPhone,
  formatVariantLabel,
} from "@/lib/format";

export default function CheckoutPage() {
  const router = useRouter();
  const {
    items,
    subtotal,
    totalWeightGrams,
    appliedCoupon,
    couponDiscount,
    selectedShipping,
    shippingCep,
    setSelectedShipping,
    clearCart,
    settings,
  } = useStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Etapa 1: Dados Pessoais
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");

  // Etapa 2: Endereço
  const [cep, setCep] = useState(shippingCep || "");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [stateUf, setStateUf] = useState("");
  const [cepLoading, setCepLoading] = useState(false);

  // Etapa 3: Frete
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [chosenShipping, setChosenShipping] = useState<ShippingOption | null>(
    selectedShipping
  );

  // Etapa 4: Pagamento
  const [paymentMethod, setPaymentMethod] = useState<
    "pix" | "credit_card" | "whatsapp"
  >("pix");
  const [installments, setInstallments] = useState(1);
  const [cardHolder, setCardHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCcv, setCardCcv] = useState("");

  const afterCoupon = Math.max(0, subtotal - couponDiscount);
  const pixPrice = calcPixPrice(afterCoupon, settings.pix_discount_percent);
  const pixDiscountValue = Number((afterCoupon - pixPrice).toFixed(2));
  const shippingCost = chosenShipping?.price ?? 0;

  const finalTotal =
    paymentMethod === "pix"
      ? Number((pixPrice + shippingCost).toFixed(2))
      : Number((afterCoupon + shippingCost).toFixed(2));

  // Busca automática via ViaCEP + cálculo de frete
  const lookupCep = async (rawCep: string) => {
    const digits = cleanDigits(rawCep);
    if (digits.length !== 8) return;
    setCepLoading(true);
    setError("");
    try {
      const res = await fetch("/api/shipping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cep: digits,
          subtotal,
          weightGrams: totalWeightGrams,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.address?.street) setStreet(data.address.street);
        if (data.address?.neighborhood) setNeighborhood(data.address.neighborhood);
        if (data.address?.city) setCity(data.address.city);
        if (data.address?.state) setStateUf(data.address.state);
        if (Array.isArray(data.options)) {
          setShippingOptions(data.options);
          if (!chosenShipping && data.options.length > 0) {
            setChosenShipping(data.options[0]);
            setSelectedShipping(data.options[0], formatCEP(digits));
          }
        }
      }
    } catch {
      // ignore
    } finally {
      setCepLoading(false);
    }
  };

  useEffect(() => {
    if (shippingCep && cleanDigits(shippingCep).length === 8) {
      lookupCep(shippingCep);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-serif-display text-4xl font-semibold">
          Sua sacola está vazia
        </h1>
        <p className="text-sm text-muted-brand">
          Adicione peças à sua sacola antes de prosseguir para o checkout.
        </p>
        <Link
          href="/catalogo"
          className="btn-bronze inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-xs uppercase tracking-wider font-semibold"
        >
          Explorar Catálogo
        </Link>
      </div>
    );
  }

  const validateStep1 = () => {
    if (!name.trim() || !email.includes("@") || cleanDigits(cpf).length !== 11 || cleanDigits(phone).length < 10) {
      setError("Preencha nome completo, e-mail válido, CPF (11 dígitos) e WhatsApp.");
      return false;
    }
    setError("");
    return true;
  };

  const validateStep2 = () => {
    if (
      cleanDigits(cep).length !== 8 ||
      !street.trim() ||
      !number.trim() ||
      !neighborhood.trim() ||
      !city.trim() ||
      !stateUf.trim()
    ) {
      setError("Preencha o endereço completo de entrega.");
      return false;
    }
    setError("");
    return true;
  };

  const handleNext = async () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      if (shippingOptions.length === 0) {
        await lookupCep(cep);
      }
      setStep(3);
    } else if (step === 3) {
      if (!chosenShipping) {
        setError("Selecione uma modalidade de frete.");
        return;
      }
      setError("");
      setStep(4);
    }
  };

  const buildOrderItemsPayload = () =>
    items.map((item) => ({
      product_id: item.product.id,
      variant_id: item.variant.id,
      product_name: item.product.name,
      variant_label: formatVariantLabel(item.variant),
      quantity: item.quantity,
      unit_price: item.variant.price_override ?? item.product.price,
      total_price:
        (item.variant.price_override ?? item.product.price) * item.quantity,
      image_url: item.product.images[0] || null,
    }));

  const handleFinishOrder = async () => {
    setError("");

    if (paymentMethod === "whatsapp") {
      setSubmitting(true);
      try {
        const res = await fetch("/api/checkout/whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customer: { name, email, cpf, phone },
            shipping: {
              cep,
              street,
              number,
              complement,
              neighborhood,
              city,
              state: stateUf.toUpperCase(),
              method: chosenShipping?.name || "PAC Correios",
              cost: shippingCost,
            },
            items: buildOrderItemsPayload(),
            couponCode: appliedCoupon?.code || null,
          }),
        });
        const data = await res.json();
        const protocol = data?.order?.protocol || "";

        const itemsText = items
          .map(
            (i) =>
              `• ${i.quantity}x ${i.product.name} (${formatVariantLabel(i.variant)}) — ${formatBRL((i.variant.price_override ?? i.product.price) * i.quantity)}`
          )
          .join("\n");

        const msg = [
          `Olá, *${settings.store_name}*! Acabei de fazer meu pedido no site:`,
          protocol ? `*Protocolo:* ${protocol}` : null,
          ``,
          `*Itens:*`,
          itemsText,
          ``,
          appliedCoupon ? `*Cupom:* ${appliedCoupon.code} (-${formatBRL(couponDiscount)})` : null,
          `*Frete:* ${chosenShipping?.name} (${shippingCost === 0 ? "Grátis" : formatBRL(shippingCost)})`,
          `*Total:* ${formatBRL(afterCoupon + shippingCost)} (ou ${formatBRL(pixPrice + shippingCost)} no Pix com ${settings.pix_discount_percent}% OFF)`,
          ``,
          `*Cliente:* ${name}`,
          `*CPF:* ${cpf}`,
          `*WhatsApp:* ${phone}`,
          `*Endereço:* ${street}, ${number}${complement ? ` - ${complement}` : ""}, ${neighborhood}, ${city}/${stateUf} — CEP ${cep}`,
          ``,
          `Pode me enviar a chave Pix ou link de pagamento?`,
        ]
          .filter((line) => line !== null)
          .join("\n");

        const url = `https://wa.me/${cleanDigits(settings.whatsapp_number)}?text=${encodeURIComponent(msg)}`;
        window.open(url, "_blank", "noopener,noreferrer");

        if (res.ok && data?.order?.id) {
          clearCart();
          router.push(`/pedido/${data.order.id}`);
        }
      } catch {
        setError("Erro ao registrar pedido pelo WhatsApp. Tente novamente.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const commonPayload = {
        customer: { name, email, cpf, phone },
        shipping: {
          cep,
          street,
          number,
          complement,
          neighborhood,
          city,
          state: stateUf.toUpperCase(),
          method: chosenShipping?.name || "PAC Correios",
          cost: shippingCost,
        },
        items: buildOrderItemsPayload(),
        couponCode: appliedCoupon?.code || null,
      };

      const endpoint =
        paymentMethod === "pix" ? "/api/checkout/pix" : "/api/checkout/card";
      const payload =
        paymentMethod === "credit_card"
          ? {
              ...commonPayload,
              installments,
              card: {
                holderName: cardHolder,
                number: cardNumber,
                expiry: cardExpiry,
                ccv: cardCcv,
              },
            }
          : commonPayload;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível finalizar o pedido.");
        return;
      }

      clearCart();
      router.push(`/pedido/${data.order.id}`);
    } catch {
      setError("Erro de conexão ao finalizar o pedido. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const stepsMeta = [
    { id: 1, label: "Dados", icon: User },
    { id: 2, label: "Endereço", icon: MapPin },
    { id: 3, label: "Frete", icon: Truck },
    { id: 4, label: "Pagamento", icon: CreditCard },
  ] as const;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
          Checkout Transparente e Seguro
        </p>
        <h1 className="font-serif-display text-4xl font-semibold mt-1">
          Finalizar Pedido
        </h1>
      </div>

      {/* Indicador de Etapas */}
      <div className="grid grid-cols-4 gap-2 sm:gap-4 mb-10 max-w-3xl">
        {stepsMeta.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const done = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (s.id < step) setStep(s.id);
              }}
              className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-colors ${
                active
                  ? "border-[#8C6239] bg-[#F2E9E1] dark:bg-[#241A14]"
                  : done
                    ? "border-emerald-600/40 bg-emerald-500/5 cursor-pointer"
                    : "border-brand opacity-60"
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold ${
                  done
                    ? "bg-emerald-600 text-white"
                    : active
                      ? "bg-[#8C6239] text-[#FAF6F2]"
                      : "bg-[#4A3525]/10"
                }`}
              >
                {done ? <Check className="w-4 h-4" /> : <Icon className="w-3.5 h-3.5" />}
              </div>
              <span className="text-xs font-medium hidden sm:inline">
                {s.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Formulário */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs">
              {error}
            </div>
          )}

          {/* ETAPA 1 */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-serif-display text-2xl font-semibold">
                1. Seus Dados Pessoais
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1.5">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Mariana Silva"
                    className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none focus:ring-2 focus:ring-[#8C6239]/40"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1.5">
                    E-mail para confirmação e rastreio *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@email.com"
                    className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none focus:ring-2 focus:ring-[#8C6239]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">
                    CPF (exigido para nota/Pix) *
                  </label>
                  <input
                    type="text"
                    value={cpf}
                    onChange={(e) => setCpf(formatCPF(e.target.value))}
                    placeholder="000.000.000-00"
                    className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none focus:ring-2 focus:ring-[#8C6239]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">
                    WhatsApp *
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(formatPhone(e.target.value))}
                    placeholder="(11) 99999-9999"
                    className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none focus:ring-2 focus:ring-[#8C6239]/40"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 2 */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-serif-display text-2xl font-semibold">
                2. Endereço de Entrega Discreta
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium mb-1.5">
                    CEP * (preenchimento automático ViaCEP)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={cep}
                      onChange={(e) => {
                        const formatted = formatCEP(e.target.value);
                        setCep(formatted);
                        if (cleanDigits(formatted).length === 8) {
                          lookupCep(formatted);
                        }
                      }}
                      placeholder="00000-000"
                      className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none focus:ring-2 focus:ring-[#8C6239]/40"
                    />
                    {cepLoading && (
                      <Loader2 className="w-4 h-4 animate-spin text-[#8C6239] absolute right-3.5 top-3.5" />
                    )}
                  </div>
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium mb-1.5">
                    Rua / Logradouro *
                  </label>
                  <input
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1.5">
                    Número *
                  </label>
                  <input
                    type="text"
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium mb-1.5">
                    Complemento (Apto, Bloco)
                  </label>
                  <input
                    type="text"
                    value={complement}
                    onChange={(e) => setComplement(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium mb-1.5">
                    Bairro *
                  </label>
                  <input
                    type="text"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium mb-1.5">
                    Cidade *
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1.5">
                    UF *
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    value={stateUf}
                    onChange={(e) => setStateUf(e.target.value.toUpperCase())}
                    placeholder="SP"
                    className="w-full px-4 py-3 rounded-xl surface-elevated text-sm uppercase outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 3 */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-serif-display text-2xl font-semibold">
                3. Escolha o Frete
              </h2>
              <p className="text-xs text-muted-brand">
                Entrega para {city}/{stateUf} — CEP {cep} em caixa parda lacrada.
              </p>

              <div className="space-y-3">
                {shippingOptions.map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
                      chosenShipping?.id === opt.id
                        ? "border-[#8C6239] bg-[#8C6239]/10"
                        : "border-brand hover:border-[#8C6239]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="checkout_shipping"
                        checked={chosenShipping?.id === opt.id}
                        onChange={() => {
                          setChosenShipping(opt);
                          setSelectedShipping(opt, cep);
                        }}
                        className="accent-[#8C6239] mt-1"
                      />
                      <div>
                        <p className="text-sm font-semibold">{opt.name}</p>
                        <p className="text-xs text-muted-brand">
                          {opt.estimated_days} • {opt.description}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-[#8C6239]">
                      {opt.price === 0 ? "Grátis" : formatBRL(opt.price)}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* ETAPA 4 */}
          {step === 4 && (
            <div className="space-y-5">
              <h2 className="font-serif-display text-2xl font-semibold">
                4. Forma de Pagamento
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {settings.enable_pix && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("pix")}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      paymentMethod === "pix"
                        ? "border-[#8C6239] bg-[#8C6239]/10 ring-1 ring-[#8C6239]"
                        : "border-brand"
                    }`}
                  >
                    <QrCode className="w-5 h-5 text-[#8C6239] mb-2" />
                    <p className="text-sm font-semibold">Pix Instantâneo</p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                      {settings.pix_discount_percent}% OFF automático
                    </p>
                  </button>
                )}

                {settings.enable_card && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("credit_card")}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      paymentMethod === "credit_card"
                        ? "border-[#8C6239] bg-[#8C6239]/10 ring-1 ring-[#8C6239]"
                        : "border-brand"
                    }`}
                  >
                    <CreditCard className="w-5 h-5 text-[#8C6239] mb-2" />
                    <p className="text-sm font-semibold">Cartão de Crédito</p>
                    <p className="text-[11px] text-muted-brand">
                      Até {settings.max_installments}x sem juros
                    </p>
                  </button>
                )}

                {settings.enable_whatsapp && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("whatsapp")}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      paymentMethod === "whatsapp"
                        ? "border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600"
                        : "border-brand"
                    }`}
                  >
                    <MessageCircle className="w-5 h-5 text-emerald-600 mb-2" />
                    <p className="text-sm font-semibold">WhatsApp</p>
                    <p className="text-[11px] text-muted-brand">
                      Atendimento humano
                    </p>
                  </button>
                )}
              </div>

              {paymentMethod === "pix" && (
                <div className="p-4 rounded-2xl surface-elevated space-y-2 text-xs text-muted-brand">
                  <p className="text-sm font-semibold text-current">
                    Aprovação imediata com {settings.pix_discount_percent}% de desconto
                  </p>
                  <p>
                    Ao clicar abaixo, geraremos o QR Code e o código Pix Copia e
                    Cola via Asaas. Assim que o pagamento for confirmado, você
                    acompanhará a aprovação em tempo real.
                  </p>
                </div>
              )}

              {paymentMethod === "credit_card" && (
                <div className="space-y-3 p-4 rounded-2xl surface-elevated">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Nome impresso no cartão
                    </label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                      placeholder="MARIANA SILVA"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand bg-transparent text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Número do cartão
                    </label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="0000 0000 0000 0000"
                      maxLength={19}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand bg-transparent text-sm outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        Validade (MM/AA)
                      </label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="08/29"
                        maxLength={5}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-brand bg-transparent text-sm outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        CVV
                      </label>
                      <input
                        type="text"
                        value={cardCcv}
                        onChange={(e) => setCardCcv(e.target.value)}
                        placeholder="123"
                        maxLength={4}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-brand bg-transparent text-sm outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Parcelamento
                    </label>
                    <select
                      value={installments}
                      onChange={(e) => setInstallments(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-brand bg-[#FAF6F2] dark:bg-[#241A14] text-sm outline-none"
                    >
                      {Array.from({ length: settings.max_installments || 6 }, (_, idx) => {
                        const n = idx + 1;
                        return (
                          <option key={n} value={n}>
                            {n}x de {formatBRL(calcInstallment(afterCoupon + shippingCost, n))} sem juros
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              )}

              {paymentMethod === "whatsapp" && (
                <div className="p-4 rounded-2xl surface-elevated text-xs text-muted-brand space-y-2">
                  <p className="text-sm font-semibold text-current">
                    Finalizar pedido pelo WhatsApp
                  </p>
                  <p>
                    Abriremos uma conversa no WhatsApp da Mahila Essence já com
                    todos os itens, variações, frete e endereço formatados para
                    concluir com nossa equipe.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Botões de navegação */}
          <div className="pt-4 border-t border-brand flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                className="px-5 py-3 rounded-xl border border-brand text-xs uppercase tracking-wider font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </button>
            ) : (
              <Link
                href="/catalogo"
                className="text-xs text-muted-brand hover:underline"
              >
                Continuar comprando
              </Link>
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="btn-bronze px-7 py-3.5 rounded-xl text-xs uppercase tracking-[0.18em] font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                Continuar
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleFinishOrder}
                className={`px-7 py-3.5 rounded-xl text-xs uppercase tracking-[0.18em] font-semibold inline-flex items-center gap-2 cursor-pointer ${
                  paymentMethod === "whatsapp"
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                    : "btn-bronze"
                }`}
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {paymentMethod === "pix"
                  ? "Gerar QR Code Pix"
                  : paymentMethod === "credit_card"
                    ? "Pagar com Cartão"
                    : "Finalizar pedido pelo WhatsApp"}
              </button>
            )}
          </div>
        </div>

        {/* Resumo do Pedido */}
        <aside className="lg:col-span-5">
          <div className="surface-card rounded-3xl p-6 space-y-5 sticky top-28">
            <h3 className="font-serif-display text-2xl font-semibold">
              Resumo da Sacola
            </h3>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.variant.id} className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.product.images[0] || "/images/lingerie-editorial.jpg"}
                    alt={item.product.name}
                    className="w-14 h-16 rounded-lg object-cover bg-[#FAF6F2]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">
                      {item.product.name}
                    </p>
                    <p className="text-[11px] text-muted-brand">
                      {item.quantity}x • {formatVariantLabel(item.variant)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold">
                    {formatBRL(
                      (item.variant.price_override ?? item.product.price) *
                        item.quantity
                    )}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-brand space-y-2 text-xs">
              <div className="flex justify-between text-muted-brand">
                <span>Subtotal</span>
                <span>{formatBRL(subtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Cupom ({appliedCoupon?.code})</span>
                  <span>-{formatBRL(couponDiscount)}</span>
                </div>
              )}
              {paymentMethod === "pix" && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Desconto Pix ({settings.pix_discount_percent}% OFF)</span>
                  <span>-{formatBRL(pixDiscountValue)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-brand">
                <span>Frete</span>
                <span>
                  {chosenShipping
                    ? shippingCost === 0
                      ? "Grátis"
                      : formatBRL(shippingCost)
                    : "A calcular"}
                </span>
              </div>
              <div className="flex justify-between text-lg font-bold pt-3 border-t border-brand">
                <span>Total</span>
                <span className="text-[#8C6239]">{formatBRL(finalTotal)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-muted-brand bg-[#FAF6F2] dark:bg-[#18110D] p-3 rounded-xl border border-brand">
              <Lock className="w-4 h-4 text-[#8C6239] shrink-0" />
              <span>
                Embalagem 100% discreta sem identificação externa • Dados
                criptografados.
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
