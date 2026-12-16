import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "mahila_admin_session";

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || "mahila-essence-dev-secret-key-2026";
}

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || "mahilaessence2026@gmail.com")
    .trim()
    .toLowerCase();
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "mahila2026";
}

export function createSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 1000 * 60 * 60 * 12 })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token?: string | null): { email: string } | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf-8")
    ) as { email: string; exp: number };
    if (Date.now() > parsed.exp) return null;
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return Boolean(verifySessionToken(token));
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
