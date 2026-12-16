import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createProduct, getAllProducts } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { slugify } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeInactive = searchParams.get("all") === "true";
    const products = await getAllProducts(includeInactive);
    return NextResponse.json(
      { products },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json(
      { error: "Erro ao listar produtos." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }
    const body = await req.json();
    const slug = body.slug?.trim() || slugify(body.name || "produto");
    const product = await createProduct({
      slug,
      name: body.name,
      subtitle: body.subtitle || "",
      description: body.description || "",
      category: body.category || "lingeries",
      price: Number(body.price) || 0,
      compare_at_price: body.compare_at_price ? Number(body.compare_at_price) : null,
      pix_discount_percent: Number(body.pix_discount_percent ?? 5),
      images:
        Array.isArray(body.images) && body.images.length > 0
          ? body.images
          : ["/images/lingerie-editorial.jpg"],
      featured: Boolean(body.featured),
      best_seller: Boolean(body.best_seller),
      is_promo: Boolean(body.is_promo),
      active: body.active !== false,
      weight_grams: Number(body.weight_grams || 250),
      length_cm: Number(body.length_cm || 22),
      width_cm: Number(body.width_cm || 16),
      height_cm: Number(body.height_cm || 6),
      care_guide: body.care_guide || "",
      size_guide: body.size_guide || "",
      tags: Array.isArray(body.tags) ? body.tags : [],
      variants: Array.isArray(body.variants) ? body.variants : [],
    });
    revalidatePath("/");
    revalidatePath("/catalogo");
    revalidatePath(`/produto/${product.slug}`);
    revalidatePath("/produto/[slug]", "page");
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error("POST /api/products error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao criar produto." },
      { status: 500 }
    );
  }
}
