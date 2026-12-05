import { AlertCircle, AlertTriangle, Plus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { FeedConsumption, FeedPurchase, OperationData } from '../types';
import {
  computeFeedMetrics,
  formatCurrency,
  getTodayISO,
} from '../utils/farmCalculations';

interface FeedManagementPageProps {
  operation: OperationData;
  onSaveFeed: (purchases: FeedPurchase[], consumptions: FeedConsumption[]) => void;
}

export function FeedManagementPage({ operation, onSaveFeed }: FeedManagementPageProps) {
  const today = getTodayISO();
  const currency = operation.profile.currency || 'KES';
  const defaultFeedType =
    operation.farmingType === 'layers'
      ? 'Layers Mash'
      : operation.farmingType === 'kienyeji'
        ? 'Kienyeji Mash'
        : 'Broiler Finisher Pellets';

  const [tab, setTab] = useState<'consume' | 'purchase'>('consume');

  // Consumption form
  const [consDate, setConsDate] = useState(today);
  const [consType, setConsType] = useState(defaultFeedType);
  const [consKg, setConsKg] = useState('');
  const [consNotes, setConsNotes] = useState('');

  // Purchase form
  const [purDate, setPurDate] = useState(today);
  const [purType, setPurType] = useState(defaultFeedType);
  const [purKg, setPurKg] = useState('');
  const [purCost, setPurCost] = useState('');
  const [purSupplier, setPurSupplier] = useState('');

  const [error, setError] = useState<string | null>(null);

  const metrics = computeFeedMetrics(operation);

  const history = useMemo(() => {
    const pur = operation.feedPurchases.map((p) => ({
      id: p.id,
      date: p.date,
      kind: 'purchase' as const,
      feedType: p.feedType,
      kg: p.quantityKg,
      detail: `${p.supplier || 'Supplier'} · ${formatCurrency(p.totalCost, currency)}`,
    }));
    const con = operation.feedConsumptions.map((c) => ({
      id: c.id,
      date: c.date,
      kind: 'consumption' as const,
      feedType: c.feedType,
      kg: c.quantityKg,
      detail: c.notes || 'Daily ration',
    }));
    return [...pur, ...con].sort((a, b) => b.date.localeCompare(a.date));
  }, [operation.feedPurchases, operation.feedConsumptions, currency]);

  function handleConsumptionSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const kg = Number(consKg);
    if (!consDate || consDate > today) {
      setError('Feed consumption cannot be recorded for a future date.');
      return;
    }
    if (!Number.isFinite(kg) || kg <= 0) {
      setError('Please enter a positive feed quantity in kg.');
      return;
    }

    const entry: FeedConsumption = {
      id: `feed-cons-${Date.now()}`,
      date: consDate,
      feedType: consType.trim() || defaultFeedType,
      quantityKg: Number(kg.toFixed(2)),
      notes: consNotes.trim(),
      createdAt: new Date().toISOString(),
    };
    onSaveFeed(operation.feedPurchases, [entry, ...operation.feedConsumptions]);
    setConsKg('');
    setConsNotes('');
  }

  function handlePurchaseSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const kg = Number(purKg);
    const cost = Number(purCost);
    if (!purDate || purDate > today) {
      setError('Feed purchases cannot be recorded for a future date.');
      return;
    }
    if (!Number.isFinite(kg) || kg <= 0) {
      setError('Please enter a positive purchased quantity in kg.');
      return;
    }
    if (!Number.isFinite(cost) || cost < 0) {
      setError('Feed purchase cost cannot be negative.');
      return;
    }

    const entry: FeedPurchase = {
      id: `feed-pur-${Date.now()}`,
      date: purDate,
      feedType: purType.trim() || defaultFeedType,
      quantityKg: Number(kg.toFixed(2)),
      totalCost: Math.round(cost),
      supplier: purSupplier.trim() || 'Agrovet Mill',
      createdAt: new Date().toISOString(),
    };
    onSaveFeed([entry, ...operation.feedPurchases], operation.feedConsumptions);
    setPurKg('');
    setPurCost('');
    setPurSupplier('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Feed Management
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Track feed purchases, daily consumption, per-bird intake, and 7-day stock alerts.
        </p>
      </div>

      {metrics.isLowInventory && (
        <div
          role="alert"
          className={`flex items-start gap-3 rounded-xl border p-4 ${
            metrics.isNegative
              ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200'
              : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
          }`}
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold">
              {metrics.isNegative
                ? 'Negative feed balance discrepancy'
                : 'Low feed stock alert (< 7 days remaining)'}
            </p>
            <p className="mt-0.5 text-xs opacity-90">
              {metrics.isNegative
                ? `Consumed feed exceeds purchased feed by ${Math.abs(metrics.currentInventoryKg).toFixed(1)} kg. Verify unlogged purchases or weigh-in entries.`
                : `Current stock is ${metrics.currentInventoryKg.toFixed(1)} kg (~${metrics.daysRemaining.toFixed(1)} days left at ${metrics.avgDailyKg.toFixed(1)} kg/day).`}
            </p>
          </div>
        </div>
      )}

      {/* Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Current Feed Inventory
          </span>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              metrics.isNegative
                ? 'text-red-600 dark:text-red-400'
                : metrics.isLowInventory
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-900 dark:text-white'
            }`}
          >
            {metrics.currentInventoryKg.toFixed(1)} kg
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Purchased {metrics.totalPurchasedKg.toFixed(0)} kg · Used{' '}
            {metrics.totalConsumedKg.toFixed(0)} kg
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Avg Daily Consumption
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {metrics.avgDailyKg.toFixed(1)} kg/day
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Based on recent feeding logs
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Consumption Per Bird
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {metrics.gramsPerBirdPerDay.toFixed(0)} g/bird
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Daily average across active flock
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Estimated Stock Runway
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {metrics.avgDailyKg > 0 ? `${metrics.daysRemaining.toFixed(1)} days` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            7-day minimum safety threshold
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 self-start rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setTab('consume');
                setError(null);
              }}
              className={`h-9 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'consume'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Log Consumption
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('purchase');
                setError(null);
              }}
              className={`h-9 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'purchase'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Record Purchase
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'consume' ? (
            <form onSubmit={handleConsumptionSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Date
                  </label>
                  <input
                    type="date"
                    max={today}
                    value={consDate}
                    onChange={(e) => setConsDate(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Quantity (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    placeholder="e.g. 55"
                    value={consKg}
                    onChange={(e) => setConsKg(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Feed Type
                </label>
                <input
                  type="text"
                  value={consType}
                  onChange={(e) => setConsType(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Notes
                </label>
                <input
                  type="text"
                  placeholder="Morning & afternoon ration"
                  value={consNotes}
                  onChange={(e) => setConsNotes(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Log Daily Consumption</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handlePurchaseSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Purchase Date
                  </label>
                  <input
                    type="date"
                    max={today}
                    value={purDate}
                    onChange={(e) => setPurDate(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Quantity (kg)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    placeholder="e.g. 500"
                    value={purKg}
                    onChange={(e) => setPurKg(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Total Cost ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 27500"
                    value={purCost}
                    onChange={(e) => setPurCost(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Feed Type
                  </label>
                  <input
                    type="text"
                    value={purType}
                    onChange={(e) => setPurType(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Supplier
                </label>
                <input
                  type="text"
                  placeholder="e.g. Unga Farm Care Depot"
                  value={purSupplier}
                  onChange={(e) => setPurSupplier(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Record Feed Purchase</span>
              </button>
            </form>
          )}
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Feed Usage &amp; Purchase History
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Entry Type</th>
                  <th className="px-5 py-3">Feed Type</th>
                  <th className="px-5 py-3 text-right">Quantity</th>
                  <th className="px-5 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      No feed purchases or daily usage logged yet.
                    </td>
                  </tr>
                ) : (
                  history.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300 whitespace-nowrap">
                        {item.date}
                      </td>
                      <td className="px-5 py-3 text-xs font-medium capitalize text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {item.kind}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-700 dark:text-slate-300">
                        {item.feedType}
                      </td>
                      <td
                        className={`px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                          item.kind === 'purchase'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {item.kind === 'purchase' ? `+${item.kg}` : `-${item.kg}`} kg
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {item.detail}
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
