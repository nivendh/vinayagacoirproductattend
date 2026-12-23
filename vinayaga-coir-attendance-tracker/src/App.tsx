import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Download,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { api } from './api/client';
import {
  AdminInfo,
  AdvanceRecord,
  AppSettings,
  AttendanceEntry,
  HealthInfo,
  MonthlySummaryResponse,
  WeeklySummaryResponse,
  Worker,
} from './types';
import { DashboardView } from './components/DashboardView';
import { AttendanceView } from './components/AttendanceView';
import { WorkersView } from './components/WorkersView';
import { AdvancesView } from './components/AdvancesView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { LoginView } from './components/LoginView';

type Tab =
  | 'dashboard'
  | 'attendance'
  | 'workers'
  | 'advances'
  | 'reports'
  | 'settings';

const DEFAULT_SETTINGS: AppSettings = {
  googleSheetsUrl:
    'https://script.google.com/macros/s/AKfycbx2FdgNfOMRQAbllY0EXzMRonIRFvOD-4af6rbg9_Ro8vjf_ATGQX_mSIX0xfzgxwUZkg/exec',
  autoSync: true,
  lastSyncAt: '',
  lastSyncStatus: '',
  lastSyncMessage: '',
};

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function App() {
  const today = getTodayISO();
  const [authChecking, setAuthChecking] = useState(true);
  const [admin, setAdmin] = useState<AdminInfo | null>(null);

  const [tab, setTab] = useState<Tab>('dashboard');
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [advances, setAdvances] = useState<AdvanceRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const [attendanceDate, setAttendanceDate] = useState(today);
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [todayEntries, setTodayEntries] = useState<AttendanceEntry[]>([]);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [weekDate, setWeekDate] = useState(today);
  const [weeklySummary, setWeeklySummary] =
    useState<WeeklySummaryResponse | null>(null);
  const [loadingWeekly, setLoadingWeekly] = useState(false);

  const [reportMonth, setReportMonth] = useState(today.slice(0, 7));
  const [summary, setSummary] = useState<MonthlySummaryResponse | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const h = await api.getHealth();
      setHealth(h);
    } catch {
      setHealth(null);
    }
  }, []);

  const refreshWorkers = useCallback(async () => {
    try {
      const res = await api.getWorkers();
      setWorkers(res.workers);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load workers');
    }
  }, [showToast]);

  const refreshAdvances = useCallback(async () => {
    try {
      const res = await api.getAdvances();
      setAdvances(res.advances);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load advances');
    }
  }, [showToast]);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await api.getSettings();
      setSettings(res.settings);
    } catch {
      // ignore
    }
  }, []);

  const loadAttendance = useCallback(
    async (date: string) => {
      setLoadingAttendance(true);
      try {
        const res = await api.getAttendance(date);
        setEntries(res.entries);
        setDirty(false);
        if (date === today) {
          setTodayEntries(res.entries);
        }
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Failed to load attendance'
        );
      } finally {
        setLoadingAttendance(false);
      }
    },
    [showToast, today]
  );

  const loadTodayEntries = useCallback(async () => {
    try {
      const res = await api.getAttendance(today);
      setTodayEntries(res.entries);
    } catch {
      // handled elsewhere
    }
  }, [today]);

  const loadWeeklySummary = useCallback(
    async (dateInsideWeek: string) => {
      setLoadingWeekly(true);
      try {
        const res = await api.getWeeklySummary(dateInsideWeek);
        setWeeklySummary(res);
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Failed to load weekly salary'
        );
      } finally {
        setLoadingWeekly(false);
      }
    },
    [showToast]
  );

  const loadSummary = useCallback(
    async (month: string) => {
      setLoadingSummary(true);
      try {
        const res = await api.getSummary(month);
        setSummary(res);
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Failed to load summary'
        );
      } finally {
        setLoadingSummary(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    api
      .getCurrentSession()
      .then((info) => setAdmin(info))
      .finally(() => setAuthChecking(false));
  }, []);

  useEffect(() => {
    if (!admin) return;
    refreshHealth();
    refreshWorkers();
    refreshAdvances();
    refreshSettings();
    loadAttendance(today);
    loadWeeklySummary(today);
    loadSummary(today.slice(0, 7));
  }, [
    admin,
    refreshHealth,
    refreshWorkers,
    refreshAdvances,
    refreshSettings,
    loadAttendance,
    loadWeeklySummary,
    loadSummary,
    today,
  ]);

  const handleLogin = async (username: string, password: string) => {
    const info = await api.login(username, password);
    setAdmin(info);
    showToast('success', `Welcome back, ${info.username}`);
  };

  const handleLogout = () => {
    api.logout();
    setAdmin(null);
    setTab('dashboard');
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string
  ) => {
    const info = await api.changePassword(currentPassword, newPassword);
    setAdmin(info);
    showToast('success', 'Admin password updated');
  };

  const handleDateChange = (newDate: string) => {
    setAttendanceDate(newDate);
    loadAttendance(newDate);
  };

  const handleUpdateEntry = (workerId: string, patch: Partial<AttendanceEntry>) => {
    setEntries((prev) =>
      prev.map((e) => (e.workerId === workerId ? { ...e, ...patch } : e))
    );
    setDirty(true);
  };

  const handleMarkAllPresent = () => {
    setEntries((prev) =>
      prev.map((e) => ({
        ...e,
        status: 'Present',
        checkIn: e.checkIn || '09:00',
        checkOut: e.checkOut || '17:00',
      }))
    );
    setDirty(true);
  };

  const handleSaveAttendance = async () => {
    const records = entries
      .filter((e) => e.status !== '')
      .map((e) => ({
        workerId: e.workerId,
        status: e.status,
        shift: e.shift,
        checkIn: e.checkIn,
        checkOut: e.checkOut,
        notes: e.notes,
      }));
    if (records.length === 0) {
      showToast('error', 'Mark at least one worker before saving.');
      return;
    }

    setSavingAttendance(true);
    try {
      const res = await api.saveAttendanceBulk(attendanceDate, records);
      setDirty(false);
      showToast(
        'success',
        `Saved ${res.savedCount} records for ${attendanceDate}`
      );
      await Promise.all([
        loadAttendance(attendanceDate),
        loadTodayEntries(),
        loadWeeklySummary(weekDate),
        loadSummary(reportMonth),
        refreshHealth(),
      ]);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to save attendance'
      );
    } finally {
      setSavingAttendance(false);
    }
  };

  const handleAddWorker = async (payload: Partial<Worker>) => {
    await api.addWorker(payload);
    showToast('success', 'Worker added');
    await Promise.all([
      refreshWorkers(),
      loadAttendance(attendanceDate),
      loadTodayEntries(),
      loadWeeklySummary(weekDate),
      loadSummary(reportMonth),
      refreshHealth(),
    ]);
  };

  const handleUpdateWorker = async (id: string, payload: Partial<Worker>) => {
    await api.updateWorker(id, payload);
    showToast('success', `Worker ${id} updated`);
    await Promise.all([
      refreshWorkers(),
      loadAttendance(attendanceDate),
      loadTodayEntries(),
      loadWeeklySummary(weekDate),
      loadSummary(reportMonth),
      refreshHealth(),
    ]);
  };

  const handleImportWorkersExcel = async (file: File) => {
    try {
      const res = await api.importWorkersExcel(file);
      showToast(
        'success',
        `Imported ${res.added} new & updated ${res.updated} workers (${res.total} total)`
      );
      await Promise.all([
        refreshWorkers(),
        loadAttendance(attendanceDate),
        loadTodayEntries(),
        loadWeeklySummary(weekDate),
        loadSummary(reportMonth),
        refreshHealth(),
      ]);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to import Excel file'
      );
    }
  };

  const handleDeleteWorker = async (id: string) => {
    try {
      await api.deleteWorker(id);
      showToast('success', `Worker ${id} removed`);
      await Promise.all([
        refreshWorkers(),
        loadAttendance(attendanceDate),
        loadTodayEntries(),
        loadWeeklySummary(weekDate),
        loadSummary(reportMonth),
        refreshHealth(),
      ]);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to delete worker'
      );
    }
  };

  const handleAddAdvance = async (payload: {
    workerId: string;
    date: string;
    amount: number;
    notes: string;
  }) => {
    const res = await api.addAdvance(payload);
    showToast(
      'success',
      `Advance ₹${res.advance.amount} recorded for ${res.advance.workerName}`
    );
    await Promise.all([
      refreshAdvances(),
      loadWeeklySummary(weekDate),
      loadSummary(reportMonth),
      refreshHealth(),
    ]);
  };

  const handleDeleteAdvance = async (id: string) => {
    try {
      await api.deleteAdvance(id);
      showToast('success', `Advance ${id} deleted`);
      await Promise.all([
        refreshAdvances(),
        loadWeeklySummary(weekDate),
        loadSummary(reportMonth),
        refreshHealth(),
      ]);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to delete advance'
      );
    }
  };

  const handleWeekChange = (newDateInsideWeek: string) => {
    setWeekDate(newDateInsideWeek);
    loadWeeklySummary(newDateInsideWeek);
  };

  const handleMonthChange = (newMonth: string) => {
    setReportMonth(newMonth);
    loadSummary(newMonth);
  };

  const handleDownloadExcel = async () => {
    try {
      await api.downloadExcel();
      showToast('success', 'Excel spreadsheet exported!');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to download spreadsheet'
      );
    }
  };

  const handleExportBackup = () => {
    try {
      api.exportBackupJson();
      showToast('success', 'Backup JSON downloaded');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to export backup'
      );
    }
  };

  const handleImportBackup = async (file: File) => {
    try {
      const res = await api.importBackupJson(file);
      showToast(
        'success',
        `Restored ${res.workersCount} workers, ${res.attendanceCount} attendance & ${res.advancesCount} advances`
      );
      await Promise.all([
        refreshWorkers(),
        refreshAdvances(),
        refreshSettings(),
        loadAttendance(attendanceDate),
        loadTodayEntries(),
        loadWeeklySummary(weekDate),
        loadSummary(reportMonth),
        refreshHealth(),
      ]);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Invalid backup file'
      );
    }
  };

  const handleSaveSettings = async (payload: {
    googleSheetsUrl: string;
    autoSync: boolean;
  }) => {
    try {
      const res = await api.saveSettings(payload);
      setSettings(res.settings);
      showToast('success', 'Sync settings saved');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to save settings'
      );
    }
  };

  const handleSyncNow = async () => {
    try {
      const res = await api.syncGoogleSheets(reportMonth);
      setSettings(res.settings);
      showToast(
        'success',
        `Synced ${res.workersCount} workers & ${res.attendanceCount} rows to Google Sheets`
      );
    } catch (err) {
      await refreshSettings();
      showToast(
        'error',
        err instanceof Error ? err.message : 'Google Sheets sync failed'
      );
    }
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 text-sm text-slate-300">
        Loading Vinayaga Coir Products...
      </div>
    );
  }

  if (!admin) {
    return <LoginView onLogin={handleLogin} />;
  }

  const navItems: Array<{ id: Tab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'attendance', label: 'Mark Attendance', icon: CalendarCheck },
    { id: 'workers', label: 'Workers', icon: Users },
    { id: 'advances', label: 'Advances', icon: Wallet },
    { id: 'reports', label: 'Salary & Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Sidebar */}
      <aside className="flex flex-col border-b border-slate-200 bg-slate-900 text-slate-100 lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-5">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Vinayaga Coir Products logo"
              className="h-11 w-11 shrink-0 rounded-full bg-white object-contain p-0.5 shadow-sm"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-white">
                Vinayaga Coir Products
              </p>
              <p className="truncate text-xs text-emerald-300">
                Fibers · Ropes · Peat
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:space-y-1 lg:pb-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden space-y-2.5 border-t border-slate-800 p-4 lg:block">
          <div className="rounded-lg bg-slate-800/80 p-3">
            <p className="text-xs font-medium text-slate-300">Data Storage</p>
            <p className="mt-0.5 truncate text-xs text-emerald-400">
              Browser Storage (No Backend)
            </p>
            <button
              onClick={handleDownloadExcel}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
            >
              <Download className="h-3.5 w-3.5" />
              Export Excel (.xlsx)
            </button>
          </div>
          <div className="flex items-center gap-2.5 rounded-lg bg-slate-800/50 px-3 py-2">
            <img
              src="/owner.jpg"
              alt="G Senthilkumar"
              className="h-8 w-8 rounded-full border border-indigo-400 object-cover object-top"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">
                G Senthilkumar
              </p>
              <p className="text-[11px] text-slate-400">Company Owner</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out ({admin.username})
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 lg:p-8">
        <div className="mx-auto max-w-6xl">
          {tab === 'dashboard' && (
            <DashboardView
              today={today}
              entries={todayEntries}
              totalWorkers={workers.length}
              health={health}
              onGoToAttendance={() => setTab('attendance')}
              onGoToWorkers={() => setTab('workers')}
              onDownloadExcel={handleDownloadExcel}
            />
          )}
          {tab === 'attendance' && (
            <AttendanceView
              date={attendanceDate}
              entries={entries}
              loading={loadingAttendance}
              saving={savingAttendance}
              dirty={dirty}
              today={today}
              onDateChange={handleDateChange}
              onUpdateEntry={handleUpdateEntry}
              onMarkAllPresent={handleMarkAllPresent}
              onSave={handleSaveAttendance}
            />
          )}
          {tab === 'workers' && (
            <WorkersView
              workers={workers}
              onAdd={handleAddWorker}
              onUpdate={handleUpdateWorker}
              onDelete={handleDeleteWorker}
              onImportExcel={handleImportWorkersExcel}
            />
          )}
          {tab === 'advances' && (
            <AdvancesView
              today={today}
              workers={workers}
              advances={advances}
              onAdd={handleAddAdvance}
              onDelete={handleDeleteAdvance}
            />
          )}
          {tab === 'reports' && (
            <ReportsView
              today={today}
              weekDate={weekDate}
              weekly={weeklySummary}
              loadingWeekly={loadingWeekly}
              month={reportMonth}
              summary={summary}
              loadingMonthly={loadingSummary}
              onWeekChange={handleWeekChange}
              onMonthChange={handleMonthChange}
              onDownloadExcel={handleDownloadExcel}
            />
          )}
          {tab === 'settings' && (
            <SettingsView
              admin={admin}
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onSyncNow={handleSyncNow}
              onDownloadExcel={handleDownloadExcel}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onChangePassword={handleChangePassword}
            />
          )}
        </div>
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border bg-white px-4 py-3 text-sm font-medium shadow-lg">
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          ) : (
            <XCircle className="h-5 w-5 text-rose-600" />
          )}
          <span className="text-slate-800">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
