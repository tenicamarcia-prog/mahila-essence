import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  Coupon,
  FinancialEntry,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
  StoreSettings,
} from "@/types";
import { SEED_COUPONS, SEED_ORDERS, SEED_PRODUCTS } from "./seed-data";
import { DEFAULT_STORE_SETTINGS } from "./default-settings";
import { getSupabaseAdminClient, isSupabaseConfigured } from "./supabase";

interface LocalStore {
  products: Product[];
  coupons: Coupon[];
  orders: Order[];
  settings?: StoreSettings;
  financial_entries?: FinancialEntry[];
}

const SEED_FINANCIAL_ENTRIES: FinancialEntry[] = [
  {
    id: "fin-seed-1",
    type: "investment",
    category: "estoque",
    description: "Lote inicial — Rendas Francesas & Lingeries",
    amount: 1450.0,
    date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString().slice(0, 10),
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString(),
  },
  {
    id: "fin-seed-2",
    type: "investment",
    category: "embalagens",
    description: "Caixas pardas discretas + papel seda + lacres",
    amount: 320.0,
    date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString().slice(0, 10),
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString(),
  },
  {
    id: "fin-seed-3",
    type: "expense",
    category: "marketing",
    description: "Impulsionamento Instagram @mahila.essence",
    amount: 250.0,
    date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString().slice(0, 10),
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
];

const LOCAL_DATA_DIR = path.join(process.cwd(), ".local-data");
const LOCAL_STORE_PATH = path.join(LOCAL_DATA_DIR, "store.json");

function ensureLocalStore(): LocalStore {
  try {
    if (!fs.existsSync(LOCAL_DATA_DIR)) {
      fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(LOCAL_STORE_PATH)) {
      const initial: LocalStore = {
        products: SEED_PRODUCTS,
        coupons: SEED_COUPONS,
        orders: SEED_ORDERS,
        settings: DEFAULT_STORE_SETTINGS,
        financial_entries: SEED_FINANCIAL_ENTRIES,
      };
      fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(initial, null, 2), "utf-8");
      return initial;
    }
    const raw = fs.readFileSync(LOCAL_STORE_PATH, "utf-8");
    return JSON.parse(raw) as LocalStore;
  } catch {
    return {
      products: SEED_PRODUCTS,
      coupons: SEED_COUPONS,
      orders: SEED_ORDERS,
    };
  }
}

function saveLocalStore(store: LocalStore): void {
  try {
    if (!fs.existsSync(LOCAL_DATA_DIR)) {
      fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to save local store:", err);
  }
}

const LEGACY_IMAGE_MAP: Record<string, string> = {
  "/images/lingerie.jpg": "/images/lingerie-editorial.jpg",
  "/images/wellness.jpg": "/images/wellness-editorial.jpg",
  "/images/perfumaria.jpg": "/images/perfumaria-editorial.jpg",
  "/images/hero.jpg": "/images/hero-editorial.jpg",
};

const GENERIC_PLACEHOLDER_IMAGES = new Set([
  ...Object.keys(LEGACY_IMAGE_MAP),
  ...Object.values(LEGACY_IMAGE_MAP),
]);

const SEED_ILLUSTRATIVE_IMAGES: Record<string, string[]> = {
  "oleo-massagem-beijavel-baunilha-ambar": ["/images/prod-oleo-baunilha.jpg"],
  "vela-massagem-aromaterapia-santal": ["/images/prod-vela-santal.jpg"],
  "vibrador-aura-pulse-silicone-medico": ["/images/prod-aura-pulse.jpg"],
  "bullet-lumiere-rose-gold-compacto": ["/images/prod-bullet-lumiere.jpg"],
  "algema-venda-cetim-bronze-luxe": ["/images/prod-kit-cetim.jpg"],
  "caixa-ritual-mahila-noite-completa": [
    "/images/prod-box-ritual.jpg",
    "/images/prod-vela-santal.jpg",
    "/images/prod-oleo-baunilha.jpg",
  ],
};

function normalizeProductImages(images: unknown, slug?: string): string[] {
  const cleaned = Array.isArray(images)
    ? images
        .filter((img): img is string => typeof img === "string" && img.trim().length > 0)
        .map((img) => LEGACY_IMAGE_MAP[img.trim()] || img.trim())
    : [];

  const hasOnlyGenericPlaceholders =
    cleaned.length === 0 || cleaned.every((img) => GENERIC_PLACEHOLDER_IMAGES.has(img));

  if (hasOnlyGenericPlaceholders && slug && SEED_ILLUSTRATIVE_IMAGES[slug]) {
    return SEED_ILLUSTRATIVE_IMAGES[slug];
  }

  return cleaned;
}

// ============================================================================
// PRODUCTS
// ============================================================================
export async function getAllProducts(includeInactive = false): Promise<Product[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      let query = supabase
        .from("products")
        .select("*, variants:product_variants(*)")
        .order("updated_at", { ascending: false })
        .order("created_at", { ascending: false });
      if (!includeInactive) {
        query = query.eq("active", true);
      }
      const { data, error } = await query;
      if (!error && data) {
        return data.map((p) => ({
          ...p,
          price: Number(p.price),
          compare_at_price: p.compare_at_price ? Number(p.compare_at_price) : null,
          pix_discount_percent: Number(p.pix_discount_percent ?? 5),
          images: normalizeProductImages(p.images, p.slug),
          variants: (p.variants || []).map((v: ProductVariant) => ({
            ...v,
            stock: Number(v.stock),
          })),
        })) as Product[];
      }
    }
  }
  const store = ensureLocalStore();
  const list = includeInactive
    ? store.products
    : store.products.filter((p) => p.active);
  return list.map((p) => ({
    ...p,
    images: normalizeProductImages(p.images, p.slug),
  }));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const all = await getAllProducts(true);
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getProductById(id: string): Promise<Product | null> {
  const all = await getAllProducts(true);
  return all.find((p) => p.id === id) ?? null;
}

