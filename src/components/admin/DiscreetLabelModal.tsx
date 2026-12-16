"use client";

import React from "react";
import { Printer, X, Lock } from "lucide-react";
import { Order } from "@/types";
import { formatBRL } from "@/lib/format";
import { useStore } from "@/context/StoreContext";

interface DiscreetLabelModalProps {
  order: Order;
  onClose: () => void;
}

export function DiscreetLabelModal({
  order,
  onClose,
}: DiscreetLabelModalProps) {
  const { settings } = useStore();
  const totalQty = order.items.reduce((acc, i) => acc + i.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="bg-white text-neutral-900 max-w-2xl w-full rounded-2xl shadow-2xl overflow-hidden">
        {/* Ações (ocultas na impressão) */}
        <div className="no-print flex items-center justify-between px-6 py-4 bg-[#FAF6F2] border-b border-neutral-200">
          <div className="flex items-center gap-2 text-xs font-medium text-[#4A3525]">
            <Lock className="w-4 h-4 text-[#8C6239]" />
            Etiqueta & Declaração de Conteúdo 100% Discreta
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-4 py-2 rounded-lg bg-[#8C6239] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-neutral-200 cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Área imprimível */}
        <div className="p-8 space-y-6 text-sm">
          {/* Etiqueta de Endereçamento */}
          <div className="border-2 border-neutral-900 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-300 pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-neutral-500">
                  Etiqueta de Postagem — Envio Discreto
                </p>
                <p className="font-bold text-base">Protocolo {order.protocol}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold uppercase">
                  {order.shipping_method}
                </p>
                {order.tracking_code && (
                  <p className="text-xs font-mono">{order.tracking_code}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <p className="text-[10px] uppercase tracking-wider font-bold text-neutral-500 mb-1">
                  Destinatário
                </p>
                <p className="font-bold text-base">{order.customer_name}</p>
                <p>
                  {order.shipping_street}, {order.shipping_number}
                  {order.shipping_complement
                    ? ` — ${order.shipping_complement}`
                    : ""}
                </p>
                <p>{order.shipping_neighborhood}</p>
                <p>
                  {order.shipping_city} / {order.shipping_state}
                </p>
                <p className="font-mono font-bold text-base mt-1">
                  CEP: {order.shipping_cep}
                </p>
              </div>

              <div className="border-t sm:border-t-0 sm:border-l border-neutral-200 pt-3 sm:pt-0 sm:pl-5">
                <p className="text-[10px] uppercase tracking-wider font-bold text-neutral-500 mb-1">
                  Remetente (Discreto)
                </p>
                <p className="font-semibold">
                  {settings.sender_discreet_name || "M.E. Comércio & Moda Ltda"}
                </p>
                <p className="text-xs text-neutral-600">
                  {settings.origin_address} — {settings.origin_city}/
                  {settings.origin_state}
                </p>
                <p className="text-xs font-mono text-neutral-600">
                  CEP: {settings.origin_cep}
                </p>
                <p className="text-xs text-neutral-600 mt-2">
                  Sem menção a conteúdo íntimo na embalagem externa.
                </p>
              </div>
            </div>
          </div>

          {/* Declaração de Conteúdo Discreta */}
          <div className="border border-neutral-400 rounded-xl p-5 space-y-3">
            <h3 className="text-center font-bold uppercase text-xs tracking-widest border-b border-neutral-300 pb-2">
              Declaração de Conteúdo (Versão Discreta)
            </h3>

            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-300 text-left">
                  <th className="py-1.5">Item</th>
                  <th className="py-1.5">Descrição Genérica</th>
                  <th className="py-1.5 text-center">Qtd.</th>
                  <th className="py-1.5 text-right">Valor</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-neutral-200">
                  <td className="py-2">01</td>
                  <td className="py-2">
                    Artigos de Moda, Vestuário e Cuidados Pessoais
                  </td>
                  <td className="py-2 text-center">{totalQty}</td>
                  <td className="py-2 text-right font-semibold">
                    {formatBRL(order.subtotal)}
                  </td>
                </tr>
              </tbody>
            </table>

            <p className="text-[10px] text-neutral-500 leading-relaxed pt-2">
              Declaro que não me enquadro no conceito de contribuinte previsto no
              art. 4º da Lei Complementar nº 87/1996 e que o conteúdo deste
              volume está em conformidade com as normas postais vigentes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
