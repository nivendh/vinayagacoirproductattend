export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Half Day' | 'Leave';

export interface AdminInfo {
  username: string;
  isDefaultPassword: boolean;
  updatedAt: string;
}

export interface AppSettings {
  googleSheetsUrl: string;
  autoSync: boolean;
  lastSyncAt: string;
  lastSyncStatus: '' | 'success' | 'error';
  lastSyncMessage: string;
}

export interface Worker {
  id: string;
  name: string;
  role: string;
  shift: string;
  phone: string;
  dailyWage: number;
  status: 'Active' | 'Inactive';
  joinedDate: string;
}

export interface AdvanceRecord {
  id: string;
  date: string;
  workerId: string;
  workerName: string;
  amount: number;
  notes: string;
  createdAt: string;
}

export interface AttendanceEntry {
  workerId: string;
  workerName: string;
  role: string;
  shift: string;
  dailyWage: number;
  date: string;
  status: AttendanceStatus | '';
  checkIn: string;
  checkOut: string;
  hours: number;
  overtime: number;
  notes: string;
  updatedAt: string;
  isSaved: boolean;
}

export interface WeekDayInfo {
  date: string;
  label: string;
}

export interface WeeklyWorkerDay {
  date: string;
  label: string;
  status: AttendanceStatus | '';
  hours: number;
}

export interface WeeklyWorkerSummary {
  workerId: string;
  name: string;
  role: string;
  shift: string;
  status: 'Active' | 'Inactive';
  dailyWage: number;
  days: WeeklyWorkerDay[];
  present: number;
  late: number;
  halfDay: number;
  leave: number;
  absent: number;
  totalMarked: number;
  attendanceRate: number;
  totalHours: number;
  overtime: number;
  weeklyPay: number;
  advance: number;
  netPay: number;
}

export interface WeeklySummaryResponse {
  weekStart: string;
  weekEnd: string;
  days: WeekDayInfo[];
  daysRecorded: number;
  totals: {
    present: number;
    late: number;
    halfDay: number;
    leave: number;
    absent: number;
    totalHours: number;
    overtime: number;
    weeklyPay: number;
    advance: number;
    netPay: number;
  };
  workers: WeeklyWorkerSummary[];
}

export interface WorkerSummary {
  workerId: string;
  name: string;
  role: string;
  shift: string;
  status: 'Active' | 'Inactive';
  dailyWage: number;
  present: number;
  late: number;
  halfDay: number;
  leave: number;
  absent: number;
  totalMarked: number;
  attendanceRate: number;
  totalHours: number;
  overtime: number;
  estimatedPay: number;
  advance: number;
  netPay: number;
}

export interface DailySummary {
  date: string;
  present: number;
  late: number;
  halfDay: number;
  leave: number;
  absent: number;
  total: number;
}

export interface MonthlySummaryResponse {
  month: string;
  daysRecorded: number;
  totals: {
    present: number;
    late: number;
    halfDay: number;
    leave: number;
    absent: number;
    totalHours: number;
    overtime: number;
    estimatedPay: number;
    advance: number;
    netPay: number;
  };
  workers: WorkerSummary[];
  daily: DailySummary[];
}

export interface HealthInfo {
  ok: boolean;
  companyName?: string;
  ownerName?: string;
  spreadsheetPath: string;
  fileSizeBytes: number;
  lastModified: string;
}
