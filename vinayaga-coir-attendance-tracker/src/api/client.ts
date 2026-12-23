import ExcelJS from 'exceljs';
import {
  AdminInfo,
  AdvanceRecord,
  AppSettings,
  AttendanceEntry,
  AttendanceStatus,
  HealthInfo,
  MonthlySummaryResponse,
  WeeklySummaryResponse,
  Worker,
} from '../types';

const COMPANY_NAME = 'Vinayaga Coir Products';
const COMPANY_OWNER = 'G Senthilkumar';
const STANDARD_HOURS = 8;

const KEYS = {
  workers: 'vcp_workers_v1',
  attendance: 'vcp_attendance_v1',
  advances: 'vcp_advances_v1',
  settings: 'vcp_settings_v1',
  auth: 'vcp_auth_v1',
  session: 'vcp_session_v1',
};

interface StoredAuth {
  username: string;
  passwordHash: string;
  isDefaultPassword: boolean;
  updatedAt: string;
}

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function loadOrInitAuth(): Promise<StoredAuth> {
  const existing = readJSON<StoredAuth | null>(KEYS.auth, null);
  if (existing && existing.passwordHash && existing.username) {
    return existing;
  }
  const rec: StoredAuth = {
    username: 'admin',
    passwordHash: await sha256('admin123'),
    isDefaultPassword: true,
    updatedAt: new Date().toISOString(),
  };
  writeJSON(KEYS.auth, rec);
  return rec;
}

function toAdminInfo(rec: StoredAuth): AdminInfo {
  return {
    username: rec.username,
    isDefaultPassword: rec.isDefaultPassword,
    updatedAt: rec.updatedAt,
  };
}

interface StoredAttendanceRecord {
  date: string;
  workerId: string;
  workerName: string;
  shift: string;
  status: AttendanceStatus;
  checkIn: string;
  checkOut: string;
  hours: number;
  overtime: number;
  notes: string;
  updatedAt: string;
}

const VALID_STATUSES: AttendanceStatus[] = [
  'Present',
  'Absent',
  'Late',
  'Half Day',
  'Leave',
];

const STATUS_STYLES: Record<string, { fill: string; font: string }> = {
  Present: { fill: 'FFDCFCE7', font: 'FF166534' },
  Absent: { fill: 'FFFEE2E2', font: 'FF991B1B' },
  Late: { fill: 'FFFEF3C7', font: 'FF92400E' },
  'Half Day': { fill: 'FFDBEAFE', font: 'FF1E40AF' },
  Leave: { fill: 'FFEDE9FE', font: 'FF5B21B6' },
};

const SEED_WORKERS: Worker[] = [
  {
    id: 'W001',
    name: 'Arun Kumar',
    role: 'Machine Operator',
    shift: 'Morning',
    phone: '9876501001',
    dailyWage: 750,
    status: 'Active',
    joinedDate: '2025-01-10',
  },
  {
    id: 'W002',
    name: 'Priya Sharma',
    role: 'Quality Inspector',
    shift: 'General',
    phone: '9876501002',
    dailyWage: 800,
    status: 'Active',
    joinedDate: '2025-02-15',
  },
  {
    id: 'W003',
    name: 'Karthik Raj',
    role: 'Line Supervisor',
    shift: 'Morning',
    phone: '9876501003',
    dailyWage: 950,
    status: 'Active',
    joinedDate: '2024-11-01',
  },
  {
    id: 'W004',
    name: 'Divya Nair',
    role: 'Inventory Clerk',
    shift: 'General',
    phone: '9876501004',
    dailyWage: 650,
    status: 'Active',
    joinedDate: '2025-03-20',
  },
  {
    id: 'W005',
    name: 'Suresh Babu',
    role: 'Dispatch Driver',
    shift: 'Evening',
    phone: '9876501005',
    dailyWage: 700,
    status: 'Active',
    joinedDate: '2025-04-05',
  },
];

const DEFAULT_SETTINGS: AppSettings = {
  googleSheetsUrl:
    'https://script.google.com/macros/s/AKfycbx2FdgNfOMRQAbllY0EXzMRonIRFvOD-4af6rbg9_Ro8vjf_ATGQX_mSIX0xfzgxwUZkg/exec',
  autoSync: true,
  lastSyncAt: '',
  lastSyncStatus: '',
  lastSyncMessage: '',
};

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentMonthISO(): string {
  return getTodayISO().slice(0, 7);
}

function toISODate(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getWeekRange(dateISO: string) {
  const raw = /^\d{4}-\d{2}-\d{2}$/.test(String(dateISO || ''))
    ? String(dateISO)
    : getTodayISO();
  const [y, m, d] = raw.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diffToMonday);

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const days = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(dt);
    cur.setDate(dt.getDate() + i);
    days.push({ date: toISODate(cur), label: dayNames[i] });
  }
  return { weekStart: days[0].date, weekEnd: days[6].date, days };
}

