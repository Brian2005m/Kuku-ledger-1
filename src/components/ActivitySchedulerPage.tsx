import {
  Calendar,
  CheckCircle2,
  Circle,
  List,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { ActivityItem, OperationData } from '../types';
import { getTodayISO } from '../utils/farmCalculations';

interface ActivitySchedulerPageProps {
  operation: OperationData;
  onSaveActivities: (activities: ActivityItem[]) => void;
}

export function ActivitySchedulerPage({
  operation,
  onSaveActivities,
}: ActivitySchedulerPageProps) {
  const today = getTodayISO();
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('08:00');
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return [...operation.activities]
      .filter((a) => {
        if (statusFilter === 'pending' && a.completed) return false;
        if (statusFilter === 'completed' && !a.completed) return false;
        if (startDate && a.date < startDate) return false;
        if (endDate && a.date > endDate) return false;
        return true;
      })
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }, [operation.activities, statusFilter, startDate, endDate]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, ActivityItem[]>();
    for (const item of filtered) {
      const list = map.get(item.date) || [];
      list.push(item);
      map.set(item.date, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setDate(today);
    setTime('08:00');
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Please enter an activity title.');
      return;
    }
    if (!date) {
      setError('Please select a scheduled date.');
      return;
    }

    if (editingId) {
      const updated = operation.activities.map((a) =>
        a.id === editingId
          ? { ...a, title: title.trim(), description: description.trim(), date, time }
          : a
      );
      onSaveActivities(updated);
      resetForm();
      return;
    }

    const newItem: ActivityItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      description: description.trim(),
      date,
      time,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    onSaveActivities([newItem, ...operation.activities]);
    resetForm();
  }

  function handleEdit(item: ActivityItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setDate(item.date);
    setTime(item.time || '08:00');
    setError(null);
  }

  function toggleCompleted(id: string) {
    const updated = operation.activities.map((a) =>
      a.id === id ? { ...a, completed: !a.completed } : a
    );
    onSaveActivities(updated);
  }

  function handleDelete(id: string) {
    const updated = operation.activities.filter((a) => a.id !== id);
    onSaveActivities(updated);
    if (editingId === id) {
      resetForm();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Activity Scheduler
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Plan daily coop maintenance, feed deliveries, and biosecurity tasks.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'list'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>List View</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'calendar'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Date Grid</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Create / Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 self-start rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {editingId ? 'Edit Scheduled Activity' : 'Schedule New Activity'}
          </h2>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          )}

          <div>
            <label
              htmlFor="act-title"
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Activity Title
            </label>
            <input
              id="act-title"
              type="text"
              placeholder="e.g. Clean coops"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="act-date"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Date
              </label>
              <input
                id="act-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="act-time"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Time
              </label>
              <input
                id="act-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="act-desc"
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Description / Notes
            </label>
            <textarea
              id="act-desc"
              rows={3}
              placeholder="House location, materials, or staff assigned"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>{editingId ? 'Save Changes' : 'Add Activity'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="h-10 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Activities List / Date Grid */}
        <div className="space-y-4 lg:col-span-8">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(['all', 'pending', 'completed'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`h-8 rounded-md px-3 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="date"
                aria-label="Filter from date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                aria-label="Filter to date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              No scheduled activities match the current filter.
            </div>
          ) : viewMode === 'list' ? (
            <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 px-5 py-4 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCompleted(item.id)}
                      aria-label={item.completed ? 'Mark as pending' : 'Mark as completed'}
                      className="mt-0.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400"
                    >
                      {item.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          item.completed
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {item.description}
                        </p>
                      )}
                      <div className="mt-1.5 flex items-center gap-2 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        <span>{item.date}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.time || 'Anytime'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.completed ? 'Completed' : 'Pending'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      aria-label="Edit activity"
                      className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label="Delete activity"
                      className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {groupedByDate.map(([dateKey, items]) => (
                <div
                  key={dateKey}
                  className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                      {dateKey}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {items.length} task{items.length > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {items.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => toggleCompleted(item.id)}
                          className="flex items-start gap-2 text-left"
                        >
                          {item.completed ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          ) : (
                            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <span
                            className={
                              item.completed
                                ? 'text-slate-400 line-through'
                                : 'font-medium text-slate-800 dark:text-slate-200'
                            }
                          >
                            {item.title}
                          </span>
                        </button>
                        <span className="font-mono text-slate-500 tabular-nums shrink-0">
                          {item.time || '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
