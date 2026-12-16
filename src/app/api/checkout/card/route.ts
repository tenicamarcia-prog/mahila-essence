import { NextRequest, NextResponse } from "next/server";
import { createOrder, findCouponByCode, getStoreSettings } from "@/lib/db";
import { createAsaasCardCharge } from "@/lib/asaas";
import { generateProtocol } from "@/lib/format";
import { sendOrderPaidNotifications } from "@/lib/notifications";
import { OrderItem } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      customer,
      shipping,
      items,
      couponCode,
      installments = 1,
      card,
    }: {
      customer: { name: string; email: string; cpf: string; phone: string };
      shipping: {
        cep: string;
        street: string;
        number: string;
        complement?: string;
        neighborhood: string;
        city: string;
        state: string;
        method: string;
        cost: number;
      };
      items: OrderItem[];
      couponCode?: string | null;
      installments?: number;
      card?: { holderName: string; number: string; expiry: string; ccv: string };
    } = body;

    if (!customer?.name || !customer?.email || !items?.length) {
      return NextResponse.json(
        { error: "Dados incompletos para finalizar com cartão." },
        { status: 400 }
      );
    }

    if (!card?.holderName || !card?.number || !card?.expiry || !card?.ccv) {
      return NextResponse.json(
        { error: "Preencha todos os dados do cartão de crédito." },
        { status: 400 }
      );
    }

    const settings = await getStoreSettings();
    const subtotal = Number(
      items
        .reduce((acc, item) => acc + Number(item.unit_price) * Number(item.quantity), 0)
        .toFixed(2)
    );

    let couponDiscount = 0;
    let appliedCouponCode: string | null = null;
    if (couponCode) {
      const coupon = await findCouponByCode(couponCode);
      if (coupon && coupon.active && subtotal >= coupon.min_order_value) {
        appliedCouponCode = coupon.code;
        couponDiscount =
          coupon.discount_type === "percent"
            ? Number(((subtotal * coupon.discount_value) / 100).toFixed(2))
            : Math.min(subtotal, coupon.discount_value);
      }
    }

    const shippingCost = Number(shipping?.cost || 0);
    const total = Number((Math.max(0, subtotal - couponDiscount) + shippingCost).toFixed(2));
    const protocol = generateProtocol();
    const safeInstallments = Math.min(
      settings.max_installments || 6,
      Math.max(1, Number(installments || 1))
    );

    const forwardedFor = req.headers.get("x-forwarded-for");
    const remoteIp = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";

    const cardCharge = await createAsaasCardCharge({
      protocol,
      amount: total,
      installments: safeInstallments,
      remoteIp,
      customer,
      address: { cep: shipping.cep, number: shipping.number },
      card,
    });

    const isConfirmed =
      cardCharge.status === "CONFIRMED" || cardCharge.status === "RECEIVED";

    const order = await createOrder({
      protocol,
      status: isConfirmed ? "PAGO" : "AGUARDANDO_PAGAMENTO",
      payment_method: "credit_card",
      installments: safeInstallments,
      customer_name: customer.name,
      customer_email: customer.email,
      customer_cpf: customer.cpf,
      customer_phone: customer.phone,
      shipping_cep: shipping.cep,
      shipping_street: shipping.street,
      shipping_number: shipping.number,
      shipping_complement: shipping.complement || null,
      shipping_neighborhood: shipping.neighborhood,
      shipping_city: shipping.city,
      shipping_state: shipping.state,
      shipping_method: shipping.method,
      shipping_cost: shippingCost,
      subtotal,
      coupon_code: appliedCouponCode,
      coupon_discount: couponDiscount,
      pix_discount: 0,
      total,
      asaas_payment_id: cardCharge.paymentId,
      paid_at: isConfirmed ? new Date().toISOString() : null,
      tracking_code: null,
      notes: `Cartão final ${card.number.replace(/\D/g, "").slice(-4)} em ${safeInstallments}x (${cardCharge.mode})`,
      items: items.map((i) => ({
        ...i,
        total_price: Number((Number(i.unit_price) * Number(i.quantity)).toFixed(2)),
      })),
    });

    if (isConfirmed) {
      await sendOrderPaidNotifications(order);
    }

    return NextResponse.json({ order, cardMode: cardCharge.mode });
  } catch (err) {
    console.error("POST /api/checkout/card error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao processar pagamento com cartão.",
      },
      { status: 500 }
    );
  }
}