export async function createProduct(
  input: Omit<Product, "id" | "created_at">
): Promise<Product> {
  const id = crypto.randomUUID();
  const variants: ProductVariant[] = (input.variants || []).map((v, idx) => ({
    ...v,
    id: v.id || crypto.randomUUID(),
    product_id: id,
    sku: v.sku || `ME-${id.slice(0, 6).toUpperCase()}-${idx + 1}`,
    active: v.active ?? true,
  }));

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { variants: _v, ...productRow } = { ...input, id };
      const { error: prodErr } = await supabase.from("products").insert(productRow);
      if (prodErr) throw new Error(prodErr.message);
      if (variants.length > 0) {
        const { error: varErr } = await supabase
          .from("product_variants")
          .insert(variants);
        if (varErr) throw new Error(varErr.message);
      }
      return { ...input, id, variants, created_at: new Date().toISOString() };
    }
  }

  const store = ensureLocalStore();
  const created: Product = {
    ...input,
    id,
    variants,
    created_at: new Date().toISOString(),
  };
  store.products.unshift(created);
  saveLocalStore(store);
  return created;
}

export async function updateProduct(
  id: string,
  updates: Partial<Product>
): Promise<Product | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { variants, ...productFields } = updates;
      if (Object.keys(productFields).length > 0) {
        const { error } = await supabase
          .from("products")
          .update({
            ...productFields,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id);
        if (error) throw new Error(error.message);
      }
      if (variants) {
        await supabase.from("product_variants").delete().eq("product_id", id);
        if (variants.length > 0) {
          const rows = variants.map((v, idx) => ({
            ...v,
            id: v.id || crypto.randomUUID(),
            product_id: id,
            sku: v.sku || `ME-${id.slice(0, 6).toUpperCase()}-${idx + 1}`,
          }));
          const { error: varErr } = await supabase
            .from("product_variants")
            .insert(rows);
          if (varErr) throw new Error(varErr.message);
        }
      }
      return getProductById(id);
    }
  }

  const store = ensureLocalStore();
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  const updated: Product = {
    ...store.products[idx],
    ...updates,
    id,
    variants: updates.variants
      ? updates.variants.map((v, i) => ({
          ...v,
          id: v.id || crypto.randomUUID(),
          product_id: id,
          sku: v.sku || `ME-${id.slice(0, 6).toUpperCase()}-${i + 1}`,
          active: v.active ?? true,
        }))
      : store.products[idx].variants,
  };
  store.products[idx] = updated;
  saveLocalStore(store);
  return updated;
}

export async function deleteProduct(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { error } = await supabase.from("products").delete().eq("id", id);
      return !error;
    }
  }
  const store = ensureLocalStore();
  const before = store.products.length;
  store.products = store.products.filter((p) => p.id !== id);
  saveLocalStore(store);
  return store.products.length < before;
}

