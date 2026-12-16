import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getAdminEmail,
  getAdminPassword,
  isAdminAuthenticated,
} from "@/lib/admin-auth";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(req: NextRequest) {
  try {
    const { email, password } = (await req.json()) as {
      email?: string;
      password?: string;
    };

    const normalizedEmail = (email || "").trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return NextResponse.json(
        { error: "Informe o e-mail e a senha de administrador." },
        { status: 400 }
      );
    }

    let valid = false;

    // 1. Tenta Supabase Auth se configurado
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (!error && data.user) {
          valid = true;
        }
      }
    }

    // 2. Validação oficial de administrador (e-mail + senha)
    if (
      !valid &&
      normalizedEmail === getAdminEmail() &&
      password === getAdminPassword()
    ) {
      valid = true;
    }

    if (!valid) {
      return NextResponse.json(
        { error: "E-mail ou senha inválidos. Verifique e tente novamente." },
        { status: 401 }
      );
    }

    const token = createSessionToken(normalizedEmail);
    const res = NextResponse.json({ authenticated: true, email: normalizedEmail });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Erro ao autenticar." }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
