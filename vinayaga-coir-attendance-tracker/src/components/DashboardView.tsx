import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Download,
  FileSpreadsheet,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { AttendanceEntry, HealthInfo } from '../types';
import { StatusBadge } from './StatusBadge';

interface DashboardViewProps {
  today: string;
  entries: AttendanceEntry[];
  totalWorkers: number;
  health: HealthInfo | null;
  onGoToAttendance: () => void;
  onGoToWorkers: () => void;
  onDownloadExcel: () => void;
}

function formatBytes(bytes: number) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function DashboardView({
  today,
  entries,
  totalWorkers,
  health,
  onGoToAttendance,
  onGoToWorkers,
  onDownloadExcel,
}: DashboardViewProps) {
  const present = entries.filter((e) => e.status === 'Present').length;
  const late = entries.filter((e) => e.status === 'Late').length;
  const absent = entries.filter((e) => e.status === 'Absent').length;
  const halfOrLeave = entries.filter(
    (e) => e.status === 'Half Day' || e.status === 'Leave'
  ).length;
  const marked = entries.filter((e) => e.status !== '').length;
  const attendancePct =
    marked > 0 ? Math.round(((present + late) / marked) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Company & Owner Header Card */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <img
            src="/logo.png"
            alt="Vinayaga Coir Products logo"
            className="h-16 w-16 shrink-0 rounded-full border border-slate-200 bg-amber-50/40 object-contain shadow-sm"
          />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Vinayaga Coir Products
            </h1>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Fibers · Ropes · Peat Blocks
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-800">
                <img
                  src="/owner.jpg"
                  alt="G Senthilkumar"
                  className="h-5 w-5 rounded-full object-cover object-top"
                />
                Owner: G Senthilkumar
              </span>
              <span className="text-slate-400">·</span>
              <span>
                Date: <strong className="text-slate-700">{today}</strong>
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={onDownloadExcel}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-emerald-600" />
            Download Excel
          </button>
          <button
            onClick={onGoToAttendance}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700"
          >
            <CalendarCheck className="h-4 w-4" />
            Mark Attendance
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Active Workers</span>
            <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{entries.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            {totalWorkers} total in spreadsheet
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Present Today</span>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-emerald-700">
            {present + late}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {marked > 0 ? `${attendancePct}% of marked` : 'Not marked yet'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Absent Today</span>
            <span className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <UserX className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-rose-600">{absent}</p>
          <p className="mt-1 text-xs text-slate-500">
            {halfOrLeave} half day / leave
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Late Arrivals</span>
            <span className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-amber-600">{late}</p>
          <p className="mt-1 text-xs text-slate-500">
            {entries.length - marked} pending mark
          </p>
        </div>
      </div>

      {/* Spreadsheet Database Info Banner */}
      <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-emerald-900">
              Saved Directly in Browser Storage (No Backend Needed)
            </p>
            <p className="mt-0.5 text-xs text-emerald-800">
              {health
                ? `${health.spreadsheetPath} · ${formatBytes(
                    health.fileSizeBytes
                  )} used · Click "Download Excel" anytime for all 5 sheets`
                : 'Ready — all data is saved locally in this browser'}
            </p>
          </div>
        </div>
        <button
          onClick={onGoToWorkers}
          className="text-sm font-medium text-emerald-800 underline-offset-4 hover:underline"
        >
          Manage Workers
        </button>
      </div>

      {/* Today's Roster Preview */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Today&apos;s Worker Status
          </h2>
          <button
            onClick={onGoToAttendance}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Edit all
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Worker</th>
                <th className="px-5 py-3">Shift</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Check In</th>
                <th className="px-5 py-3">Check Out</th>
                <th className="px-5 py-3">Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-slate-500"
                  >
                    No active workers yet. Add workers to start marking attendance.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.workerId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">
                        {entry.workerName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {entry.workerId} · {entry.role || 'Staff'}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {entry.shift || 'General'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={entry.status} />
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {entry.checkIn || '—'}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {entry.checkOut || '—'}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {entry.hours ? `${entry.hours.toFixed(1)}h` : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
