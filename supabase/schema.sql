-- ============================================================================
-- MAHILA ESSENCE — Schema PostgreSQL completo para Supabase
-- Lingeries & Sex Shop | "O PRAZER DE SE SENTIR VOCÊ"
-- ============================================================================

-- Extensões
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. TABELA: products
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  subtitle TEXT,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN (
      'lingeries',
      'victoria_secret',
      'sex_shop',
      'linha_noite',
      'acessorios',
      'vibradores'
    )
  ),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  compare_at_price NUMERIC(10, 2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  pix_discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 5.00,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  best_seller BOOLEAN NOT NULL DEFAULT FALSE,
  is_promo BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  weight_grams INTEGER NOT NULL DEFAULT 250,
  length_cm INTEGER NOT NULL DEFAULT 22,
  width_cm INTEGER NOT NULL DEFAULT 16,
  height_cm INTEGER NOT NULL DEFAULT 6,
  care_guide TEXT,
  size_guide TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products (slug);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products (active);

-- ============================================================================
-- 2. TABELA: product_variants
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL UNIQUE,
  size TEXT,          -- ex.: P, M, G, GG, Único
  color TEXT,         -- ex.: Cacau, Champagne, Ônix, Rose Gold
  color_hex TEXT,     -- ex.: #4A3525
  voltage TEXT,       -- ex.: USB Recarregável, Pilha AAA, N/A
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  price_override NUMERIC(10, 2),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_variants_product_id ON public.product_variants (product_id);
CREATE INDEX IF NOT EXISTS idx_variants_stock ON public.product_variants (stock);

-- ============================================================================
-- 3. TABELA: coupons
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
  min_order_value NUMERIC(10, 2) NOT NULL DEFAULT 0,
  max_uses INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coupons_code ON public.coupons (code);

-- ============================================================================
-- 4. TABELA: orders
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  protocol TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO' CHECK (
    status IN (
      'AGUARDANDO_PAGAMENTO',
      'PAGO',
      'ENVIADO',
      'ENTREGUE',
      'CANCELADO'
    )
  ),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('pix', 'credit_card', 'whatsapp')),
  installments INTEGER NOT NULL DEFAULT 1,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_cpf TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  shipping_cep TEXT NOT NULL,
  shipping_street TEXT NOT NULL,
  shipping_number TEXT NOT NULL,
  shipping_complement TEXT,
  shipping_neighborhood TEXT NOT NULL,
  shipping_city TEXT NOT NULL,
  shipping_state TEXT NOT NULL,
  shipping_method TEXT NOT NULL,
  shipping_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
  subtotal NUMERIC(10, 2) NOT NULL,
  coupon_code TEXT,
  coupon_discount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  pix_discount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total NUMERIC(10, 2) NOT NULL,
  asaas_payment_id TEXT,
  pix_qr_code_base64 TEXT,
  pix_copy_paste TEXT,
  pix_expires_at TIMESTAMPTZ,
  tracking_code TEXT,
  notes TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_protocol ON public.orders (protocol);
CREATE INDEX IF NOT EXISTS idx_orders_asaas_payment_id ON public.orders (asaas_payment_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders (created_at DESC);

-- ============================================================================
-- 5. TABELA: order_items
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  variant_label TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL,
  total_price NUMERIC(10, 2) NOT NULL,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);

-- ============================================================================
-- 5b. TABELA: store_settings (Configurações Gerais, Frete, Endereços e Aparência)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.store_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 5c. TABELA: financial_entries (Saídas, Orçamento Aplicado e Entradas Extras)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.financial_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL CHECK (type IN ('expense', 'investment', 'income')),
  category TEXT NOT NULL DEFAULT 'outros',
  description TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_financial_entries_date ON public.financial_entries (date DESC);

-- ============================================================================
-- 6. TRIGGER DE UPDATED_AT AUTOMÁTICO
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_coupons_updated_at ON public.coupons;
CREATE TRIGGER trg_coupons_updated_at
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 7. POLÍTICAS RLS (Row Level Security)
-- ============================================================================
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Configurações da loja visíveis ao público"
  ON public.store_settings FOR SELECT
  USING (TRUE);

CREATE POLICY "Admins autenticados gerenciam configurações"
  ON public.store_settings FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

