"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Lock,
  Loader2,
  Sparkles,
  Package,
  MessageCircle,
} from "lucide-react";
import { Order, ORDER_STATUS_LABELS } from "@/types";
import { cleanDigits, formatBRL } from "@/lib/format";
import { useStore } from "@/context/StoreContext";

export default function PedidoConfirmacaoPage() {
  const { settings } = useStore();
  const params = useParams<{ id: string }>();
  const orderId = params?.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(1800);
  const [simulating, setSimulating] = useState(false);

  const fetchOrder = async () => {
    if (!orderId) return;
    try {
      const res = await fetch(`/api/orders/${orderId}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrder(data.order);
        if (data.order?.pix_expires_at) {
          const diff = Math.max(
            0,
            Math.floor(
              (new Date(data.order.pix_expires_at).getTime() - Date.now()) / 1000
            )
          );
          setRemainingSeconds(diff);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  // Polling em tempo real enquanto aguarda pagamento Pix
  useEffect(() => {
    if (!order || order.status !== "AGUARDANDO_PAGAMENTO") return;
    const poll = setInterval(() => {
      fetchOrder();
    }, 4000);
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => {
      clearInterval(poll);
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.status, orderId]);

  const handleCopyPix = async () => {
    if (!order?.pix_copy_paste) return;
    try {
      await navigator.clipboard.writeText(order.pix_copy_paste);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleSimulateWebhook = async () => {
    if (!order) return;
    setSimulating(true);
    try {
      await fetch("/api/webhooks/asaas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "PAYMENT_RECEIVED",
          orderId: order.id,
          asaasPaymentId: order.asaas_payment_id,
          simulateSandbox: true,
        }),
      });
      await fetchOrder();
    } finally {
      setSimulating(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#8C6239]" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif-display text-3xl font-semibold">
          Pedido não encontrado
        </h1>
        <Link
          href="/"
          className="btn-bronze inline-block px-6 py-3 rounded-xl text-xs uppercase tracking-wider"
        >
          Voltar para a Loja
        </Link>
      </div>
    );
  }

  const isPaid =
    order.status === "PAGO" ||
    order.status === "ENVIADO" ||
    order.status === "ENTREGUE";
  const isDirectPix = Boolean(order.asaas_payment_id?.startsWith("pix_direct_"));
  const isWhatsappOrder = order.payment_method === "whatsapp";
  const whatsappProofUrl = `https://wa.me/${cleanDigits(settings.whatsapp_number)}?text=${encodeURIComponent(
    `Olá, ${settings.store_name}! Segue o comprovante / atendimento do meu pedido *${order.protocol}* (${order.customer_name}) no valor de *${formatBRL(order.total)}*.`
  )}`;
  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const secs = String(remainingSeconds % 60).padStart(2, "0");

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Cabeçalho de Status */}
      <div className="surface-card rounded-3xl p-6 sm:p-8 text-center space-y-4">
        <div
          className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center ${
            isPaid
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
              : "bg-[#8C6239]/15 text-[#8C6239]"
          }`}
        >
          {isPaid ? (
            <CheckCircle2 className="w-9 h-9" />
          ) : (
            <Clock className="w-9 h-9" />
          )}
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
            Protocolo {order.protocol}
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold mt-1">
            {isPaid
              ? "Pagamento Confirmado!"
              : isWhatsappOrder
                ? "Pedido Registrado via WhatsApp!"
                : "Aguardando Pagamento Pix"}
          </h1>
          <p className="text-sm text-muted-brand mt-2">
            {isPaid
              ? "Recebemos seu pagamento! Nossa equipe já está preparando seu pedido em embalagem 100% discreta."
              : isWhatsappOrder
                ? "Seu pedido já está reservado no nosso sistema! Nossa equipe enviará a chave Pix pelo WhatsApp para concluir."
                : isDirectPix
                  ? "Escaneie o QR Code ou copie o código Pix abaixo e envie o comprovante no nosso WhatsApp para agilizar o envio."
                  : "Escaneie o QR Code ou copie o código Pix abaixo. A confirmação acontece automaticamente em segundos."}
          </p>
        </div>

        {/* Barra de Status em Tempo Real */}
        <div className="flex items-center justify-center gap-3 pt-2 text-xs">
          <span
            className={`px-3 py-1 rounded-full font-medium ${
              isPaid
                ? "bg-emerald-600 text-white"
                : "bg-[#8C6239] text-[#FAF6F2]"
            }`}
          >
            {ORDER_STATUS_LABELS[order.status]}
          </span>
          {!isPaid && (
            <span className="text-muted-brand flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8C6239]" />
              Verificando pagamento em tempo real...
            </span>
          )}
        </div>
      </div>

      {/* Área do QR Code Pix (quando pendente) */}
      {!isPaid && order.payment_method === "pix" && (
        <div className="surface-card rounded-3xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5 flex flex-col items-center gap-3">
            {order.pix_qr_code_base64 && (
              <div className="p-3 bg-[#FAF6F2] rounded-2xl border border-[#8C6239]/25 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={order.pix_qr_code_base64}
                  alt="QR Code Pix Mahila Essence"
                  className="w-56 h-56 object-contain"
                />
              </div>
            )}
            <p className="text-xs font-medium text-[#8C6239]">
              Expira em: <span className="font-mono font-bold">{mins}:{secs}</span>
            </p>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div>
              <h2 className="font-serif-display text-2xl font-semibold">
                Pix Copia e Cola
              </h2>
              <p className="text-xs text-muted-brand mt-1">
                Valor com 5% OFF aplicado:{" "}
                <strong className="text-[#8C6239] text-sm">
                  {formatBRL(order.total)}
                </strong>
              </p>
            </div>

            <div className="p-3 rounded-xl surface-elevated font-mono text-[11px] break-all max-h-24 overflow-y-auto">
              {order.pix_copy_paste}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleCopyPix}
                className="btn-bronze px-6 py-3 rounded-xl text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Código Copiado!" : "Copiar Código Pix"}
              </button>

              {isDirectPix && (
                <a
                  href={whatsappProofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enviar Comprovante no WhatsApp
                </a>
              )}

              {order.asaas_payment_id?.startsWith("pay_sandbox_") && (
                <button
                  type="button"
                  disabled={simulating}
                  onClick={handleSimulateWebhook}
                  className="px-5 py-3 rounded-xl border border-emerald-600 text-emerald-700 dark:text-emerald-400 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  {simulating
                    ? "Confirmando..."
                    : "Simular Confirmação Pix (Sandbox)"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Ação WhatsApp quando pedido foi feito via WhatsApp */}
      {!isPaid && isWhatsappOrder && (
        <div className="surface-card rounded-3xl p-6 text-center space-y-4">
          <p className="text-sm text-muted-brand">
            Caso o WhatsApp não tenha aberto automaticamente, clique abaixo para
            falar com nossa equipe e receber a chave Pix:
          </p>
          <a
            href={whatsappProofUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs uppercase tracking-wider font-semibold transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Abrir WhatsApp da Loja
          </a>
        </div>
      )}

      {/* Detalhes do Pedido */}
      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-brand pb-4">
          <h2 className="font-serif-display text-2xl font-semibold flex items-center gap-2">
            <Package className="w-5 h-5 text-[#8C6239]" />
            Resumo do Pedido
          </h2>
          <span className="text-xs text-muted-brand flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-[#8C6239]" />
            Envio 100% discreto
          </span>
        </div>

        <div className="space-y-3">
          {order.items.map((item, idx) => (
            <div
              key={item.id || idx}
              className="flex items-center justify-between text-sm py-2 border-b border-brand/60"
            >
              <div>
                <p className="font-medium">{item.product_name}</p>
                <p className="text-xs text-muted-brand">
                  {item.quantity}x • {item.variant_label}
                </p>
              </div>
              <span className="font-semibold">{formatBRL(item.total_price)}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 text-xs">
          <div className="space-y-1">
            <p className="uppercase tracking-wider font-semibold text-[#8C6239]">
              Endereço de Entrega
            </p>
            <p className="font-medium text-sm">{order.customer_name}</p>
            <p className="text-muted-brand">
              {order.shipping_street}, {order.shipping_number}
              {order.shipping_complement ? ` (${order.shipping_complement})` : ""}
            </p>
            <p className="text-muted-brand">
              {order.shipping_neighborhood} — {order.shipping_city}/
              {order.shipping_state} • CEP {order.shipping_cep}
            </p>
            <p className="text-muted-brand pt-1">
              Modalidade: <strong>{order.shipping_method}</strong>
            </p>
            {order.tracking_code && (
              <p className="text-emerald-700 dark:text-emerald-400 font-semibold pt-1">
                Código de Rastreio: {order.tracking_code}
              </p>
            )}
          </div>

          <div className="space-y-1.5 md:text-right">
            <p className="text-muted-brand">
              Subtotal: {formatBRL(order.subtotal)}
            </p>
            {order.coupon_discount > 0 && (
              <p className="text-emerald-700 dark:text-emerald-400">
                Cupom ({order.coupon_code}): -{formatBRL(order.coupon_discount)}
              </p>
            )}
            {order.pix_discount > 0 && (
              <p className="text-emerald-700 dark:text-emerald-400">
                Desconto Pix (5%): -{formatBRL(order.pix_discount)}
              </p>
            )}
            <p className="text-muted-brand">
              Frete:{" "}
              {order.shipping_cost === 0
                ? "Grátis"
                : formatBRL(order.shipping_cost)}
            </p>
            <p className="text-lg font-bold text-[#8C6239] pt-1">
              Total: {formatBRL(order.total)}
            </p>
          </div>
        </div>
      </div>

      <div className="text-center">
        <Link
          href="/"
          className="text-xs uppercase tracking-[0.2em] text-[#8C6239] font-semibold hover:underline"
        >
          Voltar para a Boutique Mahila Essence
        </Link>
      </div>
    </div>
  );
}
