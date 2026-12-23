import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  HardDrive,
  KeyRound,
  RefreshCw,
  Save,
  ShieldAlert,
  Upload,
  XCircle,
} from 'lucide-react';
import { AdminInfo, AppSettings } from '../types';

interface SettingsViewProps {
  admin: AdminInfo;
  settings: AppSettings;
  onSaveSettings: (payload: {
    googleSheetsUrl: string;
    autoSync: boolean;
  }) => Promise<void>;
  onSyncNow: () => Promise<void>;
  onDownloadExcel: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => Promise<void>;
  onChangePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<void>;
}

export function SettingsView({
  admin,
  settings,
  onSaveSettings,
  onSyncNow,
  onDownloadExcel,
  onExportBackup,
  onImportBackup,
  onChangePassword,
}: SettingsViewProps) {
  const [url, setUrl] = useState(settings.googleSheetsUrl);
  const [autoSync, setAutoSync] = useState(settings.autoSync);
  const [savingSettings, setSavingSettings] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState('');

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await onChangePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(
        err instanceof Error ? err.message : 'Failed to change password.'
      );
    } finally {
      setSavingPw(false);
    }
  };

  useEffect(() => {
    setUrl(settings.googleSheetsUrl);
    setAutoSync(settings.autoSync);
  }, [settings.googleSheetsUrl, settings.autoSync]);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveSettings({ googleSheetsUrl: url.trim(), autoSync });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await onSyncNow();
    } finally {
      setSyncing(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      await onImportBackup(file);
    } finally {
      setRestoring(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Settings &amp; Backup
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          100% Frontend Mode — all data is saved directly in your browser (no
          backend or database required)
        </p>
      </div>

      {/* Browser Storage & Backup Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-700">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Data Backup &amp; Excel Export
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Your workers, attendance, and advances are saved in this
              browser&apos;s <code>localStorage</code>. Download a JSON backup
              anytime to keep a safe copy or restore on another computer.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onDownloadExcel}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Download className="h-4 w-4" />
            Export Excel (.xlsx)
          </button>

          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Save className="h-4 w-4" />
            Download Backup (.json)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={restoring}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {restoring ? 'Restoring...' : 'Restore Backup (.json)'}
          </button>
        </div>
      </div>

      {/* Google Sheets Sync Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-700">
              <CloudUpload className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Optional: Google Sheets Sync
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Send your data directly from the browser to a live Google Sheet
                using Apps Script (no backend needed).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSync}
            disabled={syncing || !settings.googleSheetsUrl}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>

        <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Google Apps Script Web App URL
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              Automatically sync to Google Sheets whenever attendance, workers,
              or advances are saved
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs text-slate-500">
              {settings.lastSyncAt ? (
                <span className="inline-flex items-center gap-1.5">
                  {settings.lastSyncStatus === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-600" />
                  )}
                  <span>
                    {settings.lastSyncMessage} (
                    {new Date(settings.lastSyncAt).toLocaleString()})
                  </span>
                </span>
              ) : (
                'Not synced yet.'
              )}
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingSettings ? 'Saving...' : 'Save Sync Settings'}
            </button>
          </div>
        </form>

        <details className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          <summary className="cursor-pointer font-semibold text-slate-800">
            How to connect a Google Sheet (3 quick steps)
          </summary>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5">
            <li>
              Create a new Google Sheet, then open{' '}
              <strong>Extensions → Apps Script</strong>.
            </li>
            <li>
              Paste the code from{' '}
              <code className="rounded bg-slate-200 px-1 py-0.5">
                google-apps-script/Code.gs
              </code>{' '}
              in this project folder and click Save.
            </li>
            <li>
              Click <strong>Deploy → New deployment → Web app</strong> (Execute
              as: <em>Me</em>, Who has access: <em>Anyone</em>), copy the URL,
              and paste it above.
            </li>
          </ol>
        </details>
      </div>

      {/* Admin Password Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-700">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Admin Login Password
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Logged in as <strong>{admin.username}</strong> (stored securely in
              this browser)
            </p>
          </div>
        </div>

        {admin.isDefaultPassword && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            You are currently using the default password (admin123). Please
            change it below.
          </div>
        )}

        <form
          onSubmit={handlePasswordSubmit}
          className="mt-5 grid max-w-xl gap-4 sm:grid-cols-2"
        >
          {pwError && (
            <div className="sm:col-span-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {pwError}
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              New Password
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingPw}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingPw ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
