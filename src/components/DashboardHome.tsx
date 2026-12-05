import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Egg,
  Package,
  Scale,
  Syringe,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import type { NavSection, OperationData } from '../types';
import {
  addDaysISO,
  computeDayFinancials,
  computeFeedMetrics,
  computeFlockAge,
  computeFlockCount,
  computeTreatmentDueDate,
  diffDaysISO,
  formatCurrency,
  getTodayISO,
  OPERATION_META,
} from '../utils/farmCalculations';

interface DashboardHomeProps {
  operation: OperationData;
  onNavigate: (section: NavSection) => void;
}

export function DashboardHome({ operation, onNavigate }: DashboardHomeProps) {
  const today = getTodayISO();
  const next7Days = addDaysISO(today, 7);
  const currency = operation.profile.currency || 'KES';
  const meta = OPERATION_META[operation.farmingType];
  const [imgFailed, setImgFailed] = useState(false);

  const currentFlock = computeFlockCount(operation.flock);
  const flockAge = computeFlockAge(operation.flock.arrivalDate, today);

  const todayEggRecord = operation.eggRecords.find((r) => r.date === today);
  const latestEggRecord = [...operation.eggRecords].sort((a, b) => b.date.localeCompare(a.date))[0];
  const todayEggs = todayEggRecord?.actualEggs ?? 0;
  const quota = todayEggRecord?.quota ?? operation.dailyEggQuota;
  const eggRate = quota > 0 ? Math.round((todayEggs / quota) * 100) : 0;

  const latestWeight = [...(operation.weightRecords ?? [])].sort((a, b) =>
    b.date.localeCompare(a.date)
  )[0];

  const todayCratesSold = operation.sales
    .filter((s) => s.date === today)
    .reduce((sum, s) => sum + s.cratesSold, 0);
  const todaySalesRevenue = operation.sales
    .filter((s) => s.date === today)
    .reduce((sum, s) => sum + s.totalAmount, 0);

  const feed = computeFeedMetrics(operation);
  const financials = computeDayFinancials(operation, today);

  const upcomingActivities = operation.activities
    .filter((a) => !a.completed && a.date >= today && a.date <= next7Days)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const upcomingTreatments = operation.treatments
    .filter((t) => !t.completed)
    .map((t) => {
      const dueDate = computeTreatmentDueDate(operation.flock.arrivalDate, t);
      const daysUntil = dueDate ? diffDaysISO(today, dueDate) : null;
      return { plan: t, dueDate, daysUntil };
    })
    .sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'));

  const urgentTreatments = upcomingTreatments.filter(
    (t) => t.daysUntil !== null && t.daysUntil <= 3
  );

  return (
    <div className="space-y-6">
      {/* Operation Banner */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 lg:col-span-8">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{meta.shortLabel} Operation</span>
                <span aria-hidden="true">·</span>
                <span>{operation.profile.location || 'Location not set'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{today}</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {operation.profile.farmName || 'My Poultry Farm'}
              </h1>
              <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                {operation.flock.flockName} —{' '}
                {operation.flock.arrivalDate
                  ? `Flock age ${flockAge.days} days (${flockAge.weeks}w ${flockAge.remainderDays}d)`
                  : 'Set flock arrival date in Flock Management to enable treatment due dates.'}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('production')}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
              >
                {operation.farmingType === 'broiler' ? (
                  <>
                    <Scale className="h-4 w-4" />
                    <span>Log Bird Weight</span>
                  </>
                ) : (
                  <>
                    <Egg className="h-4 w-4" />
                    <span>Record Today&apos;s Eggs</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sales')}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                <TrendingUp className="h-4 w-4" />
                <span>Log Sale</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('feed')}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                <Package className="h-4 w-4" />
                <span>Log Feed</span>
              </button>
            </div>
          </div>

          <div className="relative min-h-[180px] bg-slate-900 lg:col-span-4">
            {!imgFailed ? (
              <img
                src={meta.imagePath}
                alt={meta.imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-950 to-slate-900 p-6 text-sm text-slate-300">
                {meta.label}
              </div>
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent lg:bg-gradient-to-l lg:from-transparent lg:to-slate-950/20"
            />
          </div>
        </div>
      </section>

      {/* Operational Alerts (Feed & 3-day Treatments) */}
      {(feed.isLowInventory || urgentTreatments.length > 0 || !operation.flock.arrivalDate) && (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {feed.isLowInventory && (
            <div className="flex items-start justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/40">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    {feed.isNegative
                      ? 'Feed inventory discrepancy detected'
                      : 'Low feed inventory warning'}
                  </p>
                  <p className="mt-0.5 text-xs text-amber-800 dark:text-amber-300">
                    {feed.isNegative
                      ? `Recorded consumption exceeds purchases by ${Math.abs(feed.currentInventoryKg).toFixed(1)} kg.`
                      : `${feed.currentInventoryKg.toFixed(1)} kg remaining (~${feed.daysRemaining.toFixed(1)} days at current rate, below 7-day buffer).`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('feed')}
                className="text-xs font-semibold text-amber-900 underline hover:no-underline dark:text-amber-200 whitespace-nowrap shrink-0"
              >
                Manage Feed
              </button>
            </div>
          )}

          {urgentTreatments.length > 0 && (
            <div className="flex items-start justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/40">
              <div className="flex items-start gap-3">
                <Syringe className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    {urgentTreatments.length} treatment{urgentTreatments.length > 1 ? 's' : ''} due within 3 days
                  </p>
                  <p className="mt-0.5 text-xs text-amber-800 dark:text-amber-300">
                    Next: {urgentTreatments[0].plan.name} ({urgentTreatments[0].dueDate})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('treatments')}
                className="text-xs font-semibold text-amber-900 underline hover:no-underline dark:text-amber-200 whitespace-nowrap shrink-0"
              >
                View Schedule
              </button>
            </div>
          )}
        </section>
      )}

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {/* Current Flock */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Current Flock</span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {currentFlock.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {operation.flock.arrivalDate
              ? `Age: ${flockAge.days}d (${flockAge.weeks} wks)`
              : 'Arrival date not set'}
          </p>
        </div>

        {/* Today's Production */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          {operation.farmingType === 'broiler' ? (
            <>
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Latest Avg Weight</span>
                <Scale className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
                {latestWeight ? `${latestWeight.avgWeightGrams.toLocaleString()} g` : 'No sample'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Harvest target: {(operation.targetWeightGrams ?? 2200).toLocaleString()} g
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Today&apos;s Eggs</span>
                <Egg className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
                {todayEggs} <span className="text-sm font-normal text-slate-400">/ {quota}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {todayEggRecord
                  ? `${eggRate}% of daily quota`
                  : latestEggRecord
                    ? `Last logged: ${latestEggRecord.actualEggs} (${latestEggRecord.date})`
                    : 'No production logged yet'}
              </p>
            </>
          )}
        </div>

        {/* Today's Sales */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Today&apos;s {meta.defaultUnitLabel} Sold</span>
            <TrendingUp className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {todayCratesSold.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Sales: {formatCurrency(todaySalesRevenue, currency)}
          </p>
        </div>

        {/* Feed Inventory */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Feed Inventory</span>
            <Package className="h-4 w-4 text-slate-400" />
          </div>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              feed.isNegative
                ? 'text-red-600 dark:text-red-400'
                : feed.isLowInventory
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-900 dark:text-white'
            }`}
          >
            {feed.currentInventoryKg.toFixed(0)} kg
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {feed.avgDailyKg > 0
              ? `~${feed.daysRemaining.toFixed(1)} days left (${feed.avgDailyKg.toFixed(1)} kg/day)`
              : 'Log daily feed to compute runway'}
          </p>
        </div>

        {/* Today's Net Profit */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Today&apos;s Net Profit</span>
            <Wallet className="h-4 w-4 text-slate-400" />
          </div>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              financials.netProfit >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatCurrency(financials.netProfit, currency)}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Rev {formatCurrency(financials.totalRevenue, currency)} · Exp{' '}
            {formatCurrency(financials.totalExpenses, currency)}
          </p>
        </div>
      </section>

      {/* Upcoming 7-Day Activities & Treatment Schedules */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Upcoming Activities */}
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Activities (Next 7 Days)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400 whitespace-nowrap shrink-0"
            >
              <span>Open Scheduler</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcomingActivities.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No pending activities scheduled for the next 7 days.
              </div>
            ) : (
              upcomingActivities.slice(0, 5).map((act) => (
                <div key={act.id} className="flex items-start justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {act.title}
                    </p>
                    {act.description && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                        {act.description}
                      </p>
                    )}
                  </div>
                  <div className="text-right font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400 whitespace-nowrap shrink-0">
                    <div>{act.date}</div>
                    <div>{act.time || '—'}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Treatments */}
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Syringe className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Treatment Schedules
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('treatments')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400 whitespace-nowrap shrink-0"
            >
              <span>Manage Treatments</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {!operation.flock.arrivalDate ? (
              <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Set a flock arrival date in Flock Management to compute vaccination due dates.
              </div>
            ) : upcomingTreatments.length === 0 ? (
              <div className="flex items-center justify-center gap-2 p-6 text-sm text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>All scheduled treatments are completed.</span>
              </div>
            ) : (
              upcomingTreatments.slice(0, 5).map(({ plan, dueDate, daysUntil }) => {
                const isOverdue = daysUntil !== null && daysUntil < 0;
                const isSoon = daysUntil !== null && daysUntil >= 0 && daysUntil <= 3;
                return (
                  <div key={plan.id} className="flex items-start justify-between gap-4 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {plan.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {plan.type === 'vaccination' ? 'Vaccination' : 'Medication'} · Target age{' '}
                        {plan.ageValue} {plan.ageUnit}
                      </p>
                    </div>
                    <div className="text-right whitespace-nowrap shrink-0">
                      <div className="font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                        {dueDate}
                      </div>
                      <div
                        className={`mt-0.5 text-xs font-medium ${
                          isOverdue
                            ? 'text-red-600 dark:text-red-400'
                            : isSoon
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isOverdue
                          ? `Overdue by ${Math.abs(daysUntil!)}d`
                          : daysUntil === 0
                            ? 'Due today'
                            : `In ${daysUntil}d`}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