export async function decrementVariantStock(
  variantId: string,
  quantity: number
): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { data } = await supabase
        .from("product_variants")
        .select("stock")
        .eq("id", variantId)
        .single();
      if (data) {
        const nextStock = Math.max(0, Number(data.stock) - quantity);
        await supabase
          .from("product_variants")
          .update({ stock: nextStock })
          .eq("id", variantId);
      }
      return;
    }
  }
  const store = ensureLocalStore();
  for (const prod of store.products) {
    const variant = prod.variants.find((v) => v.id === variantId);
    if (variant) {
      variant.stock = Math.max(0, variant.stock - quantity);
      break;
    }
  }
  saveLocalStore(store);
}

// ============================================================================
// COUPONS
// ============================================================================
export async function getAllCoupons(): Promise<Coupon[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        return data.map((c) => ({
          ...c,
          discount_value: Number(c.discount_value),
          min_order_value: Number(c.min_order_value ?? 0),
        })) as Coupon[];
      }
    }
  }
  return ensureLocalStore().coupons;
}

export async function findCouponByCode(code: string): Promise<Coupon | null> {
  const normalized = code.trim().toUpperCase();
  const coupons = await getAllCoupons();
  return coupons.find((c) => c.code.toUpperCase() === normalized) ?? null;
}

export async function createCoupon(
  input: Omit<Coupon, "id" | "used_count">
): Promise<Coupon> {
  const coupon: Coupon = {
    ...input,
    id: crypto.randomUUID(),
    code: input.code.trim().toUpperCase(),
    used_count: 0,
  };
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { error } = await supabase.from("coupons").insert(coupon);
      if (error) throw new Error(error.message);
      return coupon;
    }
  }
  const store = ensureLocalStore();
  store.coupons.unshift(coupon);
  saveLocalStore(store);
  return coupon;
}

export async function updateCoupon(
  id: string,
  updates: Partial<Coupon>
): Promise<Coupon | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("coupons")
        .update(updates)
        .eq("id", id)
        .select("*")
        .single();
      if (!error && data) return data as Coupon;
      return null;
    }
  }
  const store = ensureLocalStore();
  const idx = store.coupons.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  store.coupons[idx] = { ...store.coupons[idx], ...updates };
  saveLocalStore(store);
  return store.coupons[idx];
}

export async function deleteCoupon(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { error } = await supabase.from("coupons").delete().eq("id", id);
      return !error;
    }
  }
  const store = ensureLocalStore();
  const before = store.coupons.length;
  store.coupons = store.coupons.filter((c) => c.id !== id);
  saveLocalStore(store);
  return store.coupons.length < before;
}

// ============================================================================
// ORDERS
// ============================================================================
export async function getAllOrders(): Promise<Order[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("orders")
        .select("*, items:order_items(*)")
        .order("created_at", { ascending: false });
      if (!error && data) {
        return data.map((o) => ({
          ...o,
          shipping_cost: Number(o.shipping_cost),
          subtotal: Number(o.subtotal),
          coupon_discount: Number(o.coupon_discount),
          pix_discount: Number(o.pix_discount),
          total: Number(o.total),
          items: (o.items || []).map((i: Record<string, unknown>) => ({
            ...i,
            unit_price: Number(i.unit_price),
            total_price: Number(i.total_price),
          })),
        })) as Order[];
      }
    }
  }
  return ensureLocalStore().orders;
}

export async function getOrderById(idOrProtocol: string): Promise<Order | null> {
  const all = await getAllOrders();
  return (
    all.find((o) => o.id === idOrProtocol || o.protocol === idOrProtocol) ?? null
  );
}

export async function getOrderByAsaasPaymentId(
  asaasPaymentId: string
): Promise<Order | null> {
  const all = await getAllOrders();
  return all.find((o) => o.asaas_payment_id === asaasPaymentId) ?? null;
}

