import { NextRequest, NextResponse } from "next/server";
import { deleteCoupon, updateCoupon } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json();
  const coupon = await updateCoupon(id, body);
  if (!coupon) {
    return NextResponse.json({ error: "Cupom não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ coupon });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  const { id } = await context.params;
  const ok = await deleteCoupon(id);
  if (!ok) {
    return NextResponse.json({ error: "Cupom não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
