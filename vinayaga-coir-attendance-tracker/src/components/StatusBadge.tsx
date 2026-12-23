import { AttendanceStatus } from '../types';

export const STATUS_OPTIONS: Array<{
  value: AttendanceStatus;
  short: string;
  label: string;
  activeClass: string;
  badgeClass: string;
}> = [
  {
    value: 'Present',
    short: 'P',
    label: 'Present',
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    value: 'Absent',
    short: 'A',
    label: 'Absent',
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-sm',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    value: 'Late',
    short: 'L',
    label: 'Late',
    activeClass: 'bg-amber-500 text-white border-amber-500 shadow-sm',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    value: 'Half Day',
    short: 'HD',
    label: 'Half Day',
    activeClass: 'bg-sky-600 text-white border-sky-600 shadow-sm',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    value: 'Leave',
    short: 'LV',
    label: 'Leave',
    activeClass: 'bg-violet-600 text-white border-violet-600 shadow-sm',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
];

export function StatusBadge({ status }: { status: AttendanceStatus | '' }) {
  if (!status) {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-500">
        Unmarked
      </span>
    );
  }
  const opt = STATUS_OPTIONS.find((s) => s.value === status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        opt?.badgeClass || 'bg-slate-50 text-slate-600 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}
