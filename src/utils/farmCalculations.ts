import type {
  FarmingType,
  FlockState,
  OperationData,
  TreatmentPlan,
} from '../types';

export const OPERATION_META: Record<
  FarmingType,
  {
    label: string;
    shortLabel: string;
    subtitle: string;
    imagePath: string;
    imageAlt: string;
    defaultUnitLabel: string;
  }
> = {
  layers: {
    label: 'Layers (Egg Production)',
    shortLabel: 'Layers',
    subtitle: 'Commercial egg laying flocks, daily crate yields, and hen-day lay rate.',
    imagePath: '/assets/aistudio/poultry_layers_coop_1796504555977_b9c735e0.jpg',
    imageAlt: 'Commercial layer hens inside a well-lit ventilated poultry house with nesting boxes',
    defaultUnitLabel: 'Egg Crates',
  },
  kienyeji: {
    label: 'Improved Kienyeji',
    shortLabel: 'Kienyeji',
    subtitle: 'Dual-purpose free-range flocks tracking yellow-yolk eggs and mature cockerel sales.',
    imagePath: '/assets/aistudio/poultry_kienyeji_freerange_1796504555833_2f4d4ee1.jpg',
    imageAlt: 'Free-range Improved Kienyeji chickens foraging on green pasture near a wooden coop',
    defaultUnitLabel: 'Eggs & Birds',
  },
  broiler: {
    label: 'Broilers (Meat Production)',
    shortLabel: 'Broiler',
    subtitle: 'Fast-cycle meat flocks tracking weekly body weights, FCR, and harvest readiness.',
    imagePath: '/assets/aistudio/poultry_broiler_house_1796504555916_e9646cd8.jpg',
    imageAlt: 'White Cobb 500 broiler chickens in a deep-litter poultry house with hanging feeders',
    defaultUnitLabel: 'Live / Dressed Birds',
  },
};

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  if (!baseISO) return '';
  const parts = baseISO.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  if (!fromISO || !toISO) return 0;
  const a = fromISO.split('-').map(Number);
  const b = toISO.split('-').map(Number);
  if (a.length !== 3 || b.length !== 3) return 0;
  const utcA = Date.UTC(a[0], a[1] - 1, a[2]);
  const utcB = Date.UTC(b[0], b[1] - 1, b[2]);
  return Math.floor((utcB - utcA) / (1000 * 60 * 60 * 24));
}

