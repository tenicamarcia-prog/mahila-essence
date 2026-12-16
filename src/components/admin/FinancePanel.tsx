"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PieChart,
  Boxes,
  Plus,
  Trash2,
  Save,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import {
  FINANCIAL_CATEGORY_LABELS,
  FinancialCategory,
  FinancialEntry,
  FinancialEntryType,
  Order,
  OrderStatus,
  Product,
} from "@/types";
import { formatBRL } from "@/lib/format";
import { useStore } from "@/context/StoreContext";

interface FinancePanelProps {
  orders: Order[];
  products: Product[];
}

export function FinancePanel({ orders, products }: FinancePanelProps) {
  const { settings, refreshSettings } = useStore();
  const [entries, setEntries] = useState<FinancialEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Orçamento planejado editável
  const [plannedBudget, setPlannedBudget] = useState<string>(
    String(settings.planned_budget ?? 5000)
  );
  const [savingBudget, setSavingBudget] = useState(false);
  const [budgetSaved, setBudgetSaved] = useState(false);

  // Novo lançamento
  const [type, setType] = useState<FinancialEntryType>("expense");
  const [category, setCategory] = useState<FinancialCategory>("estoque");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const [filterType, setFilterType] = useState<"all" | FinancialEntryType>("all");

  const loadEntries = async () => {
    try {
      const res = await fetch("/api/finance", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setEntries(d.entries || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEntries();
  }, []);

  useEffect(() => {
    if (settings.planned_budget !== undefined) {
      setPlannedBudget(String(settings.planned_budget));
    }
  }, [settings.planned_budget]);

  const handleSaveBudget = async () => {
    setSavingBudget(true);
    setBudgetSaved(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planned_budget: Number(plannedBudget || 0) }),
      });
      if (res.ok) {
        await refreshSettings();
        setBudgetSaved(true);
        setTimeout(() => setBudgetSaved(false), 2500);
      }
    } finally {
      setSavingBudget(false);
    }
  };

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !amount) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          category,
          description: description.trim(),
          amount: Number(amount),
          date,
        }),
      });
      if (res.ok) {
        setDescription("");
        setAmount("");
        await loadEntries();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!confirm("Remover este lançamento financeiro?")) return;
    const res = await fetch(`/api/finance/${id}`, { method: "DELETE" });
    if (res.ok) await loadEntries();
  };

  // Cálculos consolidados
  const summary = useMemo(() => {
    const paidStatuses: OrderStatus[] = ["PAGO", "ENVIADO", "ENTREGUE"];
    const salesRevenue = orders
      .filter((o) => paidStatuses.includes(o.status))
      .reduce((acc, o) => acc + o.total, 0);

    const extraIncome = entries
      .filter((e) => e.type === "income")
      .reduce((acc, e) => acc + e.amount, 0);

    const totalRevenue = salesRevenue + extraIncome;

    const totalExpenses = entries
      .filter((e) => e.type === "expense")
      .reduce((acc, e) => acc + e.amount, 0);

    const totalInvestments = entries
      .filter((e) => e.type === "investment")
      .reduce((acc, e) => acc + e.amount, 0);

    const totalOutflows = totalExpenses + totalInvestments;
    const netBalance = totalRevenue - totalOutflows;

    const budgetLimit = Number(plannedBudget || 0);
    const budgetPercent =
      budgetLimit > 0 ? Math.min(100, (totalOutflows / budgetLimit) * 100) : 0;
    const budgetRemaining = budgetLimit - totalOutflows;

    // Estoque
    let totalUnits = 0;
    let totalStockValue = 0;
    const productStockRows = products.map((p) => {
      const units = p.variants.reduce((acc, v) => acc + v.stock, 0);
      const value = p.variants.reduce(
        (acc, v) => acc + v.stock * (v.price_override ?? p.price),
        0
      );
      totalUnits += units;
      totalStockValue += value;
      return {
        id: p.id,
        name: p.name,
        units,
        unitPrice: p.price,
        totalValue: value,
        variantsCount: p.variants.length,
      };
    });

    // Agrupamento de saídas/orçamento por categoria
    const byCategory = Object.keys(FINANCIAL_CATEGORY_LABELS).map((catKey) => {
      const cat = catKey as FinancialCategory;
      const sum = entries
        .filter((e) => e.type !== "income" && e.category === cat)
        .reduce((acc, e) => acc + e.amount, 0);
      return {
        key: cat,
        label: FINANCIAL_CATEGORY_LABELS[cat],
        amount: sum,
        percent: totalOutflows > 0 ? (sum / totalOutflows) * 100 : 0,
      };
    });

    return {
      salesRevenue,
      extraIncome,
      totalRevenue,
      totalExpenses,
      totalInvestments,
      totalOutflows,
      netBalance,
      budgetLimit,
      budgetPercent,
      budgetRemaining,
      totalUnits,
      totalStockValue,
      productStockRows,
      byCategory,
    };
  }, [orders, products, entries, plannedBudget]);

  const filteredEntries = useMemo(() => {
    if (filterType === "all") return entries;
    return entries.filter((e) => e.type === filterType);
  }, [entries, filterType]);

  if (loading) {
    return (
      <div className="py-12 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#8C6239]" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 5 CARDS PRINCIPAIS: SALDO, FATURAMENTO, SAÍDAS, ORÇAMENTO APLICADO, ESTOQUE */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="surface-card rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-brand">
            <span>Saldo em Caixa</span>
            <Wallet className="w-4 h-4 text-[#8C6239]" />
          </div>
          <p
            className={`font-serif-display text-2xl sm:text-3xl font-bold ${
              summary.netBalance >= 0
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {formatBRL(summary.netBalance)}
          </p>
          <p className="text-[11px] text-muted-brand">
            Entradas menos saídas
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-brand">
            <span>Faturamento</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-serif-display text-2xl sm:text-3xl font-bold text-[#8C6239]">
            {formatBRL(summary.totalRevenue)}
          </p>
          <p className="text-[11px] text-muted-brand">
            Vendas: {formatBRL(summary.salesRevenue)}
            {summary.extraIncome > 0
              ? ` • Extras: ${formatBRL(summary.extraIncome)}`
              : ""}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-brand">
            <span>Saídas Totais</span>
            <TrendingDown className="w-4 h-4 text-red-600" />
          </div>
          <p className="font-serif-display text-2xl sm:text-3xl font-bold">
            {formatBRL(summary.totalOutflows)}
          </p>
          <p className="text-[11px] text-muted-brand">
            Despesas + investimentos
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-brand">
            <span>Orçamento Aplicado</span>
            <PieChart className="w-4 h-4 text-[#8C6239]" />
          </div>
          <p className="font-serif-display text-2xl sm:text-3xl font-bold">
            {Math.round(summary.budgetPercent)}%
          </p>
          <p className="text-[11px] text-muted-brand">
            {formatBRL(summary.totalOutflows)} de {formatBRL(summary.budgetLimit)}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-brand">
            <span>Valor em Estoque</span>
            <Boxes className="w-4 h-4 text-[#8C6239]" />
          </div>
          <p className="font-serif-display text-2xl sm:text-3xl font-bold text-[#8C6239]">
            {formatBRL(summary.totalStockValue)}
          </p>
          <p className="text-[11px] text-muted-brand">
            {summary.totalUnits} unidades disponíveis
          </p>
        </div>
      </div>

      {/* BARRA DE ORÇAMENTO APLICADO + DISTRIBUIÇÃO POR CATEGORIA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-2xl font-semibold">
                Controle de Orçamento Aplicado
              </h2>
              <p className="text-xs text-muted-brand">
                Defina seu orçamento total disponível para acompanhar quanto já foi
                aplicado em estoque, marketing e operação.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                type="number"
                step="0.01"
                value={plannedBudget}
                onChange={(e) => setPlannedBudget(e.target.value)}
                className="w-32 px-3 py-2 rounded-xl surface-elevated text-xs font-semibold outline-none"
                placeholder="Orçamento R$"
              />
              <button
                type="button"
                onClick={handleSaveBudget}
                disabled={savingBudget}
                className="btn-bronze px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                {savingBudget ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : budgetSaved ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Salvar
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span>
                Aplicado: <strong>{formatBRL(summary.totalOutflows)}</strong>
              </span>
              <span
                className={
                  summary.budgetRemaining >= 0
                    ? "text-emerald-700 dark:text-emerald-400 font-medium"
                    : "text-red-600 font-semibold"
                }
              >
                {summary.budgetRemaining >= 0
                  ? `Disponível: ${formatBRL(summary.budgetRemaining)}`
                  : `Acima do orçamento em ${formatBRL(Math.abs(summary.budgetRemaining))}`}
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-[#4A3525]/12 dark:bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  summary.budgetRemaining < 0 ? "bg-red-600" : "bg-[#8C6239]"
                }`}
                style={{ width: `${summary.budgetPercent}%` }}
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <p className="text-xs uppercase tracking-wider font-semibold text-muted-brand">
              Saídas & Orçamento por Categoria
            </p>
            {summary.byCategory
              .filter((c) => c.amount > 0)
              .map((cat) => (
                <div key={cat.key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>{cat.label}</span>
                    <span className="font-semibold">
                      {formatBRL(cat.amount)} ({Math.round(cat.percent)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#4A3525]/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-[#B08968] rounded-full"
                      style={{ width: `${cat.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            {summary.totalOutflows === 0 && (
              <p className="text-xs text-muted-brand">
                Nenhuma saída ou investimento registrado ainda.
              </p>
            )}
          </div>
        </div>

        {/* FORMULÁRIO: LANÇAR NOVA SAÍDA / ORÇAMENTO / ENTRADA */}
        <form
          onSubmit={handleAddEntry}
          className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-4 h-fit"
        >
          <h2 className="font-serif-display text-2xl font-semibold flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#8C6239]" />
            Registrar Movimentação
          </h2>

          <div className="grid grid-cols-3 gap-2 text-xs">
            {(
              [
                { id: "investment", label: "Orçamento / Invest." },
                { id: "expense", label: "Saída / Despesa" },
                { id: "income", label: "Entrada Extra" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setType(opt.id)}
                className={`py-2 px-2 rounded-xl border font-medium cursor-pointer transition-colors ${
                  type === opt.id
                    ? "border-[#8C6239] bg-[#8C6239] text-[#FAF6F2]"
                    : "border-brand"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Categoria</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FinancialCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            >
              {Object.entries(FINANCIAL_CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Descrição *</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Compra fornecedor lingeries, anúncios..."
              required
              className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Valor (R$) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                required
                className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Data</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl surface-elevated text-sm outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-bronze w-full py-3 rounded-xl text-xs uppercase tracking-wider font-semibold cursor-pointer"
          >
            {submitting ? "Salvando..." : "Lançar no Financeiro"}
          </button>
        </form>
      </div>

      {/* EXTRATO DE SAÍDAS & MOVIMENTAÇÕES */}
      <div className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-serif-display text-2xl font-semibold">
            Histórico de Saídas & Orçamento Aplicado
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "investment", label: "Orçamento / Invest." },
                { id: "expense", label: "Saídas" },
                { id: "income", label: "Entradas Extras" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterType(f.id)}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  filterType === f.id
                    ? "bg-[#8C6239] text-white"
                    : "surface-elevated"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-brand text-left text-muted-brand uppercase tracking-wider">
                <th className="py-2.5 pr-4">Data</th>
                <th className="py-2.5 pr-4">Tipo</th>
                <th className="py-2.5 pr-4">Categoria</th>
                <th className="py-2.5 pr-4">Descrição</th>
                <th className="py-2.5 pr-4 text-right">Valor</th>
                <th className="py-2.5 text-right">Ação</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((entry) => (
                <tr key={entry.id} className="border-b border-brand/60">
                  <td className="py-3 pr-4 font-mono">{entry.date}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        entry.type === "income"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                          : entry.type === "investment"
                            ? "bg-[#8C6239]/15 text-[#8C6239]"
                            : "bg-red-500/15 text-red-700 dark:text-red-400"
                      }`}
                    >
                      {entry.type === "income"
                        ? "Entrada"
                        : entry.type === "investment"
                          ? "Orçamento"
                          : "Saída"}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-muted-brand">
                    {FINANCIAL_CATEGORY_LABELS[entry.category] || entry.category}
                  </td>
                  <td className="py-3 pr-4 font-medium">{entry.description}</td>
                  <td
                    className={`py-3 pr-4 text-right font-semibold ${
                      entry.type === "income"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {entry.type === "income" ? "+" : "-"}
                    {formatBRL(entry.amount)}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => handleDeleteEntry(entry.id)}
                      className="p-1.5 text-red-600 hover:bg-red-500/10 rounded-lg cursor-pointer"
                      title="Excluir lançamento"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredEntries.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-muted-brand"
                  >
                    Nenhum lançamento encontrado neste filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* RESUMO FINANCEIRO DE ESTOQUE POR PRODUTO */}
      <div className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif-display text-2xl font-semibold">
              Posição de Estoque & Valor em Mercadoria
            </h2>
            <p className="text-xs text-muted-brand">
              Total de {summary.totalUnits} peças avaliadas em{" "}
              <strong className="text-[#8C6239]">
                {formatBRL(summary.totalStockValue)}
              </strong>{" "}
              a preço de venda.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-brand text-left text-muted-brand uppercase tracking-wider">
                <th className="py-2.5 pr-4">Produto</th>
                <th className="py-2.5 pr-4 text-center">Variações</th>
                <th className="py-2.5 pr-4 text-center">Qtd. em Estoque</th>
                <th className="py-2.5 pr-4 text-right">Preço Unit.</th>
                <th className="py-2.5 text-right">Valor em Estoque</th>
              </tr>
            </thead>
            <tbody>
              {summary.productStockRows.map((row) => (
                <tr key={row.id} className="border-b border-brand/60">
                  <td className="py-3 pr-4 font-medium">{row.name}</td>
                  <td className="py-3 pr-4 text-center text-muted-brand">
                    {row.variantsCount}
                  </td>
                  <td className="py-3 pr-4 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        row.units <= 3
                          ? "bg-red-500/15 text-red-700 dark:text-red-400"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      }`}
                    >
                      {row.units} un.
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-right">
                    {formatBRL(row.unitPrice)}
                  </td>
                  <td className="py-3 text-right font-semibold text-[#8C6239]">
                    {formatBRL(row.totalValue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
