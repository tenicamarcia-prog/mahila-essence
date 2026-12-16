import { NextRequest, NextResponse } from "next/server";
import { getOrderById, updateOrder } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ order });
}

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
  const updated = await updateOrder(id, {
    ...(body.status ? { status: body.status } : {}),
    ...(body.tracking_code !== undefined ? { tracking_code: body.tracking_code } : {}),
    ...(body.notes !== undefined ? { notes: body.notes } : {}),
    ...(body.status === "PAGO" ? { paid_at: new Date().toISOString() } : {}),
  });
  if (!updated) {
    return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ order: updated });
}
