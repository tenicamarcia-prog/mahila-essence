"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Tag,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Printer,
  AlertTriangle,
  DollarSign,
  Clock,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Settings,
  Wallet,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  Coupon,
  Order,
  ORDER_STATUS_LABELS,
  OrderStatus,
  Product,
} from "@/types";
import { formatBRL } from "@/lib/format";
import { DiscreetLabelModal } from "@/components/admin/DiscreetLabelModal";
import { ProductFormModal } from "@/components/admin/ProductFormModal";
import { StoreSettingsPanel } from "@/components/admin/StoreSettingsPanel";
import { FinancePanel } from "@/components/admin/FinancePanel";

type AdminTab =
  | "dashboard"
  | "finance"
  | "orders"
  | "products"
  | "coupons"
  | "settings";

const STATUS_OPTIONS: OrderStatus[] = [
  "AGUARDANDO_PAGAMENTO",
  "PAGO",
  "ENVIADO",
  "ENTREGUE",
  "CANCELADO",
];

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Filtros de pedidos
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [labelOrder, setLabelOrder] = useState<Order | null>(null);

  // Modal de produto
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductModal, setShowProductModal] = useState(false);

  // Novo cupom
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponType, setNewCouponType] = useState<"percent" | "fixed">("percent");
  const [newCouponValue, setNewCouponValue] = useState("10");
  const [newCouponMin, setNewCouponMin] = useState("100");
  const [newCouponDesc, setNewCouponDesc] = useState("");

  const loadAllData = async () => {
    setLoadingData(true);
    try {
      const [ordRes, prodRes, coupRes] = await Promise.all([
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/products?all=true", { cache: "no-store" }),
        fetch("/api/coupons", { cache: "no-store" }),
      ]);
      if (ordRes.ok) {
        const d = await ordRes.json();
        setOrders(d.orders || []);
        const drafts: Record<string, string> = {};
        for (const o of d.orders || []) {
          drafts[o.id] = o.tracking_code || "";
        }
        setTrackingDrafts(drafts);
      }
      if (prodRes.ok) {
        const d = await prodRes.json();
        setProducts(d.products || []);
      }
      if (coupRes.ok) {
        const d = await coupRes.json();
        setCoupons(d.coupons || []);
      }
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((d) => {
        setAuthenticated(Boolean(d.authenticated));
        setAuthChecked(true);
        if (d.authenticated) loadAllData();
      })
      .catch(() => setAuthChecked(true));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Falha no login.");
      } else {
        setAuthenticated(true);
        loadAllData();
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setLoginPassword("");
  };

  // Métricas Dashboard
  const metrics = useMemo(() => {
    const paidStatuses: OrderStatus[] = ["PAGO", "ENVIADO", "ENTREGUE"];
    const totalRevenue = orders
      .filter((o) => paidStatuses.includes(o.status))
      .reduce((acc, o) => acc + o.total, 0);

    const todayStr = new Date().toISOString().slice(0, 10);
    const paidToday = orders.filter(
      (o) =>
        paidStatuses.includes(o.status) &&
        (o.paid_at || o.created_at).slice(0, 10) === todayStr
    ).length;

    const pendingPix = orders.filter(
      (o) => o.status === "AGUARDANDO_PAGAMENTO" && o.payment_method === "pix"
    ).length;

    const lowStockVariants = products.flatMap((p) =>
      p.variants
        .filter((v) => v.stock <= 3)
        .map((v) => ({ productName: p.name, variant: v }))
    );

    return { totalRevenue, paidToday, pendingPix, lowStockVariants };
  }, [orders, products]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === "ALL") return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const handleUpdateOrder = async (
    orderId: string,
    payload: { status?: OrderStatus; tracking_code?: string }
  ) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await loadAllData();
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Deseja realmente excluir este produto?")) return;
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) await loadAllData();
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim()) return;
    const res = await fetch("/api/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newCouponCode.trim().toUpperCase(),
        discount_type: newCouponType,
        discount_value: Number(newCouponValue),
        min_order_value: Number(newCouponMin || 0),
        description: newCouponDesc,
      }),
    });
    if (res.ok) {
      setNewCouponCode("");
      setNewCouponDesc("");
      await loadAllData();
    }
  };

  const handleToggleCoupon = async (coupon: Coupon) => {
    await fetch(`/api/coupons/${coupon.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !coupon.active }),
    });
    await loadAllData();
  };

  const handleDeleteCoupon = async (id: string) => {
    if (!confirm("Remover este cupom?")) return;
    await fetch(`/api/coupons/${id}`, { method: "DELETE" });
    await loadAllData();
  };

  if (!authChecked) {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#8C6239]" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="surface-card rounded-3xl p-8 space-y-6 shadow-xl">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-[#8C6239]/15 text-[#8C6239] mx-auto flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="font-serif-display text-3xl font-semibold">
              Painel Administrativo
            </h1>
            <p className="text-xs text-muted-brand">
              Mahila Essence • Acesso restrito à gestão da loja
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {loginError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs">
                {loginError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium mb-1">E-mail</label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="mahilaessence2026@gmail.com"
                required
                className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Senha</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-4 py-3 rounded-xl surface-elevated text-sm outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loginLoading}
              className="btn-bronze w-full py-3.5 rounded-xl text-xs uppercase tracking-[0.18em] font-semibold cursor-pointer"
            >
              {loginLoading ? "Entrando..." : "Entrar no Painel"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.26em] text-[#8C6239] font-medium">
            Gestão Diária
          </p>
          <h1 className="font-serif-display text-4xl font-semibold">
            Painel Mahila Essence
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "finance", label: "Financeiro & Estoque", icon: Wallet },
              { id: "orders", label: "Pedidos", icon: ShoppingBag },
              { id: "products", label: "Produtos", icon: Package },
              { id: "coupons", label: "Cupons", icon: Tag },
              { id: "settings", label: "Personalizar Loja & Frete", icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  tab === item.id
                    ? "bg-[#8C6239] text-[#FAF6F2]"
                    : "surface-card hover:border-[#8C6239]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}

          <button
            onClick={handleLogout}
            className="p-2.5 rounded-xl border border-brand text-muted-brand hover:text-red-600 cursor-pointer"
            title="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loadingData && (
        <div className="flex items-center gap-2 text-xs text-muted-brand">
          <Loader2 className="w-4 h-4 animate-spin text-[#8C6239]" />
          Atualizando dados...
        </div>
      )}

      {/* TAB 1: DASHBOARD */}
      {tab === "dashboard" && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="surface-card rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-brand">
                <span>Faturamento Pago</span>
                <DollarSign className="w-4 h-4 text-[#8C6239]" />
              </div>
              <p className="font-serif-display text-3xl font-bold text-[#8C6239]">
                {formatBRL(metrics.totalRevenue)}
              </p>
            </div>

            <div className="surface-card rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-brand">
                <span>Pedidos Pagos Hoje</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="font-serif-display text-3xl font-bold">
                {metrics.paidToday}
              </p>
            </div>

            <div className="surface-card rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-brand">
                <span>Aguardando Pix</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <p className="font-serif-display text-3xl font-bold">
                {metrics.pendingPix}
              </p>
            </div>

            <div className="surface-card rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-brand">
                <span>Alertas de Estoque Baixo</span>
                <AlertTriangle className="w-4 h-4 text-red-600" />
              </div>
              <p className="font-serif-display text-3xl font-bold">
                {metrics.lowStockVariants.length}
              </p>
            </div>
          </div>

          {metrics.lowStockVariants.length > 0 && (
            <div className="surface-card rounded-2xl p-6 space-y-4">
              <h2 className="font-serif-display text-2xl font-semibold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                Alertas de Estoque Baixo (≤ 3 unidades)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {metrics.lowStockVariants.map((item) => (
                  <div
                    key={item.variant.id}
                    className="p-3.5 rounded-xl surface-elevated flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold">{item.productName}</p>
                      <p className="text-muted-brand">
                        {item.variant.size} • {item.variant.color} ({item.variant.sku})
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-red-500/15 text-red-700 dark:text-red-300 font-bold">
                      {item.variant.stock} un.
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 1b: FINANCEIRO & ESTOQUE */}
      {tab === "finance" && (
        <FinancePanel orders={orders} products={products} />
      )}

      {/* TAB 2: PEDIDOS */}
      {tab === "orders" && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setStatusFilter("ALL")}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                statusFilter === "ALL"
                  ? "bg-[#8C6239] text-white"
                  : "surface-card"
              }`}
            >
              Todos ({orders.length})
            </button>
            {STATUS_OPTIONS.map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                  statusFilter === st
                    ? "bg-[#8C6239] text-white"
                    : "surface-card"
                }`}
              >
                {ORDER_STATUS_LABELS[st]} (
                {orders.filter((o) => o.status === st).length})
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="surface-card rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand pb-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-[#8C6239]">
                        {order.protocol}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#4A3525]/10 dark:bg-white/10 font-medium">
                        {order.payment_method.toUpperCase()}
                      </span>
                      <span className="text-xs text-muted-brand">
                        {new Date(order.created_at).toLocaleString("pt-BR")}
                      </span>
                    </div>
                    <p className="text-sm font-semibold mt-1">
                      {order.customer_name} • {order.customer_phone}
                    </p>
                    <p className="text-xs text-muted-brand">
                      {order.shipping_street}, {order.shipping_number} —{" "}
                      {order.shipping_neighborhood}, {order.shipping_city}/
                      {order.shipping_state} • CEP {order.shipping_cep}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={order.status}
                      onChange={(e) =>
                        handleUpdateOrder(order.id, {
                          status: e.target.value as OrderStatus,
                        })
                      }
                      className="px-3 py-2 rounded-xl surface-elevated text-xs font-semibold outline-none cursor-pointer"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => setLabelOrder(order)}
                      className="px-3.5 py-2 rounded-xl border border-[#8C6239] text-[#8C6239] hover:bg-[#8C6239] hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Etiqueta Discreta
                    </button>
                  </div>
                </div>

                {/* Itens */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-7 space-y-1.5 text-xs">
                    {order.items.map((item, idx) => (
                      <p key={item.id || idx}>
                        <strong>{item.quantity}x</strong> {item.product_name}{" "}
                        <span className="text-muted-brand">
                          ({item.variant_label})
                        </span>{" "}
                        — {formatBRL(item.total_price)}
                      </p>
                    ))}
                  </div>

                  {/* Código de Rastreio */}
                  <div className="md:col-span-5 flex items-center gap-2">
                    <input
                      type="text"
                      value={trackingDrafts[order.id] ?? ""}
                      onChange={(e) =>
                        setTrackingDrafts((prev) => ({
                          ...prev,
                          [order.id]: e.target.value.toUpperCase(),
                        }))
                      }
                      placeholder="Código de rastreio (ex.: AA123456789BR)"
                      className="flex-1 px-3 py-2 rounded-xl surface-elevated text-xs font-mono outline-none"
                    />
                    <button
                      onClick={() =>
                        handleUpdateOrder(order.id, {
                          tracking_code: trackingDrafts[order.id] || "",
                          status:
                            trackingDrafts[order.id] && order.status === "PAGO"
                              ? "ENVIADO"
                              : order.status,
                        })
                      }
                      className="btn-bronze px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
                    >
                      Salvar
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-brand/60 text-xs">
                  <span className="text-muted-brand">
                    Frete: {order.shipping_method} (
                    {order.shipping_cost === 0
                      ? "Grátis"
                      : formatBRL(order.shipping_cost)}
                    )
                  </span>
                  <span className="text-base font-bold text-[#8C6239]">
                    Total: {formatBRL(order.total)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PRODUTOS & ESTOQUE */}
      {tab === "products" && (
        <div className="space-y-5">
          <div className="flex justify-between items-center">
            <h2 className="font-serif-display text-2xl font-semibold">
              Catálogo ({products.length} produtos)
            </h2>
            <button
              onClick={() => {
                setEditingProduct(null);
                setShowProductModal(true);
              }}
              className="btn-bronze px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Novo Produto
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {products.map((prod) => {
              const totalStock = prod.variants.reduce((a, v) => a + v.stock, 0);
              return (
                <div
                  key={prod.id}
                  className="surface-card rounded-2xl p-4 flex gap-4 items-center"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={prod.images[0] || "/images/lingerie-editorial.jpg"}
                    alt={prod.name}
                    className="w-20 h-24 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-[#8C6239] font-medium">
                      {CATEGORY_LABELS[prod.category]}
                    </p>
                    <h3 className="font-semibold text-sm truncate">
                      {prod.name}
                    </h3>
                    <p className="text-xs text-muted-brand mt-0.5">
                      {formatBRL(prod.price)} • {prod.variants.length} variações •{" "}
                      <strong>{totalStock} un. em estoque</strong>
                    </p>
                    <div className="flex items-center gap-2 mt-3">
                      <button
                        onClick={() => {
                          setEditingProduct(prod);
                          setShowProductModal(true);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-brand text-xs inline-flex items-center gap-1 hover:border-[#8C6239] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(prod.id)}
                        className="px-3 py-1.5 rounded-lg border border-red-500/30 text-red-600 text-xs inline-flex items-center gap-1 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Excluir
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: CUPONS */}
      {tab === "coupons" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCoupon}
            className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-4 h-fit"
          >
            <h2 className="font-serif-display text-2xl font-semibold">
              Criar Novo Cupom
            </h2>
            <div>
              <label className="block text-xs font-medium mb-1">Código *</label>
              <input
                type="text"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                placeholder="Ex.: MAHILA15"
                required
                className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm uppercase outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Tipo</label>
                <select
                  value={newCouponType}
                  onChange={(e) =>
                    setNewCouponType(e.target.value as "percent" | "fixed")
                  }
                  className="w-full px-3 py-2.5 rounded-xl surface-elevated text-sm outline-none"
                >
                  <option value="percent">Percentual (%)</option>
                  <option value="fixed">Valor Fixo (R$)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Valor *</label>
                <input
                  type="number"
                  step="0.01"
                  value={newCouponValue}
                  onChange={(e) => setNewCouponValue(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl surface-elevated text-sm outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Pedido mínimo (R$)
              </label>
              <input
                type="number"
                step="0.01"
                value={newCouponMin}
                onChange={(e) => setNewCouponMin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Descrição</label>
              <input
                type="text"
                value={newCouponDesc}
                onChange={(e) => setNewCouponDesc(e.target.value)}
                placeholder="Campanha especial"
                className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
              />
            </div>
            <button
              type="submit"
              className="btn-bronze w-full py-3 rounded-xl text-xs uppercase tracking-wider font-semibold cursor-pointer"
            >
              Cadastrar Cupom
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="surface-card rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-[#8C6239]">
                      {c.code}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        c.active
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                          : "bg-neutral-500/20 text-muted-brand"
                      }`}
                    >
                      {c.active ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-brand mt-0.5">
                    {c.discount_type === "percent"
                      ? `${c.discount_value}% OFF`
                      : `${formatBRL(c.discount_value)} OFF`}{" "}
                    • Mín. {formatBRL(c.min_order_value)} • Usado {c.used_count}x
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleCoupon(c)}
                    className="px-3 py-1.5 rounded-lg border border-brand text-xs hover:border-[#8C6239] cursor-pointer"
                  >
                    {c.active ? "Desativar" : "Ativar"}
                  </button>
                  <button
                    onClick={() => handleDeleteCoupon(c.id)}
                    className="p-2 rounded-lg text-red-600 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: PERSONALIZAR LOJA & FRETE */}
      {tab === "settings" && <StoreSettingsPanel />}

      {/* Modais */}
      {labelOrder && (
        <DiscreetLabelModal
          order={labelOrder}
          onClose={() => setLabelOrder(null)}
        />
      )}

      {showProductModal && (
        <ProductFormModal
          product={editingProduct}
          onClose={() => setShowProductModal(false)}
          onSaved={loadAllData}
        />
      )}
    </div>
  );
}
