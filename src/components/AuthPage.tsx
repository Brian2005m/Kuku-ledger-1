import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Sprout,
} from 'lucide-react';
import React, { useState } from 'react';
import type { AuthResponse, FarmingType } from '../types';
import { OPERATION_META } from '../utils/farmCalculations';
import { ThemeToggle } from './ThemeToggle';

interface AuthPageProps {
  initialMode?: 'signup' | 'signin';
  onAuthenticated: (auth: AuthResponse) => void;
}

const CURRENCIES = ['KES', 'UGX', 'TZS', 'USD'] as const;
const OPERATIONS: FarmingType[] = ['layers', 'kienyeji', 'broiler'];

export function AuthPage({ initialMode = 'signup', onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>(initialMode);
  const [primaryOperation, setPrimaryOperation] = useState<FarmingType>('layers');

  // Sign up fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [farmName, setFarmName] = useState('');
  const [location, setLocation] = useState('');
  const [currency, setCurrency] = useState<string>('KES');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [includeSampleData, setIncludeSampleData] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  // Sign in fields
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});

  const activeMeta = OPERATION_META[primaryOperation];
  const passwordLongEnough = password.length >= 8;
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  async function handleSignUpSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (farmName.trim().length < 2) {
      setError('Please enter your poultry farm name.');
      return;
    }
    if (!passwordLongEnough) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (!passwordsMatch) {
      setError('Password confirmation does not match.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please confirm the operational account acknowledgment to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          farmName: farmName.trim(),
          location: location.trim(),
          currency,
          primaryOperation,
          password,
          includeSampleData,
          acceptedTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to create account. Please check your entries.');
        return;
      }
      onAuthenticated(data as AuthResponse);
    } catch {
      setError('Network error while creating your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignInSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!signInEmail.trim() || !signInPassword) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: signInEmail.trim(),
          password: signInPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid email or password.');
        return;
      }
      onAuthenticated(data as AuthResponse);
    } catch {
      setError('Network error while signing in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto grid min-h-screen max-w-[1440px] grid-cols-1 items-stretch lg:grid-cols-12">
        {/* Left Visual & Operational Overview Panel */}
        <aside className="relative flex flex-col justify-between overflow-hidden bg-slate-900 text-white lg:col-span-5 xl:col-span-6">
          {!imgErrorMap[primaryOperation] ? (
            <img
              src={activeMeta.imagePath}
              alt={activeMeta.imageAlt}
              referrerPolicy="no-referrer"
              onError={() =>
                setImgErrorMap((prev) => ({ ...prev, [primaryOperation]: true }))
              }
              className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950" />
          )}

          {/* Measured Contrast Scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-slate-950/40"
          />

          <div className="relative z-10 flex items-center justify-between p-6 sm:p-10">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <Sprout className="h-5 w-5" />
              </div>
              <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap">
                Kuku Ledger
              </span>
            </div>
            <span className="text-xs font-medium text-slate-200/90 whitespace-nowrap">
              {activeMeta.shortLabel} Track
            </span>
          </div>

          <div className="relative z-10 mt-12 space-y-6 p-6 sm:p-10 lg:mt-0">
            <div className="space-y-3">
              <p className="text-xs font-medium text-emerald-300">
                Poultry Operations &amp; Farm Ledger
              </p>
              <h1
                className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Daily flock control from brooder arrival to crate dispatch.
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-slate-200 sm:text-base">
                {activeMeta.subtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-white/15 pt-6 sm:grid-cols-3">
              <div>
                <p className="font-mono text-lg font-semibold text-white tabular-nums">
                  3 Tracks
                </p>
                <p className="mt-0.5 text-xs text-slate-300">
                  Layers · Kienyeji · Broiler
                </p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-white tabular-nums">
                  3-Day Lead
                </p>
                <p className="mt-0.5 text-xs text-slate-300">
                  Automatic vaccine alerts
                </p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-white tabular-nums">
                  7-Day Floor
                </p>
                <p className="mt-0.5 text-xs text-slate-300">
                  Feed stock &amp; net ledger
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Sign Up / Sign In Form Panel */}
        <main className="flex flex-col justify-between bg-white px-6 py-8 dark:bg-slate-950 sm:px-12 lg:col-span-7 lg:px-14 lg:py-10 xl:col-span-6">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`h-9 rounded-md px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'signup'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Sign Up
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => {
                  setMode('signin');
                  setError(null);
                }}
                className={`h-9 rounded-md px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'signin'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
            </div>

            <ThemeToggle />
          </div>

          {/* Form Body */}
          <div className="mx-auto my-8 w-full max-w-xl">
            {mode === 'signup' ? (
              <div>
                <div className="mb-6 space-y-1.5">
                  <h2
                    className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Create your farm account
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Set up your farm profile and choose your primary poultry operation to open your ledger.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSignUpSubmit} className="space-y-4" noValidate>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="signup-fullname"
                        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        Full name
                      </label>
                      <input
                        id="signup-fullname"
                        type="text"
                        required
                        autoComplete="name"
                        placeholder="e.g. Brian Wachira"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="signup-email"
                        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        Email address
                      </label>
                      <input
                        id="signup-email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="farmer@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                    <div className="sm:col-span-6">
                      <label
                        htmlFor="signup-farmname"
                        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        Farm name
                      </label>
                      <input
                        id="signup-farmname"
                        type="text"
                        required
                        placeholder="e.g. Greenridge Poultry Farm"
                        value={farmName}
                        onChange={(e) => setFarmName(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor="signup-location"
                        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        Location
                      </label>
                      <input
                        id="signup-location"
                        type="text"
                        placeholder="e.g. Limuru, Kiambu"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="signup-currency"
                        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        Currency
                      </label>
                      <select
                        id="signup-currency"
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {CURRENCIES.map((cur) => (
                          <option key={cur} value={cur}>
                            {cur}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Primary Operation Track */}
                  <div>
                    <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                      Primary poultry operation
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {OPERATIONS.map((op) => {
                        const meta = OPERATION_META[op];
                        const selected = primaryOperation === op;
                        return (
                          <button
                            key={op}
                            type="button"
                            onClick={() => setPrimaryOperation(op)}
                            className={`flex h-11 items-center justify-center rounded-lg border px-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                              selected
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                          >
                            {meta.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Password + Confirm */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="signup-password"
                        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="signup-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          placeholder="Minimum 8 characters"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="signup-confirm-password"
                        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                      >
                        Confirm password
                      </label>
                      <div className="relative">
                        <input
                          id="signup-confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          placeholder="Re-enter password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((v) => !v)}
                          aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
                          className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Inline Password Requirement Indicators */}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                    <span className={`inline-flex items-center gap-1.5 ${passwordLongEnough ? 'text-emerald-700 dark:text-emerald-400' : ''}`}>
                      <Check className="h-3.5 w-3.5" />
                      At least 8 characters
                    </span>
                    <span className={`inline-flex items-center gap-1.5 ${passwordsMatch ? 'text-emerald-700 dark:text-emerald-400' : ''}`}>
                      <Check className="h-3.5 w-3.5" />
                      Passwords match
                    </span>
                  </div>

                  {/* Starter Options */}
                  <div className="space-y-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
                    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={includeSampleData}
                        onChange={(e) => setIncludeSampleData(e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-900"
                      />
                      <span>
                        Pre-load sample flock, feed, and production records so I can explore right away
                      </span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-900"
                      />
                      <span>
                        I confirm this account will manage my farm operations and daily poultry records.
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-slate-950 whitespace-nowrap"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Creating Farm Account...</span>
                      </>
                    ) : (
                      <>
                        <span>Create Farm Account</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                    }}
                    className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                  >
                    Sign in to your farm
                  </button>
                </p>
              </div>
            ) : (
              <div>
                <div className="mb-6 space-y-1.5">
                  <h2
                    className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Sign in to Kuku Ledger
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Enter your registered email and password to open your farm dashboard.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSignInSubmit} className="space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="signin-email"
                      className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      Email address
                    </label>
                    <input
                      id="signin-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="farmer@example.com"
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signin-password"
                      className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="signin-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={signInPassword}
                        onChange={(e) => setSignInPassword(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-slate-950 whitespace-nowrap"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Signing In...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In to Dashboard</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
                  New to Kuku Ledger?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError(null);
                    }}
                    className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                  >
                    Create a farm account
                  </button>
                </p>
              </div>
            )}
          </div>

          <footer className="border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Kuku Ledger · Poultry Farm Management System
          </footer>
        </main>
      </div>
    </div>
  );
}
