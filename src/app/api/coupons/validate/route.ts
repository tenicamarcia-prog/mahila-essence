import { NextRequest, NextResponse } from "next/server";
import { findCouponByCode } from "@/lib/db";
import { formatBRL } from "@/lib/format";

export async function POST(req: NextRequest) {
  try {
    const { code, subtotal } = (await req.json()) as {
      code?: string;
      subtotal?: number;
    };
    if (!code) {
      return NextResponse.json(
        { error: "Informe um código de cupom." },
        { status: 400 }
      );
    }
    const coupon = await findCouponByCode(code);
    if (!coupon || !coupon.active) {
      return NextResponse.json(
        { error: "Cupom inválido ou expirado." },
        { status: 404 }
      );
    }
    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      return NextResponse.json({ error: "Este cupom expirou." }, { status: 400 });
    }
    if (coupon.max_uses && coupon.used_count >= coupon.max_uses) {
      return NextResponse.json(
        { error: "Este cupom atingiu o limite de utilizações." },
        { status: 400 }
      );
    }
    const orderSub = Number(subtotal || 0);
    if (orderSub < coupon.min_order_value) {
      return NextResponse.json(
        {
          error: `Pedido mínimo de ${formatBRL(coupon.min_order_value)} para usar ${coupon.code}.`,
        },
        { status: 400 }
      );
    }

    const discountAmount =
      coupon.discount_type === "percent"
        ? Number(((orderSub * coupon.discount_value) / 100).toFixed(2))
        : Math.min(orderSub, coupon.discount_value);

    return NextResponse.json({
      coupon,
      discountAmount,
    });
  } catch {
    return NextResponse.json(
      { error: "Erro ao validar cupom." },
      { status: 500 }
    );
  }
}
