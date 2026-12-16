import { NextRequest, NextResponse } from "next/server";
import { ShippingOption } from "@/types";
import { cleanDigits } from "@/lib/format";
import { getStoreSettings } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      cep?: string;
      subtotal?: number;
      weightGrams?: number;
    };
    const cep = cleanDigits(body.cep || "");
    if (cep.length !== 8) {
      return NextResponse.json(
        { error: "Informe um CEP válido com 8 dígitos." },
        { status: 400 }
      );
    }

    const settings = await getStoreSettings();
    const subtotal = Number(body.subtotal || 0);
    const weightKg = Math.max(0.3, Number(body.weightGrams || 300) / 1000);
    const freeEligible =
      settings.free_shipping_threshold > 0 &&
      subtotal >= settings.free_shipping_threshold;

    let city = "";
    let state = "";
    let neighborhood = "";
    let street = "";
    try {
      const viaRes = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
        next: { revalidate: 3600 },
      });
      if (viaRes.ok) {
        const via = (await viaRes.json()) as {
          erro?: boolean;
          localidade?: string;
          uf?: string;
          bairro?: string;
          logradouro?: string;
        };
        if (!via.erro) {
          city = via.localidade || "";
          state = via.uf || "";
          neighborhood = via.bairro || "";
          street = via.logradouro || "";
        }
      }
    } catch {
      // Fallback silencioso
    }

    const regionDigit = Number(cep[0]);
    const isSoutheast = regionDigit <= 3;
    const isSouthOrCenter =
      regionDigit === 7 || regionDigit === 8 || regionDigit === 9;

    const pacBase = isSoutheast
      ? settings.pac_price_se
      : isSouthOrCenter
        ? settings.pac_price_sul_co
        : settings.pac_price_n_ne;
    const sedexBase = isSoutheast
      ? settings.sedex_price_se
      : isSouthOrCenter
        ? settings.sedex_price_sul_co
        : settings.sedex_price_n_ne;
    const weightExtra = Math.max(0, weightKg - 0.5) * settings.extra_price_per_kg;

    const pacPrice = freeEligible
      ? 0
      : Number((pacBase + weightExtra).toFixed(2));
    const sedexPrice = Number((sedexBase + weightExtra * 1.4).toFixed(2));

    const options: ShippingOption[] = [
      {
        id: "pac",
        name: freeEligible ? "PAC Correios (Frete Grátis)" : "PAC Correios",
        carrier: "Correios",
        price: pacPrice,
        estimated_days: isSoutheast
          ? settings.pac_days_se
          : isSouthOrCenter
            ? settings.pac_days_sul_co
            : settings.pac_days_n_ne,
        description: "Envio econômico em caixa parda 100% discreta",
      },
      {
        id: "sedex",
        name: "SEDEX Expresso",
        carrier: "Correios",
        price: sedexPrice,
        estimated_days: isSoutheast
          ? settings.sedex_days_se
          : isSouthOrCenter
            ? settings.sedex_days_sul_co
            : settings.sedex_days_n_ne,
        description: "Entrega expressa com rastreio em tempo real e sigilo total",
      },
    ];

    if (settings.local_delivery_enabled) {
      options.push({
        id: "local",
        name: settings.local_delivery_name,
        carrier: settings.store_name,
        price: Number(settings.local_delivery_price || 0),
        estimated_days: settings.local_delivery_days,
        description: settings.local_delivery_description,
      });
    }

    return NextResponse.json({
      cep,
      address: { street, neighborhood, city, state },
      freeShippingEligible: freeEligible,
      options,
    });
  } catch {
    return NextResponse.json(
      { error: "Erro ao calcular frete." },
      { status: 500 }
    );
  }
}
