import {
  Building2,
  CalendarClock,
  Egg,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Scale,
  Sprout,
  Syringe,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import type { FarmingType, NavSection, UserAccount } from '../types';
import { OPERATION_META } from '../utils/farmCalculations';
import { ThemeToggle } from './ThemeToggle';

interface DashboardShellProps {
  user: UserAccount;
  activeOperation: FarmingType;
  activeSection: NavSection;
  savingState: 'idle' | 'saving' | 'error';
  onSelectOperation: (op: FarmingType) => void;
  onSelectSection: (section: NavSection) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const OPERATIONS: FarmingType[] = ['layers', 'kienyeji', 'broiler'];

export function DashboardShell({
  user,
  activeOperation,
  activeSection,
  savingState,
  onSelectOperation,
  onSelectSection,
  onSignOut,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard Home', icon: LayoutDashboard },
    { id: 'flock', label: 'Flock Management', icon: Users },
    {
      id: 'production',
      label: activeOperation === 'broiler' ? 'Weight & Growth' : 'Egg Production',
      icon: activeOperation === 'broiler' ? Scale : Egg,
    },
    { id: 'sales', label: 'Sales Management', icon: TrendingUp },
    { id: 'feed', label: 'Feed Management', icon: Package },
    { id: 'treatments', label: 'Treatments', icon: Syringe },
    { id: 'activities', label: 'Activity Scheduler', icon: CalendarClock },
    { id: 'financials', label: 'Financial Tracking', icon: Wallet },
    { id: 'profile', label: 'Farm Profile', icon: Building2 },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeSection)?.label ?? 'Dashboard';

  function handleNavClick(id: NavSection) {
    onSelectSection(id);
    setMobileMenuOpen(false);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900">
      <div>
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white shrink-0">
            <Sprout className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Kuku Ledger
          </span>
        </div>

        {/* Poultry Operation Switcher */}
        <div className="border-b border-slate-200 p-4 dark:border-slate-800">
          <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Operation Track
          </p>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
            {OPERATIONS.map((op) => {
              const selected = activeOperation === op;
              return (
                <button
                  key={op}
                  type="button"
                  onClick={() => onSelectOperation(op)}
                  className={`h-8 rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {OPERATION_META[op].shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary navigation" className="space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* User Account Footer */}
      <div className="border-t border-slate-200 p-4 dark:border-slate-800">
        <div className="mb-3 min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
            {user.fullName}
          </p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3.5 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-500 dark:text-slate-400 sm:inline whitespace-nowrap">
                {OPERATION_META[activeOperation].shortLabel}
              </span>
              <span className="hidden text-slate-400 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-slate-900 dark:text-white">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {savingState === 'saving' && (
              <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Saving...
              </span>
            )}
            {savingState === 'error' && (
              <span className="text-xs text-red-600 dark:text-red-400 whitespace-nowrap">
                Sync error
              </span>
            )}
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