export function formatCurrency(amount: number, currency = 'KES'): string {
  const formatted = new Intl.NumberFormat('en-KE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${currency} ${formatted}`;
}

export function computeFlockCount(flock: FlockState): number {
  const nonArrivalDelta = flock.events.reduce((acc, ev) => {
    if (ev.type === 'arrival') return acc;
    if (ev.type === 'addition') return acc + ev.quantity;
    if (ev.type === 'removal' || ev.type === 'mortality') return acc - ev.quantity;
    return acc;
  }, 0);
  return Math.max(0, flock.initialCount + nonArrivalDelta);
}

export function computeFlockAge(arrivalDate: string, referenceISO = getTodayISO()): {
  days: number;
  weeks: number;
  remainderDays: number;
} {
  if (!arrivalDate) {
    return { days: 0, weeks: 0, remainderDays: 0 };
  }
  const days = Math.max(0, diffDaysISO(arrivalDate, referenceISO));
  return {
    days,
    weeks: Math.floor(days / 7),
    remainderDays: days % 7,
  };
}

export function computeTreatmentDueDate(arrivalDate: string, plan: TreatmentPlan): string {
  if (!arrivalDate) return '';
  const ageInDays = plan.ageUnit === 'weeks' ? plan.ageValue * 7 : plan.ageValue;
  return addDaysISO(arrivalDate, ageInDays);
}

export function computeFeedMetrics(op: OperationData) {
  const totalPurchasedKg = op.feedPurchases.reduce((sum, p) => sum + p.quantityKg, 0);
  const totalConsumedKg = op.feedConsumptions.reduce((sum, c) => sum + c.quantityKg, 0);
  const currentInventoryKg = totalPurchasedKg - totalConsumedKg;

  // Average daily consumption across recorded consumption days (up to last 14 entries)
  const byDate = new Map<string, number>();
  for (const c of op.feedConsumptions) {
    byDate.set(c.date, (byDate.get(c.date) || 0) + c.quantityKg);
  }
  const dailyTotals = Array.from(byDate.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 14)
    .map(([, kg]) => kg);

  const avgDailyKg =
    dailyTotals.length > 0
      ? dailyTotals.reduce((a, b) => a + b, 0) / dailyTotals.length
      : 0;

  const daysRemaining =
    avgDailyKg > 0 ? Math.max(0, currentInventoryKg / avgDailyKg) : currentInventoryKg > 0 ? 99 : 0;

  const currentFlock = computeFlockCount(op.flock);
  const gramsPerBirdPerDay =
    currentFlock > 0 && avgDailyKg > 0 ? (avgDailyKg * 1000) / currentFlock : 0;

  const isLowInventory =
    currentInventoryKg < 0 || (avgDailyKg > 0 && daysRemaining < 7);

  return {
    totalPurchasedKg,
    totalConsumedKg,
    currentInventoryKg,
    avgDailyKg,
    daysRemaining,
    gramsPerBirdPerDay,
    isLowInventory,
    isNegative: currentInventoryKg < 0,
  };
}

export function computeDayFinancials(op: OperationData, dateISO: string) {
  const crateSalesRevenue = op.sales
    .filter((s) => s.date === dateISO)
    .reduce((sum, s) => sum + s.totalAmount, 0);

  const otherRevenue = op.financialEntries
    .filter((f) => f.date === dateISO && f.kind === 'revenue')
    .reduce((sum, f) => sum + f.amount, 0);

  const feedCosts = op.feedPurchases
    .filter((p) => p.date === dateISO)
    .reduce((sum, p) => sum + p.totalCost, 0);

  const treatmentCosts = op.treatments
    .filter((t) => t.completed && t.actualDateAdministered === dateISO)
    .reduce((sum, t) => sum + (t.actualCost ?? t.estimatedCost ?? 0), 0);

  const otherExpenses = op.financialEntries
    .filter((f) => f.date === dateISO && f.kind === 'expense')
    .reduce((sum, f) => sum + f.amount, 0);

  const totalRevenue = crateSalesRevenue + otherRevenue;
  const totalExpenses = feedCosts + treatmentCosts + otherExpenses;
  const netProfit = totalRevenue - totalExpenses;

  return {
    crateSalesRevenue,
    otherRevenue,
    feedCosts,
    treatmentCosts,
    otherExpenses,
    totalRevenue,
    totalExpenses,
    netProfit,
  };
}

export function computeRangeFinancials(op: OperationData, startISO: string, endISO: string) {
  const inRange = (d: string) => (!startISO || d >= startISO) && (!endISO || d <= endISO);

  const crateSalesRevenue = op.sales
    .filter((s) => inRange(s.date))
    .reduce((sum, s) => sum + s.totalAmount, 0);

  const otherRevenue = op.financialEntries
    .filter((f) => f.kind === 'revenue' && inRange(f.date))
    .reduce((sum, f) => sum + f.amount, 0);

  const feedCosts = op.feedPurchases
    .filter((p) => inRange(p.date))
    .reduce((sum, p) => sum + p.totalCost, 0);

  const treatmentCosts = op.treatments
    .filter((t) => t.completed && t.actualDateAdministered && inRange(t.actualDateAdministered))
    .reduce((sum, t) => sum + (t.actualCost ?? t.estimatedCost ?? 0), 0);

  const otherExpensesByCat: Record<string, number> = {
    feed: feedCosts,
    medication: treatmentCosts,
    labor: 0,
    utilities: 0,
    other: 0,
  };

  let otherExpenseTotal = 0;
  for (const f of op.financialEntries) {
    if (f.kind === 'expense' && inRange(f.date)) {
      otherExpenseTotal += f.amount;
      const cat = f.categoryOrSource.toLowerCase();
      if (cat in otherExpensesByCat) {
        otherExpensesByCat[cat] += f.amount;
      } else {
        otherExpensesByCat.other += f.amount;
      }
    }
  }

  const totalRevenue = crateSalesRevenue + otherRevenue;
  const totalExpenses = feedCosts + treatmentCosts + otherExpenseTotal;
  const netProfit = totalRevenue - totalExpenses;

  return {
    crateSalesRevenue,
    otherRevenue,
    feedCosts,
    treatmentCosts,
    otherExpenseTotal,
    totalRevenue,
    totalExpenses,
    netProfit,
    expenseByCategory: otherExpensesByCat,
  };
}
