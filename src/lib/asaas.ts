import QRCode from "qrcode";
import { cleanDigits } from "./format";
import { generateDirectPixBRCode } from "./pix-brcode";

export interface AsaasPixResult {
  paymentId: string;
  qrCodeBase64: string;
  copyPaste: string;
  expiresAt: string;
  mode: "asaas_production" | "asaas_sandbox" | "direct_pix" | "demo_sandbox";
}

function getAsaasBaseUrl(): string {
  const env = (process.env.ASAAS_ENV || "sandbox").toLowerCase();
  return env === "production"
    ? "https://api.asaas.com/v3"
    : "https://sandbox.asaas.com/api/v3";
}

export function isAsaasConfigured(): boolean {
  const key = process.env.ASAAS_API_KEY;
  return Boolean(key && key.length > 10 && !key.includes("sua_chave"));
}

async function ensureAsaasCustomer(params: {
  name: string;
  email: string;
  cpf: string;
  phone: string;
}): Promise<string> {
  const baseUrl = getAsaasBaseUrl();
  const apiKey = process.env.ASAAS_API_KEY!;
  const cpfCnpj = cleanDigits(params.cpf);

  const searchRes = await fetch(`${baseUrl}/customers?cpfCnpj=${cpfCnpj}`, {
    headers: { access_token: apiKey, "Content-Type": "application/json" },
  });
  if (searchRes.ok) {
    const searchJson = (await searchRes.json()) as { data?: { id: string }[] };
    if (searchJson.data && searchJson.data.length > 0) {
      return searchJson.data[0].id;
    }
  }

  const createRes = await fetch(`${baseUrl}/customers`, {
    method: "POST",
    headers: { access_token: apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      name: params.name,
      email: params.email,
      cpfCnpj,
      mobilePhone: cleanDigits(params.phone),
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Asaas customer error: ${errText}`);
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

/**
 * Generates an EMV-formatted Pix Copia e Cola string for local sandbox demos
 * when ASAAS_API_KEY is not configured yet.
 */
function buildDemoPixPayload(protocol: string, amount: number): string {
  const amountStr = amount.toFixed(2);
  return `00020126580014BR.GOV.BCB.PIX0136mahila.essence.sandbox@asaas.com.br52040000530398654${String(
    amountStr.length
  ).padStart(2, "0")}${amountStr}5802BR5914MAHILA ESSENCE6009SAO PAULO62150511${protocol.replace(
    /[^A-Z0-9]/gi,
    ""
  )}6304A1B2`;
}

export async function createAsaasPixCharge(params: {
  protocol: string;
  amount: number;
  customer: {
    name: string;
    email: string;
    cpf: string;
    phone: string;
  };
  directPix?: {
    key: string;
    holder: string;
    city: string;
  };
}): Promise<AsaasPixResult> {
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  if (isAsaasConfigured()) {
    const baseUrl = getAsaasBaseUrl();
    const apiKey = process.env.ASAAS_API_KEY!;
    const customerId = await ensureAsaasCustomer(params.customer);

    const dueDate = new Date().toISOString().split("T")[0];
    const chargeRes = await fetch(`${baseUrl}/payments`, {
      method: "POST",
      headers: { access_token: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        customer: customerId,
        billingType: "PIX",
        value: params.amount,
        dueDate,
        description: `Pedido Mahila Essence ${params.protocol}`,
        externalReference: params.protocol,
      }),
    });

    if (!chargeRes.ok) {
      const errText = await chargeRes.text();
      throw new Error(`Asaas Pix charge error: ${errText}`);
    }
    const charge = (await chargeRes.json()) as { id: string };

    const qrRes = await fetch(`${baseUrl}/payments/${charge.id}/pixQrCode`, {
      headers: { access_token: apiKey, "Content-Type": "application/json" },
    });

    if (!qrRes.ok) {
      const errText = await qrRes.text();
      throw new Error(`Asaas Pix QR error: ${errText}`);
    }

    const qr = (await qrRes.json()) as {
      encodedImage: string;
      payload: string;
      expirationDate?: string;
    };

    const env = (process.env.ASAAS_ENV || "sandbox").toLowerCase();
    return {
      paymentId: charge.id,
      qrCodeBase64: qr.encodedImage.startsWith("data:")
        ? qr.encodedImage
        : `data:image/png;base64,${qr.encodedImage}`,
      copyPaste: qr.payload,
      expiresAt: qr.expirationDate || expiresAt,
      mode: env === "production" ? "asaas_production" : "asaas_sandbox",
    };
  }

  // 2. Pix Direto da Loja (BR Code EMV oficial, taxa zero, direto para a chave cadastrada no /admin)
  if (params.directPix?.key && params.directPix.key.trim().length > 3) {
    const copyPaste = generateDirectPixBRCode({
      pixKey: params.directPix.key.trim(),
      merchantName: params.directPix.holder || "MAHILA ESSENCE",
      merchantCity: params.directPix.city || "SAO PAULO",
      amount: params.amount,
      txid: params.protocol,
    });
    const qrCodeBase64 = await QRCode.toDataURL(copyPaste, {
      width: 300,
      margin: 2,
      color: {
        dark: "#4A3525",
        light: "#FAF6F2",
      },
    });
    return {
      paymentId: `pix_direct_${Date.now()}`,
      qrCodeBase64,
      copyPaste,
      expiresAt,
      mode: "direct_pix",
    };
  }

  // 3. Fallback funcional de demonstração para desenvolvimento local sem ASAAS_API_KEY
  const copyPaste = buildDemoPixPayload(params.protocol, params.amount);
  const qrCodeBase64 = await QRCode.toDataURL(copyPaste, {
    width: 300,
    margin: 2,
    color: {
      dark: "#4A3525",
      light: "#FAF6F2",
    },
  });

  return {
    paymentId: `pay_sandbox_${Date.now()}`,
    qrCodeBase64,
    copyPaste,
    expiresAt,
    mode: "demo_sandbox",
  };
}

export interface AsaasCardResult {
  paymentId: string;
  status: string;
  mode: "asaas_production" | "asaas_sandbox" | "demo_sandbox";
}

export async function createAsaasCardCharge(params: {
  protocol: string;
  amount: number;
  installments: number;
  remoteIp?: string;
  customer: {
    name: string;
    email: string;
    cpf: string;
    phone: string;
  };
  address: {
    cep: string;
    number: string;
  };
  card: {
    holderName: string;
    number: string;
    expiry: string;
    ccv: string;
  };
}): Promise<AsaasCardResult> {
  if (isAsaasConfigured()) {
    const baseUrl = getAsaasBaseUrl();
    const apiKey = process.env.ASAAS_API_KEY!;
    const customerId = await ensureAsaasCustomer(params.customer);

    const [expMonthRaw, expYearRaw] = params.card.expiry.split("/");
    const expiryMonth = (expMonthRaw || "12").trim().padStart(2, "0");
    const expiryYear =
      (expYearRaw || "29").trim().length === 2
        ? `20${(expYearRaw || "29").trim()}`
        : (expYearRaw || "2029").trim();

    const dueDate = new Date().toISOString().split("T")[0];
    const installmentCount = Math.max(1, params.installments);
    const installmentValue = Number((params.amount / installmentCount).toFixed(2));

    const chargeBody: Record<string, unknown> = {
      customer: customerId,
      billingType: "CREDIT_CARD",
      dueDate,
      description: `Pedido Mahila Essence ${params.protocol}`,
      externalReference: params.protocol,
      creditCard: {
        holderName: params.card.holderName,
        number: cleanDigits(params.card.number),
        expiryMonth,
        expiryYear,
        ccv: cleanDigits(params.card.ccv),
      },
      creditCardHolderInfo: {
        name: params.customer.name,
        email: params.customer.email,
        cpfCnpj: cleanDigits(params.customer.cpf),
        postalCode: cleanDigits(params.address.cep),
        addressNumber: params.address.number,
        mobilePhone: cleanDigits(params.customer.phone),
      },
      remoteIp: params.remoteIp || "127.0.0.1",
    };

    if (installmentCount > 1) {
      chargeBody.installmentCount = installmentCount;
      chargeBody.installmentValue = installmentValue;
    } else {
      chargeBody.value = params.amount;
    }

    const chargeRes = await fetch(`${baseUrl}/payments`, {
      method: "POST",
      headers: { access_token: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(chargeBody),
    });

    if (!chargeRes.ok) {
      const errText = await chargeRes.text();
      throw new Error(`Asaas Cartão recusado: ${errText}`);
    }

    const charge = (await chargeRes.json()) as { id: string; status: string };
    const env = (process.env.ASAAS_ENV || "sandbox").toLowerCase();
    return {
      paymentId: charge.id,
      status: charge.status,
      mode: env === "production" ? "asaas_production" : "asaas_sandbox",
    };
  }

  return {
    paymentId: `card_sandbox_${Date.now()}`,
    status: "CONFIRMED",
    mode: "demo_sandbox",
  };
}
