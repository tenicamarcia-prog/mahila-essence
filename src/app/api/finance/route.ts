import { NextRequest, NextResponse } from "next/server";
import { createFinancialEntry, getAllFinancialEntries } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  const entries = await getAllFinancialEntries();
  return NextResponse.json({ entries });
}

export async function POST(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  try {
    const body = await req.json();
    if (!body.description || !body.amount) {
      return NextResponse.json(
        { error: "Descrição e valor são obrigatórios." },
        { status: 400 }
      );
    }
    const entry = await createFinancialEntry({
      type:
        body.type === "income" || body.type === "investment"
          ? body.type
          : "expense",
      category: body.category || "outros",
      description: String(body.description).trim(),
      amount: Number(body.amount),
      date: body.date || new Date().toISOString().slice(0, 10),
      notes: body.notes || null,
    });
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    console.error("POST /api/finance error:", err);
    return NextResponse.json(
      { error: "Erro ao registrar lançamento financeiro." },
      { status: 500 }
    );
  }
}