function calculateHours(checkIn: string, checkOut: string, status: AttendanceStatus) {
  if (status === 'Absent' || status === 'Leave') {
    return { hours: 0, overtime: 0 };
  }
  if (!checkIn || !checkOut) {
    if (status === 'Half Day') return { hours: 4, overtime: 0 };
    if (status === 'Present' || status === 'Late') {
      return { hours: STANDARD_HOURS, overtime: 0 };
    }
    return { hours: 0, overtime: 0 };
  }
  const [inH, inM] = String(checkIn).split(':').map(Number);
  const [outH, outM] = String(checkOut).split(':').map(Number);
  if ([inH, inM, outH, outM].some((n) => Number.isNaN(n))) {
    return { hours: 0, overtime: 0 };
  }
  const diffMins = outH * 60 + outM - (inH * 60 + inM);
  if (diffMins <= 0) return { hours: 0, overtime: 0 };
  const hours = Math.round((diffMins / 60) * 100) / 100;
  const overtime = Math.max(0, Math.round((hours - STANDARD_HOURS) * 100) / 100);
  return { hours, overtime };
}

function estimatePayForStatus(status: AttendanceStatus, dailyWage: number) {
  const wage = Number(dailyWage) || 0;
  if (status === 'Present' || status === 'Late') return wage;
  if (status === 'Half Day') return wage * 0.5;
  return 0;
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getAllWorkers(): Worker[] {
  const existing = localStorage.getItem(KEYS.workers);
  if (existing === null) {
    writeJSON(KEYS.workers, SEED_WORKERS);
    return [...SEED_WORKERS];
  }
  return readJSON<Worker[]>(KEYS.workers, []);
}

function getAllAttendance(): StoredAttendanceRecord[] {
  return readJSON<StoredAttendanceRecord[]>(KEYS.attendance, []);
}

function getAllAdvances(): AdvanceRecord[] {
  return readJSON<AdvanceRecord[]>(KEYS.advances, []);
}

function getStoredSettings(): AppSettings {
  const saved = readJSON<Partial<AppSettings>>(KEYS.settings, {});
  const oldUrls = new Set([
    'https://script.google.com/macros/s/AKfycbzCVIBdGLVuPAXp8pqdf7y0DXNEMbnHfTW4d7fnQzP45YxWIBNg94mMP-m--_rqiIgGWw/exec',
    'https://script.google.com/macros/s/AKfycbxF1wcgt-7cnp09yATXxUhrE6I8yYRVt0qnERwMjYmQdBbh8qcvcCjQ-ISbwQTzVbk4pg/exec',
  ]);
  const savedUrl = saved.googleSheetsUrl?.trim() || '';
  const useDefault = !savedUrl || oldUrls.has(savedUrl);
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    googleSheetsUrl: useDefault ? DEFAULT_SETTINGS.googleSheetsUrl : savedUrl,
    autoSync: useDefault ? DEFAULT_SETTINGS.autoSync : Boolean(saved.autoSync),
  };
}

function getStorageBytes(): number {
  return Object.values(KEYS).reduce((total, key) => {
    const val = localStorage.getItem(key) || '';
    return total + new Blob([val]).size;
  }, 0);
}

function computeWeekly(
  workers: Worker[],
  attendance: StoredAttendanceRecord[],
  advances: AdvanceRecord[],
  dateOrWeekStart: string
): WeeklySummaryResponse {
  const { weekStart, weekEnd, days } = getWeekRange(dateOrWeekStart);
  const dateSet = new Set(days.map((d) => d.date));
  const weekRecords = attendance.filter((r) => dateSet.has(r.date));
  const weekAdvances = advances.filter((a) => dateSet.has(a.date));
  const recordedDates = new Set(weekRecords.map((r) => r.date));

  const workerSummaries = workers.map((w) => {
    const recByDate = new Map(
      weekRecords.filter((r) => r.workerId === w.id).map((r) => [r.date, r])
    );
    const workerAdvance = weekAdvances
      .filter((a) => a.workerId === w.id)
      .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);

    let present = 0;
    let late = 0;
    let halfDay = 0;
    let leave = 0;
    let absent = 0;
    let totalHours = 0;
    let overtime = 0;
    let weeklyPay = 0;

    const dayCells = days.map((d) => {
      const rec = recByDate.get(d.date);
      if (rec) {
        if (rec.status === 'Present') present++;
        else if (rec.status === 'Late') late++;
        else if (rec.status === 'Half Day') halfDay++;
        else if (rec.status === 'Leave') leave++;
        else if (rec.status === 'Absent') absent++;

        totalHours += Number(rec.hours) || 0;
        overtime += Number(rec.overtime) || 0;
        weeklyPay += estimatePayForStatus(rec.status, w.dailyWage);
      }
      return {
        date: d.date,
        label: d.label,
        status: (rec?.status || '') as AttendanceStatus | '',
        hours: rec?.hours || 0,
      };
    });

    const totalMarked = present + late + halfDay + leave + absent;
    const weightedPresent = present + late + halfDay * 0.5;
    const attendanceRate =
      totalMarked > 0 ? Math.round((weightedPresent / totalMarked) * 1000) / 10 : 0;

    const roundedPay = Math.round(weeklyPay * 100) / 100;
    const roundedAdv = Math.round(workerAdvance * 100) / 100;
    const netPay = Math.round((roundedPay - roundedAdv) * 100) / 100;

    return {
      workerId: w.id,
      name: w.name,
      role: w.role,
      shift: w.shift || 'General',
      status: w.status,
      dailyWage: Number(w.dailyWage) || 0,
      days: dayCells,
      present,
      late,
      halfDay,
      leave,
      absent,
      totalMarked,
      attendanceRate,
      totalHours: Math.round(totalHours * 100) / 100,
      overtime: Math.round(overtime * 100) / 100,
      weeklyPay: roundedPay,
      advance: roundedAdv,
      netPay,
    };
  });

  const totals = workerSummaries.reduce(
    (acc, s) => ({
      present: acc.present + s.present,
      late: acc.late + s.late,
      halfDay: acc.halfDay + s.halfDay,
      leave: acc.leave + s.leave,
      absent: acc.absent + s.absent,
      totalHours: Math.round((acc.totalHours + s.totalHours) * 100) / 100,
      overtime: Math.round((acc.overtime + s.overtime) * 100) / 100,
      weeklyPay: Math.round((acc.weeklyPay + s.weeklyPay) * 100) / 100,
      advance: Math.round((acc.advance + s.advance) * 100) / 100,
      netPay: Math.round((acc.netPay + s.netPay) * 100) / 100,
    }),
    {
      present: 0,
      late: 0,
      halfDay: 0,
      leave: 0,
      absent: 0,
      totalHours: 0,
      overtime: 0,
      weeklyPay: 0,
      advance: 0,
      netPay: 0,
    }
  );

  return {
    weekStart,
    weekEnd,
    days,
    daysRecorded: recordedDates.size,
    totals,
    workers: workerSummaries,
  };
}

