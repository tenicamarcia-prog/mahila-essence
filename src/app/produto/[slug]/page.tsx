import React from "react";
import { notFound } from "next/navigation";
import { getAllProducts, getProductBySlug } from "@/lib/db";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const all = await getAllProducts();
  const related = all
    .filter((p) => p.id !== product.id)
    .sort((a, b) => Number(a.category !== product.category) - Number(b.category !== product.category))
    .slice(0, 4);

  return <ProductDetailClient product={product} relatedProducts={related} />;
}
