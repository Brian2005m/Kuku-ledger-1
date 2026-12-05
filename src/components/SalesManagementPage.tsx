import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { OperationData, SaleRecord } from '../types';
import { formatCurrency, getTodayISO, OPERATION_META } from '../utils/farmCalculations';

interface SalesManagementPageProps {
  operation: OperationData;
  onSaveSales: (sales: SaleRecord[]) => void;
}

export function SalesManagementPage({ operation, onSaveSales }: SalesManagementPageProps) {
  const today = getTodayISO();
  const currency = operation.profile.currency || 'KES';
  const meta = OPERATION_META[operation.farmingType];

  const defaultItemType =
    operation.farmingType === 'layers'
      ? 'Egg Crates'
      : operation.farmingType === 'kienyeji'
        ? 'Hen Eggs (Crates)'
        : 'Live Birds';

  const [date, setDate] = useState(today);
  const [itemType, setItemType] = useState(defaultItemType);
  const [cratesSold, setCratesSold] = useState('');
  const [pricePerCrate, setPricePerCrate] = useState(
    operation.farmingType === 'layers' ? '450' : operation.farmingType === 'kienyeji' ? '600' : '580'
  );
  const [buyer, setBuyer] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const filteredSales = useMemo(() => {
    return [...operation.sales]
      .filter((s) => {
        if (startDate && s.date < startDate) return false;
        if (endDate && s.date > endDate) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [operation.sales, startDate, endDate]);

  const todaySales = operation.sales.filter((s) => s.date === today);
  const todayCrates = todaySales.reduce((sum, s) => sum + s.cratesSold, 0);
  const todayRevenue = todaySales.reduce((sum, s) => sum + s.totalAmount, 0);
  const filteredRevenue = filteredSales.reduce((sum, s) => sum + s.totalAmount, 0);
  const filteredQty = filteredSales.reduce((sum, s) => sum + s.cratesSold, 0);

  const qtyNum = Number(cratesSold) || 0;
  const priceNum = Number(pricePerCrate) || 0;
  const previewTotal = qtyNum * priceNum;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!date || date > today) {
      setError('Actual sales cannot be recorded for a future date.');
      return;
    }
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setError('Please enter a positive quantity sold.');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setError('Price per unit cannot be negative.');
      return;
    }

    const record: SaleRecord = {
      id: `sale-${Date.now()}`,
      date,
      itemType: itemType.trim() || defaultItemType,
      cratesSold: Math.round(qtyNum),
      pricePerCrate: Math.round(priceNum),
      totalAmount: Math.round(qtyNum * priceNum),
      buyer: buyer.trim() || 'Direct Farm Sale',
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };

    onSaveSales([record, ...operation.sales]);
    setCratesSold('');
    setBuyer('');
    setNotes('');
  }

  function handleDelete(id: string) {
    onSaveSales(operation.sales.filter((s) => s.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Sales Management
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Track {meta.defaultUnitLabel.toLowerCase()} dispatched, unit pricing, and sales revenue.
        </p>
      </div>

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Today&apos;s Units Sold
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {todayCrates.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {formatCurrency(todayRevenue, currency)} today
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Filtered Volume
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {filteredQty.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across {filteredSales.length} transaction{filteredSales.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Filtered Sales Revenue
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
            {formatCurrency(filteredRevenue, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Automatically included in Financial Tracking
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 self-start rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Record Sale
          </h2>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Sale Date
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
                Product / Unit
              </label>
              <input
                type="text"
                value={itemType}
                onChange={(e) => setItemType(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Quantity Sold
              </label>
              <input
                type="number"
                min={1}
                placeholder="e.g. 12"
                value={cratesSold}
                onChange={(e) => setCratesSold(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Price / Unit ({currency})
              </label>
              <input
                type="number"
                min={0}
                value={pricePerCrate}
                onChange={(e) => setPricePerCrate(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Buyer / Channel
            </label>
            <input
              type="text"
              placeholder="e.g. Kiambu Fresh Mart"
              value={buyer}
              onChange={(e) => setBuyer(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Notes
            </label>
            <input
              type="text"
              placeholder="Optional dispatch details"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-xs dark:bg-slate-950">
            <span className="text-slate-500 dark:text-slate-400">Calculated Total</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
              {formatCurrency(previewTotal, currency)}
            </span>
          </div>

          <button
            type="submit"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Record Sale</span>
          </button>
        </form>

        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Filter by date range
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Item / Buyer</th>
                    <th className="px-5 py-3 text-right">Qty</th>
                    <th className="px-5 py-3 text-right">Unit Price</th>
                    <th className="px-5 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredSales.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                      >
                        No sales recorded for the selected range.
                      </td>
                    </tr>
                  ) : (
                    filteredSales.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300 whitespace-nowrap">
                          {s.date}
                        </td>
                        <td className="px-5 py-3">
                          <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                            {s.buyer || 'Direct Sale'}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {s.itemType || meta.defaultUnitLabel}
                            {s.notes ? ` · ${s.notes}` : ''}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-xs text-slate-800 tabular-nums dark:text-slate-200">
                          {s.cratesSold}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400 whitespace-nowrap">
                          {formatCurrency(s.pricePerCrate, currency)}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-xs font-semibold text-emerald-600 tabular-nums dark:text-emerald-400 whitespace-nowrap">
                          {formatCurrency(s.totalAmount, currency)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(s.id)}
                            aria-label="Delete sale record"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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
    </div>
  );
}
