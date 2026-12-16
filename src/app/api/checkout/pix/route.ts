import { NextRequest, NextResponse } from "next/server";
import { createOrder, findCouponByCode, getStoreSettings } from "@/lib/db";
import { createAsaasPixCharge } from "@/lib/asaas";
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

    if (!customer?.name || !customer?.email || !customer?.cpf || !items?.length) {
      return NextResponse.json(
        { error: "Dados do cliente e itens do pedido são obrigatórios." },
        { status: 400 }
      );
    }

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

    const settings = await getStoreSettings();
    const afterCoupon = Math.max(0, subtotal - couponDiscount);
    const pixDiscount = Number(
      ((afterCoupon * settings.pix_discount_percent) / 100).toFixed(2)
    );
    const shippingCost = Number(shipping?.cost || 0);
    const total = Number((afterCoupon - pixDiscount + shippingCost).toFixed(2));
    const protocol = generateProtocol();

    const pixCharge = await createAsaasPixCharge({
      protocol,
      amount: total,
      customer,
      directPix: settings.direct_pix_key
        ? {
            key: settings.direct_pix_key,
            holder: settings.direct_pix_holder || settings.store_name,
            city: settings.direct_pix_city || settings.origin_city || "SAO PAULO",
          }
        : undefined,
    });

    const order = await createOrder({
      protocol,
      status: "AGUARDANDO_PAGAMENTO",
      payment_method: "pix",
      installments: 1,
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
      pix_discount: pixDiscount,
      total,
      asaas_payment_id: pixCharge.paymentId,
      pix_qr_code_base64: pixCharge.qrCodeBase64,
      pix_copy_paste: pixCharge.copyPaste,
      pix_expires_at: pixCharge.expiresAt,
      tracking_code: null,
      items: items.map((i) => ({
        ...i,
        total_price: Number((Number(i.unit_price) * Number(i.quantity)).toFixed(2)),
      })),
    });

    return NextResponse.json({
      order,
      pixMode: pixCharge.mode,
    });
  } catch (err) {
    console.error("POST /api/checkout/pix error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Não foi possível gerar o pagamento Pix.",
      },
      { status: 500 }
    );
  }
}
