import { Order } from "@/types";
import { formatBRL } from "./format";

export async function sendOrderPaidNotifications(order: Order): Promise<{
  telegram: boolean;
  email: boolean;
}> {
  const results = { telegram: false, email: false };

  const itemsList = order.items
    .map(
      (i) =>
        `• ${i.quantity}x ${i.product_name} (${i.variant_label}) — ${formatBRL(i.total_price)}`
    )
    .join("\n");

  const summaryText = [
    `✨ *NOVO PEDIDO PAGO — MAHILA ESSENCE*`,
    ``,
    `📋 *Protocolo:* ${order.protocol}`,
    `💳 *Pagamento:* ${order.payment_method.toUpperCase()} — *${formatBRL(order.total)}*`,
    ``,
    `👤 *Cliente:* ${order.customer_name}`,
    `📱 *WhatsApp:* ${order.customer_phone}`,
    `📧 *E-mail:* ${order.customer_email}`,
    ``,
    `📦 *Entrega (${order.shipping_method}):*`,
    `${order.shipping_street}, ${order.shipping_number}${order.shipping_complement ? ` (${order.shipping_complement})` : ""}`,
    `${order.shipping_neighborhood} — ${order.shipping_city}/${order.shipping_state} • CEP ${order.shipping_cep}`,
    ``,
    `🛍️ *Itens:*`,
    itemsList,
    ``,
    `🔒 _Lembrete: Enviar em embalagem 100% discreta._`,
  ].join("\n");

  // 1. Notificação via Telegram Bot
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (botToken && chatId && !botToken.includes("seu_token")) {
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: summaryText,
            parse_mode: "Markdown",
          }),
        }
      );
      results.telegram = res.ok;
    } catch (err) {
      console.error("Telegram notification error:", err);
    }
  }

  // 2. Notificação via Resend E-mail
  const resendKey = process.env.RESEND_API_KEY;
  const notifyEmail = process.env.STORE_NOTIFICATION_EMAIL;
  if (resendKey && notifyEmail && !resendKey.includes("re_seu")) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Mahila Essence <pedidos@mahilaessence.com.br>",
          to: [notifyEmail],
          subject: `Novo Pedido Pago ${order.protocol} — ${formatBRL(order.total)}`,
          text: summaryText.replace(/\*/g, "").replace(/_/g, ""),
        }),
      });
      results.email = res.ok;
    } catch (err) {
      console.error("Resend email notification error:", err);
    }
  }

  return results;
}