ALTER TABLE public.financial_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins autenticados gerenciam financeiro"
  ON public.financial_entries FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Leitura pública de produtos ativos e variantes
CREATE POLICY "Produtos ativos visíveis ao público"
  ON public.products FOR SELECT
  USING (active = TRUE);

CREATE POLICY "Variantes ativas visíveis ao público"
  ON public.product_variants FOR SELECT
  USING (active = TRUE);

-- Cupons ativos podem ser validados
CREATE POLICY "Cupons ativos legíveis para validação"
  ON public.coupons FOR SELECT
  USING (active = TRUE);

-- Pedidos: inserção via API (service_role) e gestão apenas por administradores autenticados
CREATE POLICY "Admins autenticados gerenciam produtos"
  ON public.products FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Admins autenticados gerenciam variantes"
  ON public.product_variants FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Admins autenticados gerenciam cupons"
  ON public.coupons FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Admins autenticados gerenciam pedidos"
  ON public.orders FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Admins autenticados gerenciam itens de pedido"
  ON public.order_items FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================================================
-- 8. STORAGE BUCKET PARA IMAGENS DOS PRODUTOS
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Imagens de produtos públicas para leitura"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

CREATE POLICY "Upload de imagens por usuários autenticados"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'product-images' AND auth.role() = 'authenticated');

