export type ProductCategory =
  | "lingeries"
  | "victoria_secret"
  | "sex_shop"
  | "linha_noite"
  | "acessorios"
  | "vibradores";

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  size: string | null;
  color: string | null;
  color_hex: string | null;
  voltage: string | null;
  stock: number;
  price_override?: number | null;
  active: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle?: string | null;
  description: string;
  category: ProductCategory;
  price: number;
  compare_at_price?: number | null;
  pix_discount_percent: number;
  images: string[];
  featured: boolean;
  best_seller: boolean;
  is_promo: boolean;
  active: boolean;
  weight_grams: number;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  care_guide?: string | null;
  size_guide?: string | null;
  tags: string[];
  variants: ProductVariant[];
  created_at?: string;
}

export interface Coupon {
  id: string;
  code: string;
  description?: string | null;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_value: number;
  max_uses?: number | null;
  used_count: number;
  active: boolean;
  expires_at?: string | null;
}

export type OrderStatus =
  | "AGUARDANDO_PAGAMENTO"
  | "PAGO"
  | "ENVIADO"
  | "ENTREGUE"
  | "CANCELADO";

export type PaymentMethod = "pix" | "credit_card" | "whatsapp";

export interface OrderItem {
  id?: string;
  order_id?: string;
  product_id: string;
  variant_id: string;
  product_name: string;
  variant_label: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  image_url?: string | null;
}

export interface Order {
  id: string;
  protocol: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  installments: number;
  customer_name: string;
  customer_email: string;
  customer_cpf: string;
  customer_phone: string;
  shipping_cep: string;
  shipping_street: string;
  shipping_number: string;
  shipping_complement?: string | null;
  shipping_neighborhood: string;
  shipping_city: string;
  shipping_state: string;
  shipping_method: string;
  shipping_cost: number;
  subtotal: number;
  coupon_code?: string | null;
  coupon_discount: number;
  pix_discount: number;
  total: number;
  asaas_payment_id?: string | null;
  pix_qr_code_base64?: string | null;
  pix_copy_paste?: string | null;
  pix_expires_at?: string | null;
  tracking_code?: string | null;
  notes?: string | null;
  paid_at?: string | null;
  created_at: string;
  updated_at?: string;
  items: OrderItem[];
}

export interface CartItem {
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

export interface ShippingOption {
  id: string;
  name: string;
  carrier: string;
  price: number;
  estimated_days: string;
  description: string;
}

export interface StoreSettings {
  store_name: string;
  slogan: string;
  logo_url: string;
  instagram_handle: string;
  whatsapp_number: string;
  contact_email: string;
  top_bar_text: string;
  hero_badge: string;
  hero_title: string;
  hero_highlight: string;
  hero_subtitle: string;
  hero_image_url: string;
  hero_coupon_label: string;
  hero_coupon_code: string;
  hero_coupon_badge: string;
  discretion_title: string;
  discretion_description: string;
  // Endereço do remetente / origem / retirada
  sender_discreet_name: string;
  origin_cep: string;
  origin_address: string;
  origin_city: string;
  origin_state: string;
  // Configurações de Frete editáveis
  free_shipping_threshold: number;
  pac_price_se: number;
  pac_price_sul_co: number;
  pac_price_n_ne: number;
  pac_days_se: string;
  pac_days_sul_co: string;
  pac_days_n_ne: string;
  sedex_price_se: number;
  sedex_price_sul_co: number;
  sedex_price_n_ne: number;
  sedex_days_se: string;
  sedex_days_sul_co: string;
  sedex_days_n_ne: string;
  extra_price_per_kg: number;
  local_delivery_enabled: boolean;
  local_delivery_name: string;
  local_delivery_price: number;
  local_delivery_days: string;
  local_delivery_description: string;
  // Pagamento
  pix_discount_percent: number;
  max_installments: number;
  enable_pix: boolean;
  enable_card: boolean;
  enable_whatsapp: boolean;
  direct_pix_key?: string;
  direct_pix_holder?: string;
  direct_pix_city?: string;
  // Cores
  color_bg: string;
  color_card: string;
  color_text: string;
  color_accent: string;
  // Orçamento Financeiro
  planned_budget?: number;
}

export type FinancialEntryType = "expense" | "investment" | "income";

export type FinancialCategory =
  | "estoque"
  | "marketing"
  | "embalagens"
  | "frete"
  | "operacional"
  | "outros";

export interface FinancialEntry {
  id: string;
  type: FinancialEntryType;
  category: FinancialCategory;
  description: string;
  amount: number;
  date: string;
  notes?: string | null;
  created_at?: string;
}

export const FINANCIAL_CATEGORY_LABELS: Record<FinancialCategory, string> = {
  estoque: "Compra de Estoque / Fornecedores",
  marketing: "Marketing & Tráfego Pago",
  embalagens: "Embalagens Discretas & Mimos",
  frete: "Fretes & Correios",
  operacional: "Custos Operacionais / Sistema",
  outros: "Outros",
};

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  lingeries: "Lingeries",
  victoria_secret: "Victoria's Secret",
  sex_shop: "Sex Shop",
  linha_noite: "Linha Noite",
  acessorios: "Acessórios",
  vibradores: "Vibradores",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  AGUARDANDO_PAGAMENTO: "Aguardando Pagamento",
  PAGO: "Pago - Separar",
  ENVIADO: "Enviado",
  ENTREGUE: "Entregue",
  CANCELADO: "Cancelado",
};

export const FREE_SHIPPING_THRESHOLD = 249.0;
export const DEFAULT_PIX_DISCOUNT_PERCENT = 5;
export const MAX_INSTALLMENTS = 6;
