export type FarmingType = 'layers' | 'kienyeji' | 'broiler';

export type NavSection =
  | 'dashboard'
  | 'profile'
  | 'activities'
  | 'flock'
  | 'production'
  | 'sales'
  | 'feed'
  | 'treatments'
  | 'financials';

export interface FarmProfile {
  farmName: string;
  location: string;
  farmSize: string;
  contactPhone: string;
  contactEmail: string;
  establishmentDate: string;
  currency: string;
}

export type FlockEventType = 'arrival' | 'addition' | 'removal' | 'mortality';

export interface FlockEvent {
  id: string;
  date: string;
  type: FlockEventType;
  quantity: number;
  reason: string;
  createdAt: string;
}

export interface FlockState {
  flockName: string;
  initialCount: number;
  arrivalDate: string;
  events: FlockEvent[];
}

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  completed: boolean;
  createdAt: string;
}

export interface EggRecord {
  id: string;
  date: string;
  quota: number;
  actualEggs: number;
  notes: string;
  createdAt: string;
}

export interface WeightRecord {
  id: string;
  date: string;
  sampleSize: number;
  avgWeightGrams: number;
  targetWeightGrams: number;
  notes: string;
  createdAt: string;
}

export interface SaleRecord {
  id: string;
  date: string;
  itemType?: string;
  cratesSold: number;
  pricePerCrate: number;
  totalAmount: number;
  buyer: string;
  notes: string;
  createdAt: string;
}

export interface FeedPurchase {
  id: string;
  date: string;
  feedType: string;
  quantityKg: number;
  totalCost: number;
  supplier: string;
  createdAt: string;
}

export interface FeedConsumption {
  id: string;
  date: string;
  feedType: string;
  quantityKg: number;
  notes: string;
  createdAt: string;
}

export type TreatmentType = 'vaccination' | 'medication';
export type AgeUnit = 'days' | 'weeks';

export interface TreatmentPlan {
  id: string;
  name: string;
  type: TreatmentType;
  ageValue: number;
  ageUnit: AgeUnit;
  notes: string;
  estimatedCost: number;
  completed: boolean;
  actualDateAdministered: string | null;
  actualCost: number | null;
  createdAt: string;
}

export type FinancialKind = 'revenue' | 'expense';
export type ExpenseCategory = 'feed' | 'medication' | 'labor' | 'utilities' | 'other';

export interface FinancialEntry {
  id: string;
  date: string;
  kind: FinancialKind;
  categoryOrSource: string;
  amount: number;
  description: string;
  createdAt: string;
}

export interface OperationData {
  farmingType: FarmingType;
  profile: FarmProfile;
  flock: FlockState;
  activities: ActivityItem[];
  dailyEggQuota: number;
  eggRecords: EggRecord[];
  targetWeightGrams?: number;
  weightRecords?: WeightRecord[];
  sales: SaleRecord[];
  feedPurchases: FeedPurchase[];
  feedConsumptions: FeedConsumption[];
  treatments: TreatmentPlan[];
  financialEntries: FinancialEntry[];
}

export interface FarmDatabase {
  activeOperation: FarmingType;
  operations: Record<FarmingType, OperationData>;
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  primaryOperation: FarmingType;
  farmName: string;
  location: string;
  currency: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: UserAccount;
  farmData: FarmDatabase;
}
