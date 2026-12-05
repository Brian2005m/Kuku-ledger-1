import { AlertCircle, Plus, RotateCcw, Save } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { FlockEvent, FlockEventType, FlockState, OperationData } from '../types';
import {
  computeFlockAge,
  computeFlockCount,
  getTodayISO,
} from '../utils/farmCalculations';

interface FlockManagementPageProps {
  operation: OperationData;
  onUpdateFlock: (flock: FlockState) => void;
  onResetFlockWithDependents: () => void;
}

export function FlockManagementPage({
  operation,
  onUpdateFlock,
  onResetFlockWithDependents,
}: FlockManagementPageProps) {
  const today = getTodayISO();
  const [flockName, setFlockName] = useState(operation.flock.flockName);
  const [initialCount, setInitialCount] = useState(String(operation.flock.initialCount));
  const [arrivalDate, setArrivalDate] = useState(operation.flock.arrivalDate);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupSaved, setSetupSaved] = useState(false);

  // Event form
  const [eventType, setEventType] = useState<FlockEventType>('mortality');
  const [eventQty, setEventQty] = useState('');
  const [eventDate, setEventDate] = useState(today);
  const [eventReason, setEventReason] = useState('');
  const [eventError, setEventError] = useState<string | null>(null);

  // Reset confirmation when production/treatment records exist
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    setFlockName(operation.flock.flockName);
    setInitialCount(String(operation.flock.initialCount));
    setArrivalDate(operation.flock.arrivalDate);
    setSetupError(null);
    setEventError(null);
  }, [operation.farmingType, operation.flock]);

  const currentCount = computeFlockCount(operation.flock);
  const age = computeFlockAge(operation.flock.arrivalDate, today);
  const totalMortality = operation.flock.events
    .filter((e) => e.type === 'mortality')
    .reduce((sum, e) => sum + e.quantity, 0);

  const hasLinkedRecords =
    operation.eggRecords.length > 0 ||
    (operation.weightRecords?.length ?? 0) > 0 ||
    operation.treatments.length > 0;

  function handleSetupSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSetupError(null);
    const parsedCount = Number(initialCount);
    if (!Number.isFinite(parsedCount) || parsedCount < 0) {
      setSetupError('Initial flock count cannot be negative.');
      return;
    }
    if (arrivalDate && arrivalDate > today) {
      setSetupError('Arrival date cannot be in the future for an active flock.');
      return;
    }

    const updatedEvents = [...operation.flock.events];
    const arrivalIdx = updatedEvents.findIndex((ev) => ev.type === 'arrival');
    if (arrivalDate) {
      const arrivalEvent: FlockEvent = {
        id: arrivalIdx >= 0 ? updatedEvents[arrivalIdx].id : `flock-arrival-${Date.now()}`,
        date: arrivalDate,
        type: 'arrival',
        quantity: Math.round(parsedCount),
        reason: 'Initial batch placement',
        createdAt:
          arrivalIdx >= 0 ? updatedEvents[arrivalIdx].createdAt : new Date().toISOString(),
      };
      if (arrivalIdx >= 0) {
        updatedEvents[arrivalIdx] = arrivalEvent;
      } else {
        updatedEvents.unshift(arrivalEvent);
      }
    }

    onUpdateFlock({
      flockName: flockName.trim() || 'Active Flock',
      initialCount: Math.round(parsedCount),
      arrivalDate,
      events: updatedEvents,
    });
    setSetupSaved(true);
    setTimeout(() => setSetupSaved(false), 3000);
  }

  function handleEventSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEventError(null);
    const qty = Number(eventQty);
    if (!Number.isFinite(qty) || qty <= 0) {
      setEventError('Please enter a positive bird quantity.');
      return;
    }
    if (!eventDate || eventDate > today) {
      setEventError('Actual flock events cannot be recorded for a future date.');
      return;
    }
    if ((eventType === 'mortality' || eventType === 'removal') && currentCount - qty < 0) {
      setEventError(
        `Cannot subtract ${qty} birds — current flock count is ${currentCount} (negative count prevented).`
      );
      return;
    }

    const newEvent: FlockEvent = {
      id: `flock-ev-${Date.now()}`,
      date: eventDate,
      type: eventType,
      quantity: Math.round(qty),
      reason: eventReason.trim() || (eventType === 'addition' ? 'Flock addition' : 'Recorded change'),
      createdAt: new Date().toISOString(),
    };

    onUpdateFlock({
      ...operation.flock,
      events: [newEvent, ...operation.flock.events],
    });
    setEventQty('');
    setEventReason('');
  }

  function handleRequestReset() {
    if (hasLinkedRecords) {
      setConfirmResetOpen(true);
    } else {
      onResetFlockWithDependents();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Flock Management
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track batch arrival, live bird count, flock age, additions, removals, and mortality.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRequestReset}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-4 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Clear / Replace Flock</span>
        </button>
      </div>

      {/* Confirmation dialog when clearing flock with existing production/treatment records */}
      {confirmResetOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="rounded-xl border border-red-300 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/60"
        >
          <p className="text-sm font-semibold text-red-900 dark:text-red-200">
            Confirm flock deletion with existing records
          </p>
          <p className="mt-1 text-xs text-red-800 dark:text-red-300">
            This operation has existing production or treatment records ({operation.eggRecords.length}{' '}
            egg logs, {operation.treatments.length} treatments). Clearing the flock will reset the
            batch count and arrival date while preserving your historical logs, or cancel to keep
            the current flock intact.
          </p>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onResetFlockWithDependents();
                setConfirmResetOpen(false);
              }}
              className="h-9 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap"
            >
              Confirm Clear Flock
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="h-9 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Summary Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Current Flock Count
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {currentCount.toLocaleString()} birds
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Initial arrival: {operation.flock.initialCount.toLocaleString()} birds
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Calculated Flock Age
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {operation.flock.arrivalDate ? `${age.days} days` : 'Not set'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {operation.flock.arrivalDate
              ? `${age.weeks} weeks, ${age.remainderDays} days`
              : 'Record arrival date below'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Cumulative Mortality
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {totalMortality.toLocaleString()} birds
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {operation.flock.initialCount > 0
              ? `${((totalMortality / operation.flock.initialCount) * 100).toFixed(1)}% of initial batch`
              : '0.0%'}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Initial Setup + Event Logging */}
        <div className="space-y-6 lg:col-span-5">
          <form
            onSubmit={handleSetupSubmit}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Batch Configuration &amp; Arrival Date
            </h2>

            {setupError && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{setupError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="flock-name"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Batch / Breed Name
              </label>
              <input
                id="flock-name"
                type="text"
                value={flockName}
                onChange={(e) => setFlockName(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="flock-initial"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Initial Count
                </label>
                <input
                  id="flock-initial"
                  type="number"
                  min={0}
                  value={initialCount}
                  onChange={(e) => setInitialCount(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="flock-arrival"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Arrival Date
                </label>
                <input
                  id="flock-arrival"
                  type="date"
                  max={today}
                  value={arrivalDate}
                  onChange={(e) => setArrivalDate(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-emerald-700 dark:text-emerald-400">
                {setupSaved ? 'Flock configuration saved' : ''}
              </span>
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
              >
                <Save className="h-4 w-4" />
                <span>Update Batch</span>
              </button>
            </div>
          </form>

          <form
            onSubmit={handleEventSubmit}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Record Flock Change / Mortality
            </h2>

            {eventError && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{eventError}</span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              {(['mortality', 'addition', 'removal'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setEventType(t)}
                  className={`h-9 rounded-lg border text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                    eventType === t
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ev-qty"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Bird Quantity
                </label>
                <input
                  id="ev-qty"
                  type="number"
                  min={1}
                  placeholder="e.g. 5"
                  value={eventQty}
                  onChange={(e) => setEventQty(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="ev-date"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Date
                </label>
                <input
                  id="ev-date"
                  type="date"
                  max={today}
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ev-reason"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Reason / Observation
              </label>
              <input
                id="ev-reason"
                type="text"
                placeholder="e.g. Brooding weakness, culls, or new pullets"
                value={eventReason}
                onChange={(e) => setEventReason(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Log Flock Event</span>
            </button>
          </form>
        </div>

        {/* Flock History Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Flock History &amp; Changes
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3 text-right">Quantity</th>
                  <th className="px-5 py-3">Notes / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {operation.flock.events.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      No flock events recorded yet.
                    </td>
                  </tr>
                ) : (
                  [...operation.flock.events]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((ev) => (
                      <tr key={ev.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300 whitespace-nowrap">
                          {ev.date}
                        </td>
                        <td className="px-5 py-3 text-xs font-medium capitalize text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {ev.type}
                        </td>
                        <td
                          className={`px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                            ev.type === 'mortality' || ev.type === 'removal'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {ev.type === 'mortality' || ev.type === 'removal' ? `-${ev.quantity}` : `+${ev.quantity}`}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                          {ev.reason}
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
