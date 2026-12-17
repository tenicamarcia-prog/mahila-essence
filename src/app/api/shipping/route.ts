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

    // Cálculo com origem oficial em Belém/PA (CEP 66073-300)
    const prefix2 = Number(cep.slice(0, 2));
    const regionDigit = Number(cep[0]);
    const isBelemMetro = prefix2 === 66 || prefix2 === 67;
    const isPara = prefix2 >= 66 && prefix2 <= 68;
    const isNorthNortheast = regionDigit === 4 || regionDigit === 5 || regionDigit === 6;
    const isSouth = regionDigit === 8 || regionDigit === 9;

    const weightExtra = Math.max(0, weightKg - 0.5) * settings.extra_price_per_kg;

    let pacBase: number;
    let sedexBase: number;
    let pacDays: string;
    let sedexDays: string;

    if (isBelemMetro) {
      pacBase = 14.9;
      sedexBase = 21.9;
      pacDays = "1 a 3 dias úteis";
      sedexDays = "1 a 2 dias úteis";
    } else if (isPara) {
      pacBase = 18.9;
      sedexBase = 28.9;
      pacDays = "2 a 4 dias úteis";
      sedexDays = "1 a 2 dias úteis";
    } else if (isNorthNortheast) {
      pacBase = settings.pac_price_n_ne;
      sedexBase = settings.sedex_price_n_ne;
      pacDays = settings.pac_days_n_ne;
      sedexDays = settings.sedex_days_n_ne;
    } else if (isSouth) {
      pacBase = settings.pac_price_sul_co;
      sedexBase = settings.sedex_price_sul_co;
      pacDays = settings.pac_days_sul_co;
      sedexDays = settings.sedex_days_sul_co;
    } else {
      // Sudeste e Centro-Oeste saindo de Belém/PA
      pacBase = settings.pac_price_se;
      sedexBase = settings.sedex_price_se;
      pacDays = settings.pac_days_se;
      sedexDays = settings.sedex_days_se;
    }

    const pacPrice = freeEligible
      ? 0
      : Number((pacBase + weightExtra).toFixed(2));
    const sedexPrice = Number((sedexBase + weightExtra * 1.4).toFixed(2));

    const options: ShippingOption[] = [];

    // Se o cliente for de Belém / Região Metropolitana, destaca Retirada/Motoboy no topo
    if (settings.local_delivery_enabled && isBelemMetro) {
      options.push({
        id: "local",
        name: settings.local_delivery_name,
        carrier: settings.store_name,
        price: Number(settings.local_delivery_price || 0),
        estimated_days: settings.local_delivery_days,
        description: settings.local_delivery_description,
      });
    }

    options.push(
      {
        id: "pac",
        name: freeEligible ? "PAC Correios (Frete Grátis)" : "PAC Correios",
        carrier: "Correios",
        price: pacPrice,
        estimated_days: pacDays,
        description: `Saída de ${settings.origin_city}/${settings.origin_state} (CEP ${settings.origin_cep}) em caixa parda 100% discreta`,
      },
      {
        id: "sedex",
        name: "SEDEX Expresso",
        carrier: "Correios",
        price: sedexPrice,
        estimated_days: sedexDays,
        description: `Entrega expressa saindo de ${settings.origin_city}/${settings.origin_state} com rastreio e sigilo total`,
      }
    );

    // Mantém opção de retirada disponível também para outros CEPs (caso cliente esteja em Belém)
    if (settings.local_delivery_enabled && !isBelemMetro) {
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
      originCep: settings.origin_cep,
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