-- ============================================================================
-- 9. SEED INICIAL — CATÁLOGO MAHILA ESSENCE
-- ============================================================================
INSERT INTO public.products (
  id, slug, name, subtitle, description, category, price, compare_at_price,
  pix_discount_percent, images, featured, best_seller, is_promo,
  weight_grams, length_cm, width_cm, height_cm, care_guide, size_guide, tags
) VALUES
(
  '11111111-1111-4111-8111-111111111101',
  'conjunto-velvet-cacau-renda-francesa',
  'Conjunto Velvet Cacau em Renda Francesa',
  'Sutiã com aro anatômico + calcinha semi-fio com regulagem dourada',
  'Confeccionado em renda francesa antialérgica de toque acetinado com forro 100% algodão e metais banhados a ouro 18k. Desenhado para abraçar as curvas com sustentação impecável e sensualidade atemporal.',
  'lingeries',
  219.90,
  259.90,
  5.00,
  '["/images/lingerie.jpg", "/images/hero.jpg"]'::jsonb,
  TRUE, TRUE, TRUE,
  180, 22, 16, 5,
  'Lavar à mão com sabão neutro em água fria. Não torcer e secar à sombra para preservar a renda e os metais banhados.',
  'P (38-40) | M (42) | G (44) | GG (46). Alças e laterais com regulagem fina.',
  ARRAY['renda francesa', 'mais vendido', 'luxo']
),
(
  '11111111-1111-4111-8111-111111111102',
  'body-champagne-seda-tule-ilusao',
  'Body Champagne Seda & Tule Ilusão',
  'Decote profundo com transparência estratégica e fecho inferior confortável',
  'Peça-desejo da coleção assinatura Mahila Essence. Combina cetim toque de seda champagne com recortes em tule ilusão que valorizam a silhueta tanto na intimidade quanto em produções noturnas.',
  'lingeries',
  269.00,
  NULL,
  5.00,
  '["/images/lingerie.jpg"]'::jsonb,
  TRUE, FALSE, FALSE,
  210, 24, 18, 5,
  'Lavar separadamente à mão. Não passar ferro diretamente sobre o tule.',
  'P (38-40) | M (42) | G (44) | GG (46). Modelagem anatômica com elasticidade suave.',
  ARRAY['body', 'seda', 'champagne']
),
(
  '11111111-1111-4111-8111-111111111103',
  'vibrador-aura-pulse-silicone-medico',
  'Vibrador Aura Pulse — Ondas de Pressão',
  'Silicone grau médico hipoalergênico • 10 modos silenciosos • À prova d''água IPX7',
  'Tecnologia de ondas de pressão sem contato direto aliada a design ergonômico em silicone aveludado grau médico. Motor ultra silencioso (<40dB), recarregável por cabo USB magnético e acabamento bronze acetinado.',
  'vibradores',
  349.90,
  399.90,
  5.00,
  '["/images/wellness.jpg"]'::jsonb,
  TRUE, TRUE, TRUE,
  320, 20, 12, 8,
  'Higienize antes e após cada uso com sabonete neutro ou higienizador específico para acessórios íntimos. Utilize apenas lubrificantes à base de água.',
  'Dimensões: 14,5 cm x 4,2 cm. Peso líquido: 135g. Autonomia: até 90 min de uso contínuo.',
  ARRAY['silicone médico', 'ipx7', 'mais vendido']
),
(
  '11111111-1111-4111-8111-111111111104',
  'bullet-lumiere-rose-gold-compacto',
  'Bullet Lumière Rose Gold Recarregável',
  'Compacto, discreto para viagens • 12 padrões de vibração',
  'Elegância minimalista que cabe na nécessaire. O Bullet Lumière oferece vibrações precisas e silenciosas com trava de viagem inteligente e acabamento metálico rose gold resistente à água.',
  'vibradores',
  159.90,
  NULL,
  5.00,
  '["/images/wellness.jpg"]'::jsonb,
  FALSE, TRUE, FALSE,
  160, 15, 10, 5,
  'Lavar com água morna e sabonete antibacteriano suave. Secar com toalha livre de fiapos e guardar na bolsa de cetim inclusa.',
  'Dimensões: 9,8 cm x 2,1 cm. Recarga completa em 60 minutos via USB.',
  ARRAY['viagem', 'silencioso', 'rose gold']
),
(
  '11111111-1111-4111-8111-111111111105',
  'oleo-massagem-beijavel-baunilha-ambar',
  'Óleo Sensorial Beijável Baunilha & Âmbar',
  'Toque aveludado com efeito aquecimento suave • 120ml',
  'Formulação botânica premium com notas quentes de baunilha de Madagascar, âmbar dourado e toque de amêndoas doces. Desliza perfeitamente sobre a pele sem deixar resíduos oleosos e proporciona leve aquecimento ao sopro.',
  'perfumaria',
  119.90,
  139.90,
  5.00,
  '["/images/perfumaria.jpg"]'::jsonb,
  TRUE, TRUE, TRUE,
  260, 18, 8, 8,
  'Conservar em local fresco e ao abrigo da luz solar direta. Uso externo e beijável. Dermatologicamente testado.',
  'Frasco em vidro âmbar com conta-gotas dosador • 120ml.',
  ARRAY['massagem', 'beijável', 'âmbar']
),
(
  '11111111-1111-4111-8111-111111111106',
  'vela-massagem-aromaterapia-santal',
  'Vela de Massagem Aromática Santal & Figo',
  'Cera vegetal morna que se transforma em elixir hidratante • 180g',
  'Acenda a vela por 15 minutos e transforme o ambiente com notas sofisticadas de sândalo, figo negro e jasmim. A cera 100% vegetal derrete em baixa temperatura, pronta para ser derramada suavemente sobre a pele.',
  'perfumaria',
  134.90,
  NULL,
  5.00,
  '["/images/perfumaria.jpg"]'::jsonb,
  TRUE, FALSE, FALSE,
  380, 12, 12, 12,
  'Apague a chama antes de aplicar o óleo morno na pele. Teste a temperatura no dorso da mão antes do uso.',
  'Pote cerâmico reutilizável de 180g • Duração aproximada de 25 horas.',
  ARRAY['vela', 'aromaterapia', 'presente']
),
(
  '11111111-1111-4111-8111-111111111107',
  'algema-venda-cetim-bronze-luxe',
  'Kit Venda & Amarração em Cetim Bronze',
  'Toque ultra macio para jogos sensoriais elegantes',
  'Conjunto composto por venda acolchoada bloqueadora de luz e faixa de amarração de 2 metros em cetim pesado cor bronze-café. Costura reforçada e caimento suave que não marca a pele.',
  'acessorios',
  94.90,
  NULL,
  5.00,
  '["/images/hero.jpg"]'::jsonb,
  FALSE, FALSE, FALSE,
  140, 20, 14, 4,
  'Lavar à mão em água fria com sabão neutro. Secar à sombra.',
  'Tamanho único ajustável. Faixa com 200 cm x 7 cm.',
  ARRAY['cetim', 'sensorial', 'acessórios']
),
(
  '11111111-1111-4111-8111-111111111108',
  'caixa-ritual-mahila-noite-completa',
  'Box Ritual Mahila — Noite Completa',
  'Vela Santal + Óleo Baunilha & Âmbar + Venda de Cetim em caixa rígida',
  'Nossa curadoria exclusiva para presentear ou celebrar momentos inesquecíveis. Acompanha caixa rígida artesanal com laço de gorgurão, cartão em branco para dedicatória e envio externo 100% discreto.',
  'kits',
  319.00,
  349.70,
  5.00,
  '["/images/wellness.jpg", "/images/perfumaria.jpg"]'::jsonb,
  TRUE, TRUE, TRUE,
  780, 28, 22, 11,
  'Siga as instruções individuais de cada item do ritual. Acompanha guia impresso de experiência sensorial.',
  'Contém 3 itens full-size em caixa rígida colecionável.',
  ARRAY['kit', 'presente', 'exclusivo']
)
ON CONFLICT (slug) DO NOTHING;

