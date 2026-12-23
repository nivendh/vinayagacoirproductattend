import { useMemo, useState } from 'react';
import {
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Save,
  Search,
} from 'lucide-react';
import { AttendanceEntry, AttendanceStatus } from '../types';
import { STATUS_OPTIONS } from './StatusBadge';

interface AttendanceViewProps {
  date: string;
  entries: AttendanceEntry[];
  loading: boolean;
  saving: boolean;
  dirty: boolean;
  onDateChange: (date: string) => void;
  onUpdateEntry: (workerId: string, patch: Partial<AttendanceEntry>) => void;
  onMarkAllPresent: () => void;
  onSave: () => void;
  today: string;
}

const SHIFT_OPTIONS = ['Morning', 'General', 'Evening', 'Night'];

function shiftDate(iso: string, deltaDays: number) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

function calcPreviewHours(checkIn: string, checkOut: string, status: string) {
  if (status === 'Absent' || status === 'Leave' || !status) return null;
  if (!checkIn || !checkOut) {
    if (status === 'Half Day') return { hours: 4, ot: 0 };
    return { hours: 8, ot: 0 };
  }
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  const diff = outH * 60 + outM - (inH * 60 + inM);
  if (Number.isNaN(diff) || diff <= 0) return null;
  const hours = Math.round((diff / 60) * 10) / 10;
  const ot = Math.max(0, Math.round((hours - 8) * 10) / 10);
  return { hours, ot };
}

export function AttendanceView({
  date,
  entries,
  loading,
  saving,
  dirty,
  onDateChange,
  onUpdateEntry,
  onMarkAllPresent,
  onSave,
  today,
}: AttendanceViewProps) {
  const [search, setSearch] = useState('');
  const [shiftFilter, setShiftFilter] = useState('All');

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      const matchesShift =
        shiftFilter === 'All' || (e.shift || 'General') === shiftFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        e.workerName.toLowerCase().includes(q) ||
        e.workerId.toLowerCase().includes(q) ||
        e.role.toLowerCase().includes(q);
      return matchesShift && matchesQuery;
    });
  }, [entries, search, shiftFilter]);

  const markedCount = entries.filter((e) => e.status !== '').length;

  const handleStatusClick = (entry: AttendanceEntry, status: AttendanceStatus) => {
    const patch: Partial<AttendanceEntry> = { status };
    if (status === 'Absent' || status === 'Leave') {
      patch.checkIn = '';
      patch.checkOut = '';
    } else if (!entry.checkIn && !entry.checkOut) {
      patch.checkIn = status === 'Late' ? '09:30' : '09:00';
      patch.checkOut = status === 'Half Day' ? '13:00' : '17:00';
    }
    onUpdateEntry(entry.workerId, patch);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Mark Daily Attendance
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Saved automatically in browser storage ({markedCount}/
            {entries.length} marked)
          </p>
        </div>

        {/* Date Picker Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white shadow-sm">
            <button
              onClick={() => onDateChange(shiftDate(date, -1))}
              className="p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              title="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              value={date}
              onChange={(e) => e.target.value && onDateChange(e.target.value)}
              className="border-x border-slate-200 bg-transparent px-3 py-1.5 text-sm font-medium text-slate-800 focus:outline-none"
            />
            <button
              onClick={() => onDateChange(shiftDate(date, 1))}
              className="p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              title="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          {date !== today && (
            <button
              onClick={() => onDateChange(today)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search worker name or ID..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <select
            value={shiftFilter}
            onChange={(e) => setShiftFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Shifts</option>
            {SHIFT_OPTIONS.map((sh) => (
              <option key={sh} value={sh}>
                {sh} Shift
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onMarkAllPresent}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-800 transition hover:bg-emerald-100"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Present
          </button>
          <button
            onClick={onSave}
            disabled={saving || markedCount === 0}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm transition ${
              dirty
                ? 'bg-indigo-600 hover:bg-indigo-700'
                : 'bg-slate-800 hover:bg-slate-900'
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Save className="h-4 w-4" />
            {saving
              ? 'Saving...'
              : dirty
              ? 'Save to Spreadsheet *'
              : 'Save to Spreadsheet'}
          </button>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Worker</th>
                <th className="px-3 py-3">Shift</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Check In</th>
                <th className="px-3 py-3">Check Out</th>
                <th className="px-3 py-3">Hours / OT</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    Loading attendance sheet...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No matching active workers found.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => {
                  const timesDisabled =
                    entry.status === 'Absent' ||
                    entry.status === 'Leave' ||
                    entry.status === '';
                  const preview = calcPreviewHours(
                    entry.checkIn,
                    entry.checkOut,
                    entry.status
                  );

                  return (
                    <tr key={entry.workerId} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3.5 align-middle">
                        <div className="font-semibold text-slate-900">
                          {entry.workerName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {entry.workerId} · {entry.role || 'Staff'}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 align-middle">
                        <select
                          value={entry.shift || 'General'}
                          onChange={(e) =>
                            onUpdateEntry(entry.workerId, { shift: e.target.value })
                          }
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                        >
                          {SHIFT_OPTIONS.map((sh) => (
                            <option key={sh} value={sh}>
                              {sh}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-3 py-3.5 align-middle">
                        <div className="flex flex-wrap gap-1">
                          {STATUS_OPTIONS.map((opt) => {
                            const active = entry.status === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                title={opt.label}
                                onClick={() => handleStatusClick(entry, opt.value)}
                                className={`min-w-[34px] rounded-md border px-2 py-1 text-xs font-semibold transition ${
                                  active
                                    ? opt.activeClass
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                                }`}
                              >
                                {opt.short}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 align-middle">
                        <input
                          type="time"
                          disabled={timesDisabled}
                          value={entry.checkIn}
                          onChange={(e) =>
                            onUpdateEntry(entry.workerId, {
                              checkIn: e.target.value,
                            })
                          }
                          className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
                        />
                      </td>

                      <td className="px-3 py-3.5 align-middle">
                        <input
                          type="time"
                          disabled={timesDisabled}
                          value={entry.checkOut}
                          onChange={(e) =>
                            onUpdateEntry(entry.workerId, {
                              checkOut: e.target.value,
                            })
                          }
                          className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
                        />
                      </td>

                      <td className="px-3 py-3.5 align-middle text-xs font-medium text-slate-700">
                        {preview ? (
                          <div>
                            <span>{preview.hours}h</span>
                            {preview.ot > 0 && (
                              <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                                +{preview.ot}h OT
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-middle">
                        <input
                          type="text"
                          value={entry.notes}
                          placeholder="Optional note..."
                          onChange={(e) =>
                            onUpdateEntry(entry.workerId, {
                              notes: e.target.value,
                            })
                          }
                          className="w-full min-w-[130px] rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-500">
          <span>
            Key: <strong>P</strong> Present · <strong>A</strong> Absent ·{' '}
            <strong>L</strong> Late · <strong>HD</strong> Half Day ·{' '}
            <strong>LV</strong> Leave
          </span>
          <span>Overtime is auto-calculated after 8 hours/day.</span>
        </div>
      </div>
    </div>
  );
}
