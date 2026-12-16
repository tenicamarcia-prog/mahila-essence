export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function calcPixPrice(price: number, discountPercent = 5): number {
  return Number((price * (1 - discountPercent / 100)).toFixed(2));
}

export function calcInstallment(price: number, installments = 6): number {
  return Number((price / installments).toFixed(2));
}

export function formatVariantLabel(variant: {
  size?: string | null;
  color?: string | null;
  voltage?: string | null;
}): string {
  const parts = [variant.size, variant.color, variant.voltage].filter(Boolean);
  return parts.length > 0 ? parts.join(" • ") : "Padrão";
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function generateProtocol(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `MH-${y}${m}${d}-${rand}`;
}

export function cleanDigits(val: string): string {
  return val.replace(/\D/g, "");
}

export function formatCEP(val: string): string {
  const digits = cleanDigits(val).slice(0, 8);
  if (digits.length > 5) {
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }
  return digits;
}

export function formatCPF(val: string): string {
  const digits = cleanDigits(val).slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function formatPhone(val: string): string {
  const digits = cleanDigits(val).slice(0, 11);
  if (digits.length <= 10) {
    return digits
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  }
  return digits
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d)/, "$1-$2");
}