-- Variantes iniciais
INSERT INTO public.product_variants (product_id, sku, size, color, color_hex, voltage, stock) VALUES
  ('11111111-1111-4111-8111-111111111101', 'ME-VEL-CAC-P', 'P', 'Cacau', '#4A3525', NULL, 8),
  ('11111111-1111-4111-8111-111111111101', 'ME-VEL-CAC-M', 'M', 'Cacau', '#4A3525', NULL, 12),
  ('11111111-1111-4111-8111-111111111101', 'ME-VEL-CAC-G', 'G', 'Cacau', '#4A3525', NULL, 6),
  ('11111111-1111-4111-8111-111111111101', 'ME-VEL-CAC-GG', 'GG', 'Cacau', '#4A3525', NULL, 3),
  ('11111111-1111-4111-8111-111111111101', 'ME-VEL-ONX-M', 'M', 'Ônix', '#1F1B18', NULL, 9),

  ('11111111-1111-4111-8111-111111111102', 'ME-BDY-CHP-P', 'P', 'Champagne', '#E5D3B3', NULL, 5),
  ('11111111-1111-4111-8111-111111111102', 'ME-BDY-CHP-M', 'M', 'Champagne', '#E5D3B3', NULL, 7),
  ('11111111-1111-4111-8111-111111111102', 'ME-BDY-CHP-G', 'G', 'Champagne', '#E5D3B3', NULL, 4),
  ('11111111-1111-4111-8111-111111111102', 'ME-BDY-CHP-GG', 'GG', 'Champagne', '#E5D3B3', NULL, 2),

  ('11111111-1111-4111-8111-111111111103', 'ME-VIB-AUR-ARE', 'Único', 'Areia Rose', '#C9A892', 'USB Recarregável', 10),
  ('11111111-1111-4111-8111-111111111103', 'ME-VIB-AUR-CAC', 'Único', 'Cacau Matte', '#5A4030', 'USB Recarregável', 4),

  ('11111111-1111-4111-8111-111111111104', 'ME-VIB-LUM-ROS', 'Único', 'Rose Gold', '#B78470', 'USB Recarregável', 14),

  ('11111111-1111-4111-8111-111111111105', 'ME-PRF-OLE-120', '120ml', 'Baunilha & Âmbar', '#8C6239', NULL, 18),

  ('11111111-1111-4111-8111-111111111106', 'ME-PRF-VEL-180', '180g', 'Santal & Figo', '#B08968', NULL, 9),

  ('11111111-1111-4111-8111-111111111107', 'ME-ACS-CET-BRZ', 'Único', 'Bronze', '#8C6239', NULL, 11),
  ('11111111-1111-4111-8111-111111111107', 'ME-ACS-CET-ONX', 'Único', 'Ônix', '#1F1B18', NULL, 3),

  ('11111111-1111-4111-8111-111111111108', 'ME-KIT-RIT-01', 'Único', 'Edição Ouro', '#B08968', NULL, 6)
ON CONFLICT (sku) DO NOTHING;

-- Cupons iniciais
INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_value, max_uses, active) VALUES
  ('MAHILA10', '10% de desconto na primeira compra', 'percent', 10.00, 120.00, 500, TRUE),
  ('ESSENCE25', 'R$ 25,00 off em pedidos acima de R$ 250,00', 'fixed', 25.00, 250.00, 200, TRUE),
  ('BEMVINDA15', '15% off especial VIP', 'percent', 15.00, 200.00, 100, TRUE)
ON CONFLICT (code) DO NOTHING;
