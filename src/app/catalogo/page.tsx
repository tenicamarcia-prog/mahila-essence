import React from "react";
import { getAllProducts } from "@/lib/db";
import { CatalogClient } from "@/components/CatalogClient";

export const dynamic = "force-dynamic";

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string; q?: string; promo?: string }>;
}) {
  const params = await searchParams;
  const products = await getAllProducts();

  return (
    <CatalogClient
      products={products}
      initialCategory={params.categoria || "all"}
      initialQuery={params.q || ""}
      initialPromo={params.promo === "true"}
    />
  );
}
