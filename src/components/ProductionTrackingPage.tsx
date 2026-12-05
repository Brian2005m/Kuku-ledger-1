import { AlertCircle, CheckCircle2, Plus, Save } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { EggRecord, OperationData, WeightRecord } from '../types';
import { getTodayISO } from '../utils/farmCalculations';

interface ProductionTrackingPageProps {
  operation: OperationData;
  onUpdateEggs: (dailyQuota: number, eggRecords: EggRecord[]) => void;
  onUpdateWeights: (targetWeightGrams: number, weightRecords: WeightRecord[]) => void;
}

export function ProductionTrackingPage({
  operation,
  onUpdateEggs,
  onUpdateWeights,
}: ProductionTrackingPageProps) {
  const today = getTodayISO();
  const isBroiler = operation.farmingType === 'broiler';
  const showWeights = isBroiler || operation.farmingType === 'kienyeji';

  // Egg state
  const [quotaInput, setQuotaInput] = useState(String(operation.dailyEggQuota));
  const [eggDate, setEggDate] = useState(today);
  const [actualEggs, setActualEggs] = useState('');
  const [eggNotes, setEggNotes] = useState('');
  const [eggError, setEggError] = useState<string | null>(null);
  const [eggNotice, setEggNotice] = useState<string | null>(null);
  const [trendPeriod, setTrendPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  // Weight state
  const [targetWeightInput, setTargetWeightInput] = useState(
    String(operation.targetWeightGrams ?? 2200)
  );
  const [wtDate, setWtDate] = useState(today);
  const [sampleSize, setSampleSize] = useState('30');
  const [avgWeightGrams, setAvgWeightGrams] = useState('');
  const [wtNotes, setWtNotes] = useState('');
  const [wtError, setWtError] = useState<string | null>(null);

  const sortedEggs = useMemo(
    () => [...operation.eggRecords].sort((a, b) => a.date.localeCompare(b.date)),
    [operation.eggRecords]
  );

  const aggregatedTrend = useMemo(() => {
    if (trendPeriod === 'daily') {
      return sortedEggs.slice(-14).map((r) => ({
        label: r.date.slice(5),
        actual: r.actualEggs,
        quota: r.quota,
        rate: r.quota > 0 ? Math.round((r.actualEggs / r.quota) * 100) : 0,
      }));
    }

    const buckets = new Map<string, { actual: number; quota: number }>();
    for (const r of sortedEggs) {
      const key =
        trendPeriod === 'monthly'
          ? r.date.slice(0, 7)
          : (() => {
              const dt = new Date(`${r.date}T00:00:00Z`);
              const day = dt.getUTCDay();
              const diff = dt.getUTCDate() - day + (day === 0 ? -6 : 1);
              const weekStart = new Date(dt.setUTCDate(diff));
              return `Wk ${weekStart.toISOString().slice(5, 10)}`;
            })();
      const prev = buckets.get(key) || { actual: 0, quota: 0 };
      buckets.set(key, { actual: prev.actual + r.actualEggs, quota: prev.quota + r.quota });
    }
    return Array.from(buckets.entries()).map(([label, val]) => ({
      label,
      actual: val.actual,
      quota: val.quota,
      rate: val.quota > 0 ? Math.round((val.actual / val.quota) * 100) : 0,
    }));
  }, [sortedEggs, trendPeriod]);

  const maxChartVal = useMemo(() => {
    const vals = aggregatedTrend.flatMap((d) => [d.actual, d.quota]);
    return Math.max(10, ...vals);
  }, [aggregatedTrend]);

  function handleSaveQuota(e: React.FormEvent) {
    e.preventDefault();
    const q = Number(quotaInput);
    if (!Number.isFinite(q) || q < 0) {
      setEggError('Daily egg quota must be 0 or higher.');
      return;
    }
    setEggError(null);
    onUpdateEggs(Math.round(q), operation.eggRecords);
    setEggNotice(`Daily egg quota updated to ${Math.round(q)} eggs.`);
  }

  function handleLogEggs(e: React.FormEvent) {
    e.preventDefault();
    setEggError(null);
    setEggNotice(null);

    if (!eggDate || eggDate > today) {
      setEggError('Actual egg production cannot be logged for a future date.');
      return;
    }
    const actual = Number(actualEggs);
    if (!Number.isFinite(actual) || actual < 0) {
      setEggError('Actual eggs collected cannot be negative.');
      return;
    }

    const activeQuota = Number(quotaInput) >= 0 ? Math.round(Number(quotaInput)) : operation.dailyEggQuota;
    if (activeQuota > 0 && actual > activeQuota * 1.2) {
      setEggNotice(
        `Note: ${actual} eggs exceeds your daily quota (${activeQuota}) by more than 20%. Record saved.`
      );
    }

    const existingIdx = operation.eggRecords.findIndex((r) => r.date === eggDate);
    const nextRecord: EggRecord = {
      id: existingIdx >= 0 ? operation.eggRecords[existingIdx].id : `egg-${Date.now()}`,
      date: eggDate,
      quota: activeQuota,
      actualEggs: Math.round(actual),
      notes: eggNotes.trim(),
      createdAt:
        existingIdx >= 0 ? operation.eggRecords[existingIdx].createdAt : new Date().toISOString(),
    };

    const nextRecords =
      existingIdx >= 0
        ? operation.eggRecords.map((r, i) => (i === existingIdx ? nextRecord : r))
        : [nextRecord, ...operation.eggRecords];

    onUpdateEggs(activeQuota, nextRecords);
    setActualEggs('');
    setEggNotes('');
  }

  function handleLogWeight(e: React.FormEvent) {
    e.preventDefault();
    setWtError(null);
    if (!wtDate || wtDate > today) {
      setWtError('Weight checks cannot be logged for a future date.');
      return;
    }
    const sample = Number(sampleSize);
    const avg = Number(avgWeightGrams);
    const target = Number(targetWeightInput) || 2200;
    if (!Number.isFinite(sample) || sample <= 0 || !Number.isFinite(avg) || avg <= 0) {
      setWtError('Please enter valid positive sample size and average weight (grams).');
      return;
    }

    const record: WeightRecord = {
      id: `wt-${Date.now()}`,
      date: wtDate,
      sampleSize: Math.round(sample),
      avgWeightGrams: Math.round(avg),
      targetWeightGrams: Math.round(target),
      notes: wtNotes.trim(),
      createdAt: new Date().toISOString(),
    };
    onUpdateWeights(Math.round(target), [record, ...(operation.weightRecords ?? [])]);
    setAvgWeightGrams('');
    setWtNotes('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {isBroiler ? 'Broiler Weight & Growth Tracking' : 'Egg Production Tracking'}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {isBroiler
            ? 'Monitor weekly sample weights against breed growth targets.'
            : 'Set daily egg quotas, log actual collection, and compare production rates over time.'}
        </p>
      </div>

      {!isBroiler && (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Quota & Log Form */}
            <div className="space-y-4 lg:col-span-4">
              <form
                onSubmit={handleSaveQuota}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Daily Egg Production Quota
                </h2>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    aria-label="Daily egg production quota"
                    value={quotaInput}
                    onChange={(e) => setQuotaInput(e.target.value)}
                    className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                  >
                    <Save className="h-4 w-4" />
                    <span>Set Quota</span>
                  </button>
                </div>
              </form>

              <form
                onSubmit={handleLogEggs}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Log Daily Egg Production
                </h2>

                {eggError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{eggError}</span>
                  </div>
                )}

                {eggNotice && (
                  <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{eggNotice}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="egg-date"
                      className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Collection Date
                    </label>
                    <input
                      id="egg-date"
                      type="date"
                      max={today}
                      value={eggDate}
                      onChange={(e) => setEggDate(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="egg-actual"
                      className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Actual Eggs
                    </label>
                    <input
                      id="egg-actual"
                      type="number"
                      min={0}
                      placeholder="e.g. 380"
                      value={actualEggs}
                      onChange={(e) => setActualEggs(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="egg-notes"
                    className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Notes
                  </label>
                  <input
                    id="egg-notes"
                    type="text"
                    placeholder="Shell quality, broken count, or house notes"
                    value={eggNotes}
                    onChange={(e) => setEggNotes(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Record Production</span>
                </button>
              </form>
            </div>

            {/* Chart & History */}
            <div className="space-y-6 lg:col-span-8">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Quota vs Actual Egg Trend
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Solid bar: actual eggs · Outline marker: quota target
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                    {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setTrendPeriod(p)}
                        className={`h-8 rounded-md px-3 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                          trendPeriod === p
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {aggregatedTrend.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    Log egg production records to visualize trends.
                  </div>
                ) : (
                  <div className="flex h-52 items-end gap-2 overflow-x-auto pt-4">
                    {aggregatedTrend.map((d) => {
                      const actualPct = Math.min(100, Math.round((d.actual / maxChartVal) * 100));
                      const quotaPct = Math.min(100, Math.round((d.quota / maxChartVal) * 100));
                      return (
                        <div
                          key={d.label}
                          className="flex min-w-[44px] flex-1 flex-col items-center gap-1.5"
                        >
                          <span className="font-mono text-[11px] font-medium text-slate-700 tabular-nums dark:text-slate-300">
                            {d.rate}%
                          </span>
                          <div className="relative flex h-36 w-full max-w-[34px] items-end justify-center rounded-t bg-slate-100 dark:bg-slate-800">
                            <div
                              style={{ height: `${actualPct}%` }}
                              className="w-full rounded-t bg-emerald-600 transition-all duration-200 dark:bg-emerald-500"
                              title={`${d.label}: ${d.actual} / ${d.quota} (${d.rate}%)`}
                            />
                            <div
                              style={{ bottom: `${quotaPct}%` }}
                              className="absolute inset-x-0 border-t-2 border-dashed border-amber-500"
                            />
                          </div>
                          <span className="font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400 whitespace-nowrap">
                            {d.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Production Log
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                      <tr>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3 text-right">Quota</th>
                        <th className="px-5 py-3 text-right">Actual Eggs</th>
                        <th className="px-5 py-3 text-right">Rate</th>
                        <th className="px-5 py-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {[...sortedEggs]
                        .reverse()
                        .slice(0, 15)
                        .map((rec) => {
                          const rate = rec.quota > 0 ? Math.round((rec.actualEggs / rec.quota) * 100) : 0;
                          return (
                            <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                              <td className="px-5 py-3 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300 whitespace-nowrap">
                                {rec.date}
                              </td>
                              <td className="px-5 py-3 text-right font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                                {rec.quota}
                              </td>
                              <td className="px-5 py-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums dark:text-white">
                                {rec.actualEggs}
                              </td>
                              <td
                                className={`px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums ${
                                  rate >= 90
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : rate >= 75
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-red-600 dark:text-red-400'
                                }`}
                              >
                                {rate}%
                              </td>
                              <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                                {rec.notes || '—'}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {showWeights && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleLogWeight}
            className="space-y-4 self-start rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4"
          >
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Log Sample Flock Weight
            </h2>

            {wtError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {wtError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Date
                </label>
                <input
                  type="date"
                  max={today}
                  value={wtDate}
                  onChange={(e) => setWtDate(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Sample Size (Birds)
                </label>
                <input
                  type="number"
                  min={1}
                  value={sampleSize}
                  onChange={(e) => setSampleSize(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Avg Weight (grams)
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="e.g. 1850"
                  value={avgWeightGrams}
                  onChange={(e) => setAvgWeightGrams(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Target Weight (g)
                </label>
                <input
                  type="number"
                  min={1}
                  value={targetWeightInput}
                  onChange={(e) => setTargetWeightInput(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Notes
              </label>
              <input
                type="text"
                placeholder="Uniformity or feed transition notes"
                value={wtNotes}
                onChange={(e) => setWtNotes(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Record Weight Check</span>
            </button>
          </form>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
            <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Body Weight History
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-right">Sample</th>
                    <th className="px-5 py-3 text-right">Actual Avg</th>
                    <th className="px-5 py-3 text-right">Target</th>
                    <th className="px-5 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(operation.weightRecords ?? []).length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                      >
                        No weight checks recorded yet.
                      </td>
                    </tr>
                  ) : (
                    [...(operation.weightRecords ?? [])]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((w) => (
                        <tr key={w.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="px-5 py-3 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                            {w.date}
                          </td>
                          <td className="px-5 py-3 text-right font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                            {w.sampleSize} birds
                          </td>
                          <td className="px-5 py-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums dark:text-white">
                            {w.avgWeightGrams.toLocaleString()} g
                          </td>
                          <td className="px-5 py-3 text-right font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                            {w.targetWeightGrams.toLocaleString()} g
                          </td>
                          <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                            {w.notes || '—'}
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
