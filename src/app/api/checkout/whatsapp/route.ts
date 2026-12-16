import { NextRequest, NextResponse } from "next/server";
import { createOrder, findCouponByCode, getStoreSettings } from "@/lib/db";
import { generateProtocol } from "@/lib/format";
import { OrderItem } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      customer,
      shipping,
      items,
      couponCode,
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
    } = body;

    if (!customer?.name || !items?.length) {
      return NextResponse.json(
        { error: "Dados do cliente e itens são obrigatórios." },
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

    const afterCoupon = Math.max(0, subtotal - couponDiscount);
    const shippingCost = Number(shipping?.cost || 0);
    const total = Number((afterCoupon + shippingCost).toFixed(2));
    const protocol = generateProtocol();

    const order = await createOrder({
      protocol,
      status: "AGUARDANDO_PAGAMENTO",
      payment_method: "whatsapp",
      installments: 1,
      customer_name: customer.name,
      customer_email: customer.email || "whatsapp@mahilaessence.com.br",
      customer_cpf: customer.cpf || "000.000.000-00",
      customer_phone: customer.phone || "",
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
      tracking_code: null,
      notes: `Pedido enviado via WhatsApp (${settings.pix_discount_percent}% OFF disponível se pagar no Pix)`,
      items: items.map((i) => ({
        ...i,
        total_price: Number((Number(i.unit_price) * Number(i.quantity)).toFixed(2)),
      })),
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error("POST /api/checkout/whatsapp error:", err);
    return NextResponse.json(
      { error: "Erro ao registrar pedido via WhatsApp." },
      { status: 500 }
    );
  }
}