export async function createOrder(
  orderInput: Omit<Order, "id" | "created_at">
): Promise<Order> {
  const id = crypto.randomUUID();
  const created_at = new Date().toISOString();
  const items = orderInput.items.map((item) => ({
    ...item,
    id: item.id || crypto.randomUUID(),
    order_id: id,
  }));

  const fullOrder: Order = {
    ...orderInput,
    id,
    created_at,
    updated_at: created_at,
    items,
  };

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { items: orderItems, ...orderRow } = fullOrder;
      const { error: ordErr } = await supabase.from("orders").insert(orderRow);
      if (ordErr) throw new Error(ordErr.message);
      if (orderItems.length > 0) {
        const { error: itemErr } = await supabase
          .from("order_items")
          .insert(orderItems);
        if (itemErr) throw new Error(itemErr.message);
      }
      for (const item of items) {
        if (item.variant_id) {
          await decrementVariantStock(item.variant_id, item.quantity);
        }
      }
      return fullOrder;
    }
  }

  const store = ensureLocalStore();
  store.orders.unshift(fullOrder);
  if (fullOrder.coupon_code) {
    const c = store.coupons.find(
      (cp) => cp.code.toUpperCase() === fullOrder.coupon_code?.toUpperCase()
    );
    if (c) c.used_count += 1;
  }
  saveLocalStore(store);

  for (const item of items) {
    if (item.variant_id) {
      await decrementVariantStock(item.variant_id, item.quantity);
    }
  }

  return fullOrder;
}

export async function updateOrder(
  id: string,
  updates: Partial<{
    status: OrderStatus;
    tracking_code: string | null;
    notes: string | null;
    paid_at: string | null;
  }>
): Promise<Order | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { error } = await supabase
        .from("orders")
        .update(updates)
        .eq("id", id);
      if (error) throw new Error(error.message);
      return getOrderById(id);
    }
  }

  const store = ensureLocalStore();
  const idx = store.orders.findIndex((o) => o.id === id);
  if (idx === -1) return null;
  store.orders[idx] = {
    ...store.orders[idx],
    ...updates,
    updated_at: new Date().toISOString(),
  };
  saveLocalStore(store);
  return store.orders[idx];
}

// ============================================================================
// STORE SETTINGS
// ============================================================================
export async function getStoreSettings(): Promise<StoreSettings> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("store_settings")
        .select("settings")
        .eq("id", "default")
        .single();
      if (!error && data?.settings) {
        return {
          ...DEFAULT_STORE_SETTINGS,
          ...(data.settings as Partial<StoreSettings>),
        };
      }
    }
  }
  const store = ensureLocalStore();
  return {
    ...DEFAULT_STORE_SETTINGS,
    ...(store.settings || {}),
  };
}

export async function updateStoreSettings(
  partial: Partial<StoreSettings>
): Promise<StoreSettings> {
  const current = await getStoreSettings();
  const merged: StoreSettings = { ...current, ...partial };

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { error } = await supabase
        .from("store_settings")
        .upsert({ id: "default", settings: merged, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
      return merged;
    }
  }

  const store = ensureLocalStore();
  store.settings = merged;
  saveLocalStore(store);
  return merged;
}

// ============================================================================
// FINANCIAL ENTRIES (Saídas, Orçamento Aplicado, Entradas Extras)
// ============================================================================
export async function getAllFinancialEntries(): Promise<FinancialEntry[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("financial_entries")
        .select("*")
        .order("date", { ascending: false })
        .order("created_at", { ascending: false });
      if (!error && data) {
        return data.map((e) => ({
          ...e,
          amount: Number(e.amount),
        })) as FinancialEntry[];
      }
    }
  }
  const store = ensureLocalStore();
  if (!store.financial_entries) {
    store.financial_entries = SEED_FINANCIAL_ENTRIES;
    saveLocalStore(store);
  }
  return store.financial_entries;
}

export async function createFinancialEntry(
  input: Omit<FinancialEntry, "id" | "created_at">
): Promise<FinancialEntry> {
  const entry: FinancialEntry = {
    ...input,
    id: crypto.randomUUID(),
    amount: Number(input.amount),
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { error } = await supabase.from("financial_entries").insert(entry);
      if (error) throw new Error(error.message);
      return entry;
    }
  }

  const store = ensureLocalStore();
  store.financial_entries = [entry, ...(store.financial_entries || SEED_FINANCIAL_ENTRIES)];
  saveLocalStore(store);
  return entry;
}

export async function deleteFinancialEntry(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { error } = await supabase
        .from("financial_entries")
        .delete()
        .eq("id", id);
      return !error;
    }
  }
  const store = ensureLocalStore();
  const list = store.financial_entries || [];
  const before = list.length;
  store.financial_entries = list.filter((e) => e.id !== id);
  saveLocalStore(store);
  return store.financial_entries.length < before;
}