function computeMonthly(
  workers: Worker[],
  attendance: StoredAttendanceRecord[],
  advances: AdvanceRecord[],
  month: string
): MonthlySummaryResponse {
  const monthRecords = attendance.filter((r) => String(r.date).startsWith(month));
  const monthAdvances = advances.filter((a) => String(a.date).startsWith(month));
  const dailyMap = new Map<
    string,
    {
      date: string;
      present: number;
      late: number;
      halfDay: number;
      leave: number;
      absent: number;
      total: number;
    }
  >();

  const workerSummaries = workers.map((w) => {
    const recs = monthRecords.filter((r) => r.workerId === w.id);
    const workerAdvance = monthAdvances
      .filter((a) => a.workerId === w.id)
      .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);

    let present = 0;
    let late = 0;
    let halfDay = 0;
    let leave = 0;
    let absent = 0;
    let totalHours = 0;
    let overtime = 0;
    let estimatedPay = 0;

    for (const r of recs) {
      if (r.status === 'Present') present++;
      else if (r.status === 'Late') late++;
      else if (r.status === 'Half Day') halfDay++;
      else if (r.status === 'Leave') leave++;
      else if (r.status === 'Absent') absent++;

      totalHours += Number(r.hours) || 0;
      overtime += Number(r.overtime) || 0;
      estimatedPay += estimatePayForStatus(r.status, w.dailyWage);

      if (!dailyMap.has(r.date)) {
        dailyMap.set(r.date, {
          date: r.date,
          present: 0,
          late: 0,
          halfDay: 0,
          leave: 0,
          absent: 0,
          total: 0,
        });
      }
      const d = dailyMap.get(r.date)!;
      d.total++;
      if (r.status === 'Present') d.present++;
      else if (r.status === 'Late') d.late++;
      else if (r.status === 'Half Day') d.halfDay++;
      else if (r.status === 'Leave') d.leave++;
      else if (r.status === 'Absent') d.absent++;
    }

    const totalMarked = present + late + halfDay + leave + absent;
    const weightedPresent = present + late + halfDay * 0.5;
    const attendanceRate =
      totalMarked > 0 ? Math.round((weightedPresent / totalMarked) * 1000) / 10 : 0;

    const roundedPay = Math.round(estimatedPay * 100) / 100;
    const roundedAdv = Math.round(workerAdvance * 100) / 100;
    const netPay = Math.round((roundedPay - roundedAdv) * 100) / 100;

    return {
      workerId: w.id,
      name: w.name,
      role: w.role,
      shift: w.shift || 'General',
      status: w.status,
      dailyWage: Number(w.dailyWage) || 0,
      present,
      late,
      halfDay,
      leave,
      absent,
      totalMarked,
      attendanceRate,
      totalHours: Math.round(totalHours * 100) / 100,
      overtime: Math.round(overtime * 100) / 100,
      estimatedPay: roundedPay,
      advance: roundedAdv,
      netPay,
    };
  });

  const totals = workerSummaries.reduce(
    (acc, s) => ({
      present: acc.present + s.present,
      late: acc.late + s.late,
      halfDay: acc.halfDay + s.halfDay,
      leave: acc.leave + s.leave,
      absent: acc.absent + s.absent,
      totalHours: Math.round((acc.totalHours + s.totalHours) * 100) / 100,
      overtime: Math.round((acc.overtime + s.overtime) * 100) / 100,
      estimatedPay: Math.round((acc.estimatedPay + s.estimatedPay) * 100) / 100,
      advance: Math.round((acc.advance + s.advance) * 100) / 100,
      netPay: Math.round((acc.netPay + s.netPay) * 100) / 100,
    }),
    {
      present: 0,
      late: 0,
      halfDay: 0,
      leave: 0,
      absent: 0,
      totalHours: 0,
      overtime: 0,
      estimatedPay: 0,
      advance: 0,
      netPay: 0,
    }
  );

  const daily = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  return { month, daysRecorded: daily.length, totals, workers: workerSummaries, daily };
}

function styleHeaderRow(row: ExcelJS.Row, bgArgb = 'FF1E293B') {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = { bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } } };
  });
}

