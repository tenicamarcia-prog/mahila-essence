# Mahila Essence — Boutique Sensorial (Lingeries & Sex Shop)

> **"O PRAZER DE SE SENTIR VOCÊ"** • `@mahila.essence` • Envio para todo o Brasil em embalagem 100% discreta.

Aplicação e-commerce completa construída com **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Lucide React**, **Supabase** e integração **Asaas (Pix Dinâmico + Webhook em tempo real)**, pronta para deploy na **Vercel**.

---

## Principais Funcionalidades

- **Identidade Visual Boutique Sensorial:** Paleta creme `#FAF6F2`, bege areia `#F2E9E1`, marrom-café `#4A3525` e bronze/dourado `#8C6239` / `#B08968`, com **Modo Escuro opcional**, tipografia *Cormorant Garamond* + *Plus Jakarta Sans* e logo configurada em `/public/logo-mahila.png`.
- **Discrição & +18:** Modal de verificação de maioridade (+18) na primeira visita e barra superior fixa destacando envio discreto para todo o Brasil.
- **Vitrine, Catálogo e Produto:** Destaques circulares, filtros por categoria, preço, tamanho (`P`, `M`, `G`, `GG`, `Único`), cor e busca instantânea; página do produto com galeria, seletor obrigatório de variação com controle de estoque, guia de medidas/higienização e *"Complete a experiência"*.
- **Carrinho Lateral (Drawer):** Barra dinâmica de **Frete Grátis** (acima de R$ 249,00), cupons (`MAHILA10`, `ESSENCE25`, `BEMVINDA15`) e cálculo de frete por CEP via `/api/shipping`.
- **Checkout Transparente:** Etapas com preenchimento automático via **ViaCEP**, **Pix Dinâmico** (5% OFF automático, QR Code base64, Copia e Cola, timer e status em tempo real), **Cartão de Crédito (até 6x)** e **Finalizar pelo WhatsApp**.
- **Painel Administrativo (`/admin`):** Protegido por autenticação, com Dashboard de métricas, Gestão de Pedidos (status, código de rastreio e **impressão de etiqueta + declaração de conteúdo discreta**), CRUD completo de Produtos/Estoque com upload de fotos e gestão de Cupons.

---

## 1. Rodando Localmente no Linux

### Pré-requisitos
- Node.js 20+ e npm

### Passo a passo
```bash
# 1. Acesse o diretório do projeto
cd mahila-essence

# 2. Instale as dependências
npm install

# 3. Crie seu arquivo de ambiente (opcional — a loja já roda localmente com dados iniciais!)
cp .env.example .env.local

# 4. Inicie o servidor de desenvolvimento
npm run dev
```

Acesse:
- **Loja:** http://localhost:3000
- **Painel Administrativo:** http://localhost:3000/admin (senha local padrão: `mahila2026`, configurável via `ADMIN_PASSWORD`)

> **Modo Local / Sandbox:** Enquanto `NEXT_PUBLIC_SUPABASE_URL` e `ASAAS_API_KEY` não forem preenchidos, o projeto utiliza persistência local em `.local-data/store.json` e geração de QR Code Pix em modo Sandbox com botão de simulação de confirmação do webhook para testes completos.

---

## 2. Configurando o Banco de Dados no Supabase

1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. No painel do Supabase, acesse **SQL Editor → New Query**.
3. Copie todo o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e execute (**Run**).
   - Isso criará as tabelas `products`, `product_variants`, `orders`, `order_items`, `coupons`, índices, triggers, políticas RLS, o bucket `product-images` no Storage e o seed inicial do catálogo.
4. Em **Project Settings → API**, copie a `Project URL`, a `anon public` key e a `service_role` key para o seu `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   ```
5. (Opcional) Em **Authentication → Users**, crie o usuário administrador da loja para login via Supabase Auth em `/admin`.

---

## 3. Configurando Pagamentos Pix (Asaas) e Notificações

1. Crie uma conta no [Asaas](https://www.asaas.com) (ou [Sandbox Asaas](https://sandbox.asaas.com)).
2. Gere sua chave de API e preencha `ASAAS_API_KEY` e `ASAAS_ENV` (`sandbox` ou `production`).
3. No painel do Asaas, configure o **Webhook de Pagamentos** apontando para:
   ```
   https://seu-dominio.vercel.app/api/webhooks/asaas
   ```
   - Informe o mesmo token secreto em `ASAAS_WEBHOOK_TOKEN`.
   - Ative os eventos `PAYMENT_RECEIVED` e `PAYMENT_CONFIRMED`.
4. Para receber alertas instantâneos de pedidos pagos no Telegram, informe `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` (e/ou `RESEND_API_KEY` + `STORE_NOTIFICATION_EMAIL` para e-mail).

---

## 4. Deploy na Vercel

1. Suba o repositório para o GitHub ou faça deploy direto via CLI:
   ```bash
   npx vercel --prod
   ```
2. No painel da Vercel (**Settings → Environment Variables**), adicione todas as variáveis listadas em `.env.example`.
3. Faça um novo deploy para ativar as credenciais de produção.
