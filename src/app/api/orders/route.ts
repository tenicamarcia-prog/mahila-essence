import { NextResponse } from "next/server";
import { getAllOrders } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  const orders = await getAllOrders();
  return NextResponse.json({ orders });
}