async function generateExcelBlob(): Promise<Blob> {
  const workers = getAllWorkers();
  const attendance = getAllAttendance();
  const advances = getAllAdvances();
  const month = getCurrentMonthISO();

  const wb = new ExcelJS.Workbook();
  wb.creator = `${COMPANY_NAME} (${COMPANY_OWNER})`;
  wb.created = new Date();
  wb.modified = new Date();

  // Sheet 1: Workers
  const workersSheet = wb.addWorksheet('Workers', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  workersSheet.columns = [
    { header: 'Worker ID', key: 'id', width: 12 },
    { header: 'Name', key: 'name', width: 22 },
    { header: 'Role', key: 'role', width: 20 },
    { header: 'Shift', key: 'shift', width: 12 },
    { header: 'Phone', key: 'phone', width: 16 },
    { header: 'Daily Wage', key: 'dailyWage', width: 14 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Joined Date', key: 'joinedDate', width: 14 },
  ];
  styleHeaderRow(workersSheet.getRow(1), 'FF1E293B');
  workers.forEach((w) => {
    const row = workersSheet.addRow({
      id: w.id,
      name: w.name,
      role: w.role || '',
      shift: w.shift || 'General',
      phone: w.phone || '',
      dailyWage: Number(w.dailyWage) || 0,
      status: w.status || 'Active',
      joinedDate: w.joinedDate || getTodayISO(),
    });
    row.getCell('dailyWage').numFmt = '#,##0.00';
  });

  // Sheet 2: Attendance
  const attendanceSheet = wb.addWorksheet('Attendance', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  attendanceSheet.columns = [
    { header: 'Date', key: 'date', width: 14 },
    { header: 'Worker ID', key: 'workerId', width: 12 },
    { header: 'Worker Name', key: 'workerName', width: 22 },
    { header: 'Shift', key: 'shift', width: 12 },
    { header: 'Status', key: 'status', width: 13 },
    { header: 'Check In', key: 'checkIn', width: 11 },
    { header: 'Check Out', key: 'checkOut', width: 11 },
    { header: 'Hours', key: 'hours', width: 10 },
    { header: 'Overtime (hrs)', key: 'overtime', width: 14 },
    { header: 'Notes', key: 'notes', width: 28 },
    { header: 'Updated At', key: 'updatedAt', width: 22 },
  ];
  styleHeaderRow(attendanceSheet.getRow(1), 'FF312E81');
  [...attendance]
    .sort((a, b) =>
      a.date !== b.date ? b.date.localeCompare(a.date) : a.workerId.localeCompare(b.workerId)
    )
    .forEach((rec) => {
      const row = attendanceSheet.addRow(rec);
      const style = STATUS_STYLES[rec.status];
      if (style) {
        const cell = row.getCell('status');
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fill } };
        cell.font = { bold: true, color: { argb: style.font } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      }
      row.getCell('hours').numFmt = '0.00';
      row.getCell('overtime').numFmt = '0.00';
    });

  // Sheet 3: Advances
  const advancesSheet = wb.addWorksheet('Advances', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  advancesSheet.columns = [
    { header: 'Advance ID', key: 'id', width: 14 },
    { header: 'Date', key: 'date', width: 14 },
    { header: 'Worker ID', key: 'workerId', width: 12 },
    { header: 'Worker Name', key: 'workerName', width: 22 },
    { header: 'Amount', key: 'amount', width: 14 },
    { header: 'Reason / Notes', key: 'notes', width: 32 },
    { header: 'Created At', key: 'createdAt', width: 22 },
  ];
  styleHeaderRow(advancesSheet.getRow(1), 'FFB45309');
  [...advances]
    .sort((a, b) => (a.date !== b.date ? b.date.localeCompare(a.date) : b.id.localeCompare(a.id)))
    .forEach((adv) => {
      const row = advancesSheet.addRow(adv);
      row.getCell('amount').numFmt = '#,##0.00';
      row.getCell('amount').font = { bold: true, color: { argb: 'FFB45309' } };
    });

  // Sheet 4: Weekly Summary
  const weekly = computeWeekly(workers, attendance, advances, getTodayISO());
  const weeklySheet = wb.addWorksheet('Weekly Summary', {
    views: [{ state: 'frozen', ySplit: 2 }],
  });
  weeklySheet.columns = [
    { header: 'Worker ID', key: 'workerId', width: 12 },
    { header: 'Name', key: 'name', width: 22 },
    { header: 'Shift', key: 'shift', width: 11 },
    { header: 'Mon', key: 'd0', width: 8 },
    { header: 'Tue', key: 'd1', width: 8 },
    { header: 'Wed', key: 'd2', width: 8 },
    { header: 'Thu', key: 'd3', width: 8 },
    { header: 'Fri', key: 'd4', width: 8 },
    { header: 'Sat', key: 'd5', width: 8 },
    { header: 'Sun', key: 'd6', width: 8 },
    { header: 'Present', key: 'present', width: 9 },
    { header: 'Absent', key: 'absent', width: 9 },
    { header: 'Hours', key: 'totalHours', width: 9 },
    { header: 'OT (hrs)', key: 'overtime', width: 9 },
    { header: 'Gross Pay', key: 'weeklyPay', width: 13 },
    { header: 'Advance', key: 'advance', width: 13 },
    { header: 'Net Payable', key: 'netPay', width: 14 },
  ];
  weeklySheet.spliceRows(1, 0, [
    `${COMPANY_NAME} (Owner: ${COMPANY_OWNER}) — Weekly Salary (${weekly.weekStart} to ${weekly.weekEnd})`,
  ]);
  weeklySheet.mergeCells('A1:Q1');
  const wTitle = weeklySheet.getCell('A1');
  wTitle.font = { bold: true, size: 12, color: { argb: 'FF0F172A' } };
  wTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
  weeklySheet.getRow(1).height = 28;
  styleHeaderRow(weeklySheet.getRow(2), 'FF1D4ED8');

  const shortLabel: Record<string, string> = {
    Present: 'P',
    Absent: 'A',
    Late: 'L',
    'Half Day': 'HD',
    Leave: 'LV',
  };
  weekly.workers.forEach((s) => {
    const rowData: Record<string, string | number> = {
      workerId: s.workerId,
      name: s.name,
      shift: s.shift,
      present: s.present + s.late,
      absent: s.absent,
      totalHours: s.totalHours,
      overtime: s.overtime,
      weeklyPay: s.weeklyPay,
      advance: s.advance,
      netPay: s.netPay,
    };
    s.days.forEach((d, idx) => {
      rowData[`d${idx}`] = d.status ? shortLabel[d.status] || d.status : '-';
    });
    const row = weeklySheet.addRow(rowData);
    s.days.forEach((d, idx) => {
      const style = STATUS_STYLES[d.status];
      const cell = row.getCell(`d${idx}`);
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      if (style) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fill } };
        cell.font = { bold: true, color: { argb: style.font } };
      }
    });
    row.getCell('weeklyPay').numFmt = '#,##0.00';
    row.getCell('advance').numFmt = '#,##0.00';
    row.getCell('netPay').numFmt = '#,##0.00';
    row.getCell('netPay').font = { bold: true, color: { argb: 'FF1E3A8A' } };
  });

  // Sheet 5: Monthly Summary
  const summarySheet = wb.addWorksheet('Monthly Summary', {
    views: [{ state: 'frozen', ySplit: 2 }],
  });
  summarySheet.columns = [
    { header: 'Worker ID', key: 'workerId', width: 12 },
    { header: 'Name', key: 'name', width: 22 },
    { header: 'Shift', key: 'shift', width: 12 },
    { header: 'Present', key: 'present', width: 10 },
    { header: 'Late', key: 'late', width: 8 },
    { header: 'Half Day', key: 'halfDay', width: 10 },
    { header: 'Leave', key: 'leave', width: 8 },
    { header: 'Absent', key: 'absent', width: 9 },
    { header: 'Attendance %', key: 'attendanceRate', width: 13 },
    { header: 'Total Hours', key: 'totalHours', width: 11 },
    { header: 'OT (hrs)', key: 'overtime', width: 10 },
    { header: 'Gross Salary', key: 'estimatedPay', width: 14 },
    { header: 'Advance', key: 'advance', width: 13 },
    { header: 'Net Payable', key: 'netPay', width: 14 },
  ];
  summarySheet.spliceRows(1, 0, [
    `${COMPANY_NAME} (Owner: ${COMPANY_OWNER}) — Monthly Summary (${month})`,
  ]);
  summarySheet.mergeCells('A1:N1');
  const mTitle = summarySheet.getCell('A1');
  mTitle.font = { bold: true, size: 12, color: { argb: 'FF0F172A' } };
  mTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  summarySheet.getRow(1).height = 28;
  styleHeaderRow(summarySheet.getRow(2), 'FF0F766E');

  computeMonthly(workers, attendance, advances, month).workers.forEach((s) => {
    const row = summarySheet.addRow({
      ...s,
      attendanceRate: s.attendanceRate / 100,
    });
    row.getCell('attendanceRate').numFmt = '0.0%';
    row.getCell('estimatedPay').numFmt = '#,##0.00';
    row.getCell('advance').numFmt = '#,##0.00';
    row.getCell('netPay').numFmt = '#,##0.00';
    row.getCell('netPay').font = { bold: true, color: { argb: 'FF1E3A8A' } };
  });

  const buffer = await wb.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function postToGoogleSheets(monthOverride?: string) {
  const settings = getStoredSettings();
  const url = settings.googleSheetsUrl.trim();
  if (!url) {
    throw new Error('Google Sheets Web App URL is not configured.');
  }
  if (!url.startsWith('https://script.google.com/')) {
    throw new Error(
      'URL must be a deployed Google Apps Script Web App URL (https://script.google.com/...).'
    );
  }
  const workers = getAllWorkers();
  const attendance = getAllAttendance();
  const advances = getAllAdvances();
  const month = monthOverride || getCurrentMonthISO();
  const weekly = computeWeekly(workers, attendance, advances, getTodayISO());
  const summary = computeMonthly(workers, attendance, advances, month);

  await fetch(url, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      syncedAt: new Date().toISOString(),
      month,
      weekStart: weekly.weekStart,
      weekEnd: weekly.weekEnd,
      workers,
      attendance,
      advances,
      weeklySummary: weekly.workers,
      summary: summary.workers,
    }),
  });

  const nextSettings: AppSettings = {
    ...settings,
    lastSyncAt: new Date().toISOString(),
    lastSyncStatus: 'success',
    lastSyncMessage: `Sent ${workers.length} workers, ${attendance.length} attendance & ${advances.length} advances.`,
  };
  writeJSON(KEYS.settings, nextSettings);
  return {
    ok: true,
    workersCount: workers.length,
    attendanceCount: attendance.length,
    settings: nextSettings,
  };
}

