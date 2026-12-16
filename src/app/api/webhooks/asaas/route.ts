import { NextRequest, NextResponse } from "next/server";
import { getOrderByAsaasPaymentId, getOrderById, updateOrder } from "@/lib/db";
import { sendOrderPaidNotifications } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  try {
    const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN;
    const receivedToken = req.headers.get("asaas-access-token");

    const body = await req.json();
    const isSandboxSimulation = Boolean(body.simulateSandbox);

    // Valida o token do Asaas em produção (permite simulação local quando ASAAS_WEBHOOK_TOKEN não está ativo)
    if (
      expectedToken &&
      !expectedToken.includes("seu_token") &&
      !isSandboxSimulation &&
      receivedToken !== expectedToken
    ) {
      return NextResponse.json({ error: "Token inválido." }, { status: 401 });
    }

    const event: string = body.event || "";
    const paymentId: string | undefined = body.payment?.id || body.asaasPaymentId;
    const orderId: string | undefined = body.orderId || body.payment?.externalReference;

    const paidEvents = [
      "PAYMENT_RECEIVED",
      "PAYMENT_CONFIRMED",
      "PAYMENT_DUNNING_RECEIVED",
    ];

    if (!paidEvents.includes(event) && !isSandboxSimulation) {
      return NextResponse.json({ received: true, ignored: event });
    }

    let order = paymentId ? await getOrderByAsaasPaymentId(paymentId) : null;
    if (!order && orderId) {
      order = await getOrderById(orderId);
    }

    if (!order) {
      return NextResponse.json(
        { error: "Pedido não encontrado para este pagamento." },
        { status: 404 }
      );
    }

    if (order.status === "PAGO") {
      return NextResponse.json({ received: true, alreadyPaid: true, order });
    }

    const updated = await updateOrder(order.id, {
      status: "PAGO",
      paid_at: new Date().toISOString(),
    });

    const notifications = updated
      ? await sendOrderPaidNotifications(updated)
      : { telegram: false, email: false };

    return NextResponse.json({
      received: true,
      order: updated,
      notifications,
    });
  } catch (err) {
    console.error("POST /api/webhooks/asaas error:", err);
    return NextResponse.json(
      { error: "Erro ao processar webhook Asaas." },
      { status: 500 }
    );
  }
}
