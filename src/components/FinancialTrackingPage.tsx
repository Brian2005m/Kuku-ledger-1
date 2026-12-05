import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { ExpenseCategory, FinancialEntry, FinancialKind, OperationData } from '../types';
import {
  addDaysISO,
  computeDayFinancials,
  computeRangeFinancials,
  formatCurrency,
  getTodayISO,
} from '../utils/farmCalculations';

interface FinancialTrackingPageProps {
  operation: OperationData;
  onSaveFinancials: (entries: FinancialEntry[]) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = ['feed', 'medication', 'labor', 'utilities', 'other'];

export function FinancialTrackingPage({
  operation,
  onSaveFinancials,
}: FinancialTrackingPageProps) {
  const today = getTodayISO();
  const currency = operation.profile.currency || 'KES';

  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [kind, setKind] = useState<FinancialKind>('expense');
  const [date, setDate] = useState(today);
  const [categoryOrSource, setCategoryOrSource] = useState<string>('labor');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const todaySummary = computeDayFinancials(operation, today);

  const rangeBounds = useMemo(() => {
    if (period === 'daily') return { start: today, end: today, label: 'Today' };
    if (period === 'weekly') {
      return { start: addDaysISO(today, -6), end: today, label: 'Last 7 Days' };
    }
    return { start: addDaysISO(today, -29), end: today, label: 'Last 30 Days' };
  }, [period, today]);

  const rangeSummary = computeRangeFinancials(operation, rangeBounds.start, rangeBounds.end);

  const combinedLedger = useMemo(() => {
    const manual = operation.financialEntries.map((f) => ({
      id: f.id,
      date: f.date,
      kind: f.kind,
      label: f.categoryOrSource,
      description: f.description,
      amount: f.amount,
      sourceType: 'manual' as const,
    }));

    const sales = operation.sales.map((s) => ({
      id: `auto-sale-${s.id}`,
      date: s.date,
      kind: 'revenue' as const,
      label: 'Crate / Bird Sales',
      description: `${s.cratesSold} units · ${s.buyer}`,
      amount: s.totalAmount,
      sourceType: 'auto' as const,
    }));

    const feeds = operation.feedPurchases.map((p) => ({
      id: `auto-feed-${p.id}`,
      date: p.date,
      kind: 'expense' as const,
      label: 'feed',
      description: `${p.quantityKg} kg ${p.feedType} (${p.supplier})`,
      amount: p.totalCost,
      sourceType: 'auto' as const,
    }));

    const meds = operation.treatments
      .filter((t) => t.completed && t.actualDateAdministered)
      .map((t) => ({
        id: `auto-tr-${t.id}`,
        date: t.actualDateAdministered!,
        kind: 'expense' as const,
        label: 'medication',
        description: `${t.name} (${t.type})`,
        amount: t.actualCost ?? t.estimatedCost ?? 0,
        sourceType: 'auto' as const,
      }));

    return [...manual, ...sales, ...feeds, ...meds]
      .filter((row) => row.date >= rangeBounds.start && row.date <= rangeBounds.end)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [operation, rangeBounds]);

  function handleKindSwitch(nextKind: FinancialKind) {
    setKind(nextKind);
    setCategoryOrSource(nextKind === 'expense' ? 'labor' : 'Manure Sales');
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!date || date > today) {
      setError('Actual financial transactions cannot be recorded for a future date.');
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Please enter a positive transaction amount.');
      return;
    }
    if (!categoryOrSource.trim()) {
      setError(kind === 'expense' ? 'Select an expense category.' : 'Enter a revenue source.');
      return;
    }

    const entry: FinancialEntry = {
      id: `fin-${Date.now()}`,
      date,
      kind,
      categoryOrSource: categoryOrSource.trim(),
      amount: Math.round(amt),
      description: description.trim() || (kind === 'expense' ? 'Farm expense' : 'Farm revenue'),
      createdAt: new Date().toISOString(),
    };
    onSaveFinancials([entry, ...operation.financialEntries]);
    setAmount('');
    setDescription('');
  }

  function handleDeleteManual(id: string) {
    onSaveFinancials(operation.financialEntries.filter((e) => e.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Financial Tracking
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track revenue, categorized expenses, and net farm profitability across daily, weekly, and monthly windows.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(['daily', 'weekly', 'monthly'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`h-8 rounded-md px-3 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                period === p
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Today & Period Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Today&apos;s Net Profit
          </span>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              todaySummary.netProfit >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatCurrency(todaySummary.netProfit, currency)}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Rev {formatCurrency(todaySummary.totalRevenue, currency)} · Exp{' '}
            {formatCurrency(todaySummary.totalExpenses, currency)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {rangeBounds.label} Revenue
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {formatCurrency(rangeSummary.totalRevenue, currency)}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Sales {formatCurrency(rangeSummary.crateSalesRevenue, currency)} · Other{' '}
            {formatCurrency(rangeSummary.otherRevenue, currency)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {rangeBounds.label} Expenses
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {formatCurrency(rangeSummary.totalExpenses, currency)}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Feed {formatCurrency(rangeSummary.feedCosts, currency)} · Med{' '}
            {formatCurrency(rangeSummary.treatmentCosts, currency)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {rangeBounds.label} Net Profit
          </span>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              rangeSummary.netProfit >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatCurrency(rangeSummary.netProfit, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {rangeBounds.start} to {rangeBounds.end}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form + Expense Category Breakdown */}
        <div className="space-y-6 lg:col-span-4">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Record Transaction
            </h2>

            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => handleKindSwitch('expense')}
                className={`h-9 rounded-md text-xs font-medium transition-colors ${
                  kind === 'expense'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => handleKindSwitch('revenue')}
                className={`h-9 rounded-md text-xs font-medium transition-colors ${
                  kind === 'revenue'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Other Revenue
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Date
                </label>
                <input
                  type="date"
                  max={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Amount ({currency})
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="e.g. 5000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {kind === 'expense' ? 'Category' : 'Revenue Source'}
              </label>
              {kind === 'expense' ? (
                <select
                  value={categoryOrSource}
                  onChange={(e) => setCategoryOrSource(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm capitalize text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="e.g. Manure Sales, Spent Hens"
                  value={categoryOrSource}
                  onChange={(e) => setCategoryOrSource(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Description
              </label>
              <input
                type="text"
                placeholder="Transaction details"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Save Entry</span>
            </button>
          </form>

          {/* Expense Breakdown */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              {rangeBounds.label} Expense Breakdown
            </h2>
            <div className="mt-4 space-y-2.5">
              {EXPENSE_CATEGORIES.map((cat) => {
                const val = rangeSummary.expenseByCategory[cat] || 0;
                const pct =
                  rangeSummary.totalExpenses > 0
                    ? Math.round((val / rangeSummary.totalExpenses) * 100)
                    : 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="capitalize text-slate-700 dark:text-slate-300">{cat}</span>
                      <span className="font-mono text-slate-900 tabular-nums dark:text-white">
                        {formatCurrency(val, currency)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-emerald-600 dark:bg-emerald-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Combined Ledger */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Combined Financial Ledger ({rangeBounds.label})
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Category / Source</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {combinedLedger.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      No financial entries recorded in this date window.
                    </td>
                  </tr>
                ) : (
                  combinedLedger.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300 whitespace-nowrap">
                        {row.date}
                      </td>
                      <td className="px-5 py-3 text-xs font-medium capitalize text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {row.label}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                        {row.description}
                      </td>
                      <td
                        className={`px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                          row.kind === 'revenue'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {row.kind === 'revenue' ? '+' : '-'}
                        {formatCurrency(row.amount, currency)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {row.sourceType === 'manual' ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteManual(row.id)}
                            aria-label="Delete manual entry"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">Synced</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