function autoSyncIfEnabled(month?: string) {
  const s = getStoredSettings();
  if (s.autoSync && s.googleSheetsUrl) {
    postToGoogleSheets(month).catch(() => {});
  }
}

export const api = {
  // Frontend-only Auth (stored in localStorage with SHA-256 hash)
  getCurrentSession: async (): Promise<AdminInfo | null> => {
    const sess = readJSON<{ username: string } | null>(KEYS.session, null);
    if (!sess) return null;
    const auth = await loadOrInitAuth();
    return toAdminInfo(auth);
  },

  login: async (username: string, password: string): Promise<AdminInfo> => {
    const auth = await loadOrInitAuth();
    const userOk =
      String(username || '').trim().toLowerCase() === auth.username.toLowerCase();
    const hash = await sha256(String(password || ''));
    if (!userOk || hash !== auth.passwordHash) {
      throw new Error('Invalid username or password.');
    }
    writeJSON(KEYS.session, { username: auth.username, loggedInAt: new Date().toISOString() });
    return toAdminInfo(auth);
  },

  logout: () => {
    localStorage.removeItem(KEYS.session);
  },

  changePassword: async (
    currentPassword: string,
    newPassword: string
  ): Promise<AdminInfo> => {
    const auth = await loadOrInitAuth();
    const currentHash = await sha256(String(currentPassword || ''));
    if (currentHash !== auth.passwordHash) {
      throw new Error('Current password is incorrect.');
    }
    if (!newPassword || newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters.');
    }
    const updated: StoredAuth = {
      username: auth.username,
      passwordHash: await sha256(newPassword),
      isDefaultPassword: false,
      updatedAt: new Date().toISOString(),
    };
    writeJSON(KEYS.auth, updated);
    return toAdminInfo(updated);
  },

  getHealth: async (): Promise<HealthInfo> => ({
    ok: true,
    companyName: COMPANY_NAME,
    ownerName: COMPANY_OWNER,
    spreadsheetPath: 'Browser Storage (localStorage) — No backend needed',
    fileSizeBytes: getStorageBytes(),
    lastModified: new Date().toISOString(),
  }),

  // Workers
  getWorkers: async () => ({ workers: getAllWorkers() }),

  addWorker: async (payload: Partial<Worker>) => {
    const workers = getAllWorkers();
    const maxNum = workers.reduce((acc, w) => {
      const m = String(w.id).match(/^W(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const id = payload.id?.trim() || `W${String(maxNum + 1).padStart(3, '0')}`;
    if (workers.some((w) => w.id.toLowerCase() === id.toLowerCase())) {
      throw new Error(`Worker ID "${id}" already exists.`);
    }
    const name = String(payload.name || '').trim();
    if (!name) throw new Error('Worker name is required.');

    const worker: Worker = {
      id,
      name,
      role: String(payload.role || '').trim(),
      shift: String(payload.shift || '').trim() || 'General',
      phone: String(payload.phone || '').trim(),
      dailyWage: Number(payload.dailyWage) || 0,
      status: payload.status === 'Inactive' ? 'Inactive' : 'Active',
      joinedDate: payload.joinedDate || getTodayISO(),
    };
    workers.push(worker);
    writeJSON(KEYS.workers, workers);
    autoSyncIfEnabled();
    return { worker };
  },

  updateWorker: async (id: string, payload: Partial<Worker>) => {
    const workers = getAllWorkers();
    const idx = workers.findIndex((w) => w.id.toLowerCase() === id.toLowerCase());
    if (idx === -1) throw new Error('Worker not found.');
    const cur = workers[idx];
    const updated: Worker = {
      ...cur,
      name: payload.name !== undefined ? String(payload.name).trim() : cur.name,
      role: payload.role !== undefined ? String(payload.role).trim() : cur.role,
      shift:
        payload.shift !== undefined
          ? String(payload.shift).trim() || 'General'
          : cur.shift,
      phone: payload.phone !== undefined ? String(payload.phone).trim() : cur.phone,
      dailyWage:
        payload.dailyWage !== undefined ? Number(payload.dailyWage) || 0 : cur.dailyWage,
      status:
        payload.status !== undefined
          ? payload.status === 'Inactive'
            ? 'Inactive'
            : 'Active'
          : cur.status,
      joinedDate: payload.joinedDate !== undefined ? payload.joinedDate : cur.joinedDate,
    };
    if (!updated.name) throw new Error('Worker name is required.');
    workers[idx] = updated;
    writeJSON(KEYS.workers, workers);
    autoSyncIfEnabled();
    return { worker: updated };
  },

  deleteWorker: async (id: string) => {
    const workers = getAllWorkers();
    const idx = workers.findIndex((w) => w.id.toLowerCase() === id.toLowerCase());
    if (idx === -1) throw new Error('Worker not found.');
    const [removed] = workers.splice(idx, 1);
    writeJSON(KEYS.workers, workers);
    autoSyncIfEnabled();
    return { worker: removed };
  },

  // Advances
  getAdvances: async () => {
    const sorted = [...getAllAdvances()].sort((a, b) =>
      a.date !== b.date ? b.date.localeCompare(a.date) : b.id.localeCompare(a.id)
    );
    return { advances: sorted };
  },

  addAdvance: async (payload: {
    workerId: string;
    date: string;
    amount: number;
    notes: string;
  }) => {
    const workers = getAllWorkers();
    const worker = workers.find((w) => w.id === payload.workerId);
    if (!worker) throw new Error('Please select a valid worker.');
    const amount = Number(payload.amount);
    if (!amount || amount <= 0) {
      throw new Error('Advance amount must be greater than 0.');
    }
    const advances = getAllAdvances();
    const maxNum = advances.reduce((acc, a) => {
      const m = String(a.id).match(/^ADV(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(payload.date || ''))
      ? payload.date
      : getTodayISO();

    const advance: AdvanceRecord = {
      id: `ADV${String(maxNum + 1).padStart(3, '0')}`,
      date,
      workerId: worker.id,
      workerName: worker.name,
      amount: Math.round(amount * 100) / 100,
      notes: String(payload.notes || '').trim(),
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    advances.push(advance);
    writeJSON(KEYS.advances, advances);
    autoSyncIfEnabled(date.slice(0, 7));
    return { advance };
  },

  deleteAdvance: async (id: string) => {
    const advances = getAllAdvances();
    const idx = advances.findIndex((a) => a.id.toLowerCase() === id.toLowerCase());
    if (idx === -1) throw new Error('Advance record not found.');
    const [removed] = advances.splice(idx, 1);
    writeJSON(KEYS.advances, advances);
    autoSyncIfEnabled();
    return { advance: removed };
  },

  // Attendance
  getAttendance: async (date: string) => {
    const targetDate = date || getTodayISO();
    const workers = getAllWorkers().filter((w) => w.status === 'Active');
    const recordsByWorker = new Map(
      getAllAttendance()
        .filter((r) => r.date === targetDate)
        .map((r) => [r.workerId, r])
    );

    const entries: AttendanceEntry[] = workers.map((w) => {
      const rec = recordsByWorker.get(w.id);
      return {
        workerId: w.id,
        workerName: w.name,
        role: w.role,
        shift: rec?.shift || w.shift || 'General',
        dailyWage: w.dailyWage,
        date: targetDate,
        status: (rec?.status || '') as AttendanceStatus | '',
        checkIn: rec?.checkIn || '',
        checkOut: rec?.checkOut || '',
        hours: rec?.hours || 0,
        overtime: rec?.overtime || 0,
        notes: rec?.notes || '',
        updatedAt: rec?.updatedAt || '',
        isSaved: Boolean(rec),
      };
    });
    return { date: targetDate, entries };
  },

  saveAttendanceBulk: async (
    date: string,
    records: Array<{
      workerId: string;
      status: string;
      shift?: string;
      checkIn: string;
      checkOut: string;
      notes: string;
    }>
  ) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error('Valid date (YYYY-MM-DD) is required.');
    }
    const workers = getAllWorkers();
    const workerMap = new Map(workers.map((w) => [w.id, w]));
    const recordMap = new Map(
      getAllAttendance().map((r) => [`${r.date}__${r.workerId}`, r])
    );
    const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

    let savedCount = 0;
    for (const item of records) {
      const worker = workerMap.get(item.workerId);
      if (!worker) continue;
      if (!VALID_STATUSES.includes(item.status as AttendanceStatus)) continue;
      const status = item.status as AttendanceStatus;
      const checkIn =
        status === 'Absent' || status === 'Leave' ? '' : String(item.checkIn || '').trim();
      const checkOut =
        status === 'Absent' || status === 'Leave' ? '' : String(item.checkOut || '').trim();
      const { hours, overtime } = calculateHours(checkIn, checkOut, status);

      recordMap.set(`${date}__${worker.id}`, {
        date,
        workerId: worker.id,
        workerName: worker.name,
        shift: String(item.shift || worker.shift || 'General').trim(),
        status,
        checkIn,
        checkOut,
        hours,
        overtime,
        notes: String(item.notes || '').trim(),
        updatedAt: nowStamp,
      });
      savedCount++;
    }

    writeJSON(KEYS.attendance, Array.from(recordMap.values()));
    autoSyncIfEnabled(date.slice(0, 7));
    return { date, savedCount };
  },

  // Summaries
  getWeeklySummary: async (weekStart: string) =>
    computeWeekly(getAllWorkers(), getAllAttendance(), getAllAdvances(), weekStart),

  getSummary: async (month: string) =>
    computeMonthly(getAllWorkers(), getAllAttendance(), getAllAdvances(), month),

  // Settings & Google Sheets Sync
  getSettings: async () => ({ settings: getStoredSettings() }),

  saveSettings: async (payload: { googleSheetsUrl?: string; autoSync?: boolean }) => {
    const cur = getStoredSettings();
    const next: AppSettings = {
      ...cur,
      ...(payload.googleSheetsUrl !== undefined
        ? { googleSheetsUrl: payload.googleSheetsUrl.trim() }
        : {}),
      ...(payload.autoSync !== undefined ? { autoSync: payload.autoSync } : {}),
    };
    writeJSON(KEYS.settings, next);
    return { settings: next };
  },

  syncGoogleSheets: (month?: string) => postToGoogleSheets(month),

  // Browser Excel (.xlsx) Export
  downloadExcel: async () => {
    const blob = await generateExcelBlob();
    triggerDownload(blob, `vinayaga-coir-attendance-${getTodayISO()}.xlsx`);
  },

  // Import Workers directly from an Excel (.xlsx) file in the browser
  importWorkersExcel: async (file: File) => {
    const buffer = await file.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);

    const sheet = wb.getWorksheet('Workers') || wb.worksheets[0];
    if (!sheet || sheet.rowCount < 2) {
      throw new Error('Excel file has no worker rows.');
    }

    const toStr = (val: ExcelJS.CellValue): string => {
      if (val === null || val === undefined) return '';
      if (typeof val === 'object') {
        if ('text' in val && val.text !== undefined) return String(val.text).trim();
        if ('result' in val && val.result !== undefined) return String(val.result).trim();
        if (val instanceof Date) return val.toISOString().slice(0, 10);
      }
      return String(val).trim();
    };

    const headers: Array<{ col: number; key: string }> = [];
    sheet.getRow(1).eachCell((cell, colNumber) => {
      const key = toStr(cell.value).toLowerCase();
      if (key) headers.push({ col: colNumber, key });
    });

    const findCol = (patterns: string[]) =>
      headers.find((h) => patterns.some((p) => h.key.includes(p)))?.col;

    const idCol = findCol(['worker id', 'emp id', 'id']);
    const nameCol = findCol(['name', 'worker']);
    const roleCol = findCol(['role', 'designation', 'position', 'job']);
    const shiftCol = findCol(['shift']);
    const phoneCol = findCol(['phone', 'mobile', 'contact', 'number']);
    const wageCol = findCol(['wage', 'salary', 'pay', 'rate']);
    const statusCol = findCol(['status']);
    const joinedCol = findCol(['joined', 'join date', 'date']);

    const workers = getAllWorkers();
    const existingIds = new Set(workers.map((w) => w.id.toLowerCase()));
    let maxNum = workers.reduce((acc, w) => {
      const m = String(w.id).match(/^W(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);

    let added = 0;
    let updated = 0;

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const name = nameCol
        ? toStr(row.getCell(nameCol).value)
        : toStr(row.getCell(1).value);
      if (!name) return;

      let id = idCol ? toStr(row.getCell(idCol).value) : '';
      if (!id) {
        maxNum++;
        id = `W${String(maxNum).padStart(3, '0')}`;
      }

      const role = roleCol ? toStr(row.getCell(roleCol).value) : '';
      const shift = shiftCol ? toStr(row.getCell(shiftCol).value) || 'General' : 'General';
      const phone = phoneCol ? toStr(row.getCell(phoneCol).value) : '';
      const rawWage = wageCol ? toStr(row.getCell(wageCol).value).replace(/[^\d.]/g, '') : '0';
      const dailyWage = Number(rawWage) || 0;
      const statusRaw = statusCol ? toStr(row.getCell(statusCol).value).toLowerCase() : 'active';
      const status: 'Active' | 'Inactive' =
        statusRaw === 'inactive' ? 'Inactive' : 'Active';
      const joinedDate = joinedCol
        ? toStr(row.getCell(joinedCol).value) || getTodayISO()
        : getTodayISO();

      const workerObj: Worker = {
        id,
        name,
        role,
        shift,
        phone,
        dailyWage,
        status,
        joinedDate,
      };

      const existingIdx = workers.findIndex((w) => w.id.toLowerCase() === id.toLowerCase());
      if (existingIdx !== -1 && existingIds.has(id.toLowerCase())) {
        workers[existingIdx] = { ...workers[existingIdx], ...workerObj };
        updated++;
      } else {
        workers.push(workerObj);
        existingIds.add(id.toLowerCase());
        added++;
      }
    });

    if (added === 0 && updated === 0) {
      throw new Error('No valid worker rows found. Make sure the first row has column headers like "Name".');
    }

    writeJSON(KEYS.workers, workers);
    autoSyncIfEnabled();
    return { added, updated, total: workers.length };
  },

  // JSON Backup & Restore (great for moving between computers/browsers)
  exportBackupJson: () => {
    const payload = {
      app: COMPANY_NAME,
      owner: COMPANY_OWNER,
      exportedAt: new Date().toISOString(),
      workers: getAllWorkers(),
      attendance: getAllAttendance(),
      advances: getAllAdvances(),
      settings: getStoredSettings(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    triggerDownload(blob, `vinayaga-coir-backup-${getTodayISO()}.json`);
  },

  importBackupJson: async (file: File) => {
    const text = await file.text();
    const data = JSON.parse(text);
    if (!Array.isArray(data.workers) || !Array.isArray(data.attendance)) {
      throw new Error('Invalid backup file format.');
    }
    writeJSON(KEYS.workers, data.workers);
    writeJSON(KEYS.attendance, data.attendance);
    writeJSON(KEYS.advances, Array.isArray(data.advances) ? data.advances : []);
    if (data.settings && typeof data.settings === 'object') {
      writeJSON(KEYS.settings, { ...DEFAULT_SETTINGS, ...data.settings });
    }
    return {
      workersCount: data.workers.length,
      attendanceCount: data.attendance.length,
      advancesCount: Array.isArray(data.advances) ? data.advances.length : 0,
    };
  },
};
