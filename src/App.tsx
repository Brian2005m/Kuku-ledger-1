import { useCallback, useState } from 'react';
import { ActivitySchedulerPage } from './components/ActivitySchedulerPage';
import { AuthPage } from './components/AuthPage';
import { DashboardHome } from './components/DashboardHome';
import { DashboardShell } from './components/DashboardShell';
import { FarmProfilePage } from './components/FarmProfilePage';
import { FeedManagementPage } from './components/FeedManagementPage';
import { FinancialTrackingPage } from './components/FinancialTrackingPage';
import { FlockManagementPage } from './components/FlockManagementPage';
import { ProductionTrackingPage } from './components/ProductionTrackingPage';
import { SalesManagementPage } from './components/SalesManagementPage';
import { TreatmentSchedulingPage } from './components/TreatmentSchedulingPage';
import type {
  AuthResponse,
  FarmDatabase,
  FarmingType,
  NavSection,
  OperationData,
  UserAccount,
} from './types';

export default function App() {
  // In-memory session token & user state (no localStorage/sessionStorage token persistence)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [farmData, setFarmData] = useState<FarmDatabase | null>(null);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'error'>('idle');

  const persistFarmData = useCallback(
    async (nextFarm: FarmDatabase) => {
      setFarmData(nextFarm);
      if (!authToken) return;
      setSavingState('saving');
      try {
        const res = await fetch('/api/farm', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(nextFarm),
        });
        if (!res.ok) {
          setSavingState('error');
          return;
        }
        const data = (await res.json()) as { farmData?: FarmDatabase; user?: UserAccount };
        if (data.user) setUser(data.user);
        setSavingState('idle');
      } catch {
        setSavingState('error');
      }
    },
    [authToken]
  );

  function handleAuthenticated(auth: AuthResponse) {
    setAuthToken(auth.token);
    setUser(auth.user);
    setFarmData(auth.farmData);
    setActiveSection('dashboard');
    setSavingState('idle');
  }

  async function handleSignOut() {
    if (authToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Ignore network errors during sign out
      }
    }
    setAuthToken(null);
    setUser(null);
    setFarmData(null);
    setActiveSection('dashboard');
  }

  if (!authToken || !user || !farmData) {
    return <AuthPage initialMode="signup" onAuthenticated={handleAuthenticated} />;
  }

  const activeOpKey = farmData.activeOperation;
  const activeOp = farmData.operations[activeOpKey];

  function updateActiveOperation(updater: (prev: OperationData) => OperationData) {
    if (!farmData) return;
    const nextOp = updater(farmData.operations[activeOpKey]);
    const nextFarm: FarmDatabase = {
      ...farmData,
      operations: {
        ...farmData.operations,
        [activeOpKey]: nextOp,
      },
    };
    void persistFarmData(nextFarm);
  }

  function handleSelectOperation(op: FarmingType) {
    if (!farmData) return;
    void persistFarmData({
      ...farmData,
      activeOperation: op,
    });
  }

  return (
    <DashboardShell
      user={user}
      activeOperation={activeOpKey}
      activeSection={activeSection}
      savingState={savingState}
      onSelectOperation={handleSelectOperation}
      onSelectSection={setActiveSection}
      onSignOut={() => void handleSignOut()}
    >
      {activeSection === 'dashboard' && (
        <DashboardHome operation={activeOp} onNavigate={setActiveSection} />
      )}

      {activeSection === 'profile' && (
        <FarmProfilePage
          operation={activeOp}
          onUpdateProfile={(profile) =>
            updateActiveOperation((prev) => ({ ...prev, profile }))
          }
        />
      )}

      {activeSection === 'activities' && (
        <ActivitySchedulerPage
          operation={activeOp}
          onSaveActivities={(activities) =>
            updateActiveOperation((prev) => ({ ...prev, activities }))
          }
        />
      )}

      {activeSection === 'flock' && (
        <FlockManagementPage
          operation={activeOp}
          onUpdateFlock={(flock) =>
            updateActiveOperation((prev) => ({ ...prev, flock }))
          }
          onResetFlockWithDependents={() =>
            updateActiveOperation((prev) => ({
              ...prev,
              flock: {
                flockName: 'New Flock Batch',
                initialCount: 0,
                arrivalDate: '',
                events: [],
              },
            }))
          }
        />
      )}

      {activeSection === 'production' && (
        <ProductionTrackingPage
          operation={activeOp}
          onUpdateEggs={(dailyEggQuota, eggRecords) =>
            updateActiveOperation((prev) => ({ ...prev, dailyEggQuota, eggRecords }))
          }
          onUpdateWeights={(targetWeightGrams, weightRecords) =>
            updateActiveOperation((prev) => ({ ...prev, targetWeightGrams, weightRecords }))
          }
        />
      )}

      {activeSection === 'sales' && (
        <SalesManagementPage
          operation={activeOp}
          onSaveSales={(sales) => updateActiveOperation((prev) => ({ ...prev, sales }))}
        />
      )}

      {activeSection === 'feed' && (
        <FeedManagementPage
          operation={activeOp}
          onSaveFeed={(feedPurchases, feedConsumptions) =>
            updateActiveOperation((prev) => ({ ...prev, feedPurchases, feedConsumptions }))
          }
        />
      )}

      {activeSection === 'treatments' && (
        <TreatmentSchedulingPage
          operation={activeOp}
          onSaveTreatments={(treatments) =>
            updateActiveOperation((prev) => ({ ...prev, treatments }))
          }
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === 'financials' && (
        <FinancialTrackingPage
          operation={activeOp}
          onSaveFinancials={(financialEntries) =>
            updateActiveOperation((prev) => ({ ...prev, financialEntries }))
          }
        />
      )}
    </DashboardShell>
  );
}
