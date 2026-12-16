import { NextRequest, NextResponse } from "next/server";
import { createCoupon, getAllCoupons } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export async function GET() {
  const coupons = await getAllCoupons();
  return NextResponse.json({ coupons });
}

export async function POST(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  const body = await req.json();
  if (!body.code || !body.discount_value) {
    return NextResponse.json(
      { error: "Código e valor do desconto são obrigatórios." },
      { status: 400 }
    );
  }
  const coupon = await createCoupon({
    code: String(body.code).toUpperCase().trim(),
    description: body.description || "",
    discount_type: body.discount_type === "fixed" ? "fixed" : "percent",
    discount_value: Number(body.discount_value),
    min_order_value: Number(body.min_order_value || 0),
    max_uses: body.max_uses ? Number(body.max_uses) : null,
    active: body.active !== false,
    expires_at: body.expires_at || null,
  });
  return NextResponse.json({ coupon }, { status: 201 });
}
