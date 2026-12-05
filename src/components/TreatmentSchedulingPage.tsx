import { AlertCircle, AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { AgeUnit, NavSection, OperationData, TreatmentPlan, TreatmentType } from '../types';
import {
  computeTreatmentDueDate,
  diffDaysISO,
  formatCurrency,
  getTodayISO,
} from '../utils/farmCalculations';

interface TreatmentSchedulingPageProps {
  operation: OperationData;
  onSaveTreatments: (treatments: TreatmentPlan[]) => void;
  onNavigate: (section: NavSection) => void;
}

export function TreatmentSchedulingPage({
  operation,
  onSaveTreatments,
  onNavigate,
}: TreatmentSchedulingPageProps) {
  const today = getTodayISO();
  const currency = operation.profile.currency || 'KES';
  const arrivalDate = operation.flock.arrivalDate;

  const [name, setName] = useState('');
  const [type, setType] = useState<TreatmentType>('vaccination');
  const [ageValue, setAgeValue] = useState('');
  const [ageUnit, setAgeUnit] = useState<AgeUnit>('days');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Completion modal state (supports confirmation if completed before due date)
  const [completingPlan, setCompletingPlan] = useState<{
    plan: TreatmentPlan;
    dueDate: string;
    isEarly: boolean;
  } | null>(null);
  const [actualDate, setActualDate] = useState(today);
  const [actualCost, setActualCost] = useState('');

  const enriched = useMemo(() => {
    return operation.treatments
      .map((plan) => {
        const dueDate = computeTreatmentDueDate(arrivalDate, plan);
        const daysUntil = dueDate ? diffDaysISO(today, dueDate) : null;
        return { plan, dueDate, daysUntil };
      })
      .sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'));
  }, [operation.treatments, arrivalDate, today]);

  const upcoming = enriched.filter((t) => !t.plan.completed);
  const completed = enriched.filter((t) => t.plan.completed);
  const alertTreatments = upcoming.filter((t) => t.daysUntil !== null && t.daysUntil <= 3);

  function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!arrivalDate) {
      setError('Set a flock arrival date in Flock Management before scheduling treatments.');
      return;
    }
    if (!name.trim()) {
      setError('Please enter a treatment or vaccine name.');
      return;
    }
    const ageNum = Number(ageValue);
    if (!Number.isFinite(ageNum) || ageNum < 0) {
      setError('Recommended flock age must be 0 or greater.');
      return;
    }
    const estCostNum = Number(estimatedCost) || 0;
    if (estCostNum < 0) {
      setError('Estimated cost cannot be negative.');
      return;
    }

    const plan: TreatmentPlan = {
      id: `tr-${Date.now()}`,
      name: name.trim(),
      type,
      ageValue: Math.round(ageNum),
      ageUnit,
      notes: notes.trim(),
      estimatedCost: Math.round(estCostNum),
      completed: false,
      actualDateAdministered: null,
      actualCost: null,
      createdAt: new Date().toISOString(),
    };

    onSaveTreatments([...operation.treatments, plan]);
    setName('');
    setAgeValue('');
    setEstimatedCost('');
    setNotes('');
  }

  function startCompletion(plan: TreatmentPlan, dueDate: string) {
    const isEarly = Boolean(dueDate && today < dueDate);
    setCompletingPlan({ plan, dueDate, isEarly });
    setActualDate(today);
    setActualCost(String(plan.estimatedCost || 0));
  }

  function confirmCompletion(e: React.FormEvent) {
    e.preventDefault();
    if (!completingPlan) return;
    const costNum = Math.max(0, Math.round(Number(actualCost) || 0));
    const dateVal = actualDate && actualDate <= today ? actualDate : today;

    const updated = operation.treatments.map((t) =>
      t.id === completingPlan.plan.id
        ? {
            ...t,
            completed: true,
            actualDateAdministered: dateVal,
            actualCost: costNum,
          }
        : t
    );
    onSaveTreatments(updated);
    setCompletingPlan(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Treatment Scheduling
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Schedule vaccinations and medications by flock age with automatic due-date calculation.
        </p>
      </div>

      {!arrivalDate && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Flock arrival date required</p>
              <p className="mt-0.5 text-xs">
                Treatment scheduling is disabled until you record your flock&apos;s arrival date.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('flock')}
            className="h-9 rounded-lg bg-amber-600 px-3.5 text-xs font-semibold text-white hover:bg-amber-700 whitespace-nowrap"
          >
            Set Arrival Date
          </button>
        </div>
      )}

      {arrivalDate && alertTreatments.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">
              {alertTreatments.length} treatment{alertTreatments.length > 1 ? 's' : ''} due within 3 days or overdue
            </p>
            <p className="mt-0.5 text-xs">
              {alertTreatments
                .map((a) => `${a.plan.name} (Due ${a.dueDate})`)
                .join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Completion Confirmation Panel */}
      {completingPlan && (
        <form
          onSubmit={confirmCompletion}
          className="space-y-4 rounded-xl border border-emerald-300 bg-emerald-50 p-5 dark:border-emerald-800 dark:bg-emerald-950/40"
        >
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Mark &ldquo;{completingPlan.plan.name}&rdquo; as Administered
            </h2>
            {completingPlan.isEarly && (
              <p className="mt-1 text-xs font-medium text-amber-800 dark:text-amber-300">
                Early administration confirmation: Scheduled due date is {completingPlan.dueDate}.
                Confirm below to mark it completed ahead of schedule.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Actual Date Administered
              </label>
              <input
                type="date"
                max={today}
                value={actualDate}
                onChange={(e) => setActualDate(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Actual Cost ({currency})
              </label>
              <input
                type="number"
                min={0}
                value={actualCost}
                onChange={(e) => setActualCost(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="h-9 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
            >
              {completingPlan.isEarly ? 'Confirm Early Completion' : 'Save Completion'}
            </button>
            <button
              type="button"
              onClick={() => setCompletingPlan(null)}
              className="h-9 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Create Treatment Plan */}
        <form
          onSubmit={handleCreatePlan}
          className="space-y-4 self-start rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Create Treatment Plan
          </h2>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Treatment / Vaccine Name
            </label>
            <input
              type="text"
              disabled={!arrivalDate}
              placeholder="e.g. Newcastle Disease Vaccine"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(['vaccination', 'medication'] as const).map((t) => (
              <button
                key={t}
                type="button"
                disabled={!arrivalDate}
                onClick={() => setType(t)}
                className={`h-9 rounded-lg border text-xs font-medium capitalize transition-colors disabled:opacity-50 ${
                  type === t
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Flock Age
              </label>
              <input
                type="number"
                min={0}
                disabled={!arrivalDate}
                placeholder="e.g. 14"
                value={ageValue}
                onChange={(e) => setAgeValue(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Unit
              </label>
              <select
                disabled={!arrivalDate}
                value={ageUnit}
                onChange={(e) => setAgeUnit(e.target.value as AgeUnit)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="days">Days</option>
                <option value="weeks">Weeks</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Estimated Cost ({currency})
            </label>
            <input
              type="number"
              min={0}
              disabled={!arrivalDate}
              placeholder="e.g. 2500"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Administration Notes
            </label>
            <input
              type="text"
              disabled={!arrivalDate}
              placeholder="Drinking water, eye drop, or wing web"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={!arrivalDate}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Treatment Plan</span>
          </button>
        </form>

        {/* Upcoming & Completed Schedules */}
        <div className="space-y-6 lg:col-span-8">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Treatments
              </h2>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcoming.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No pending treatments scheduled.
                </div>
              ) : (
                upcoming.map(({ plan, dueDate, daysUntil }) => {
                  const isOverdue = daysUntil !== null && daysUntil < 0;
                  const isSoon = daysUntil !== null && daysUntil >= 0 && daysUntil <= 3;
                  return (
                    <div
                      key={plan.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {plan.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {plan.type === 'vaccination' ? 'Vaccination' : 'Medication'} · Age{' '}
                          {plan.ageValue} {plan.ageUnit} · Est.{' '}
                          {formatCurrency(plan.estimatedCost, currency)}
                        </p>
                        {plan.notes && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {plan.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-right">
                          <div className="font-mono text-xs font-medium text-slate-800 tabular-nums dark:text-slate-200">
                            Due {dueDate || '—'}
                          </div>
                          <div
                            className={`text-xs font-medium ${
                              isOverdue
                                ? 'text-red-600 dark:text-red-400'
                                : isSoon
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {daysUntil === null
                              ? 'Pending arrival date'
                              : isOverdue
                                ? `Overdue by ${Math.abs(daysUntil)}d`
                                : daysUntil === 0
                                  ? 'Due today'
                                  : `In ${daysUntil} days`}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => startCompletion(plan, dueDate)}
                          className="h-9 rounded-lg border border-emerald-600 px-3 text-xs font-medium text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500 dark:text-emerald-300 dark:hover:bg-emerald-950/40 whitespace-nowrap"
                        >
                          Mark Completed
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Treatment History
              </h2>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {completed.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Completed vaccinations and treatments will appear here.
                </div>
              ) : (
                completed.map(({ plan, dueDate }) => (
                  <div
                    key={plan.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {plan.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Scheduled {dueDate || `${plan.ageValue} ${plan.ageUnit}`} · Administered{' '}
                          {plan.actualDateAdministered}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-medium text-slate-700 tabular-nums dark:text-slate-300">
                      {formatCurrency(plan.actualCost ?? plan.estimatedCost, currency)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
