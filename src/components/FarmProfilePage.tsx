import { Check, Save } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { FarmProfile, OperationData } from '../types';
import { OPERATION_META } from '../utils/farmCalculations';

interface FarmProfilePageProps {
  operation: OperationData;
  onUpdateProfile: (profile: FarmProfile) => void;
}

const CURRENCIES = ['KES', 'UGX', 'TZS', 'USD'];

export function FarmProfilePage({ operation, onUpdateProfile }: FarmProfilePageProps) {
  const [form, setForm] = useState<FarmProfile>(operation.profile);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setForm(operation.profile);
    setSavedBanner(false);
  }, [operation.farmingType, operation.profile]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onUpdateProfile({
      ...form,
      farmName: form.farmName.trim(),
      location: form.location.trim(),
      farmSize: form.farmSize.trim(),
      contactPhone: form.contactPhone.trim(),
      contactEmail: form.contactEmail.trim(),
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Farm Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage operational details and contact records for {OPERATION_META[operation.farmingType].label}.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-farmname"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Farm Name
            </label>
            <input
              id="profile-farmname"
              type="text"
              required
              value={form.farmName}
              onChange={(e) => setForm({ ...form, farmName: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="profile-location"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Location
            </label>
            <input
              id="profile-location"
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-size"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Farm Size &amp; Housing
            </label>
            <input
              id="profile-size"
              type="text"
              placeholder="e.g. 3.5 Acres · 2 Layer Houses"
              value={form.farmSize}
              onChange={(e) => setForm({ ...form, farmSize: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="profile-established"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Establishment Date
            </label>
            <input
              id="profile-established"
              type="date"
              value={form.establishmentDate}
              onChange={(e) => setForm({ ...form, establishmentDate: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 font-mono text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="profile-phone"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Contact Phone
            </label>
            <input
              id="profile-phone"
              type="tel"
              placeholder="+254 712 348 920"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 font-mono text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Contact Email
            </label>
            <input
              id="profile-email"
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="profile-currency"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Ledger Currency
            </label>
            <select
              id="profile-currency"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5 dark:border-slate-800">
          {savedBanner ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="h-4 w-4" />
              Farm profile saved
            </span>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Changes sync immediately to your account ledger.
            </span>
          )}

          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
          >
            <Save className="h-4 w-4" />
            <span>Save Profile</span>
          </button>
        </div>
      </form>
    </div>
  );
}
