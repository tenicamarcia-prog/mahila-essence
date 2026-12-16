import { NextRequest, NextResponse } from "next/server";
import { deleteFinancialEntry } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  const { id } = await context.params;
  const ok = await deleteFinancialEntry(id);
  if (!ok) {
    return NextResponse.json(
      { error: "Lançamento não encontrado." },
      { status: 404 }
    );
  }
  return NextResponse.json({ success: true });
}
