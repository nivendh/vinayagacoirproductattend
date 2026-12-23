import { FormEvent, useMemo, useState } from 'react';
import { IndianRupee, Plus, Search, Trash2, Wallet } from 'lucide-react';
import { AdvanceRecord, Worker } from '../types';

interface AdvancesViewProps {
  today: string;
  workers: Worker[];
  advances: AdvanceRecord[];
  onAdd: (payload: {
    workerId: string;
    date: string;
    amount: number;
    notes: string;
  }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function AdvancesView({
  today,
  workers,
  advances,
  onAdd,
  onDelete,
}: AdvancesViewProps) {
  const activeWorkers = useMemo(
    () => workers.filter((w) => w.status === 'Active'),
    [workers]
  );

  const [workerId, setWorkerId] = useState(activeWorkers[0]?.id || '');
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return advances;
    return advances.filter(
      (a) =>
        a.workerName.toLowerCase().includes(q) ||
        a.workerId.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q) ||
        a.date.includes(q)
    );
  }, [advances, search]);

  const totalAdvance = filtered.reduce(
    (sum, a) => sum + (Number(a.amount) || 0),
    0
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const selectedWorker = workerId || activeWorkers[0]?.id;
    if (!selectedWorker) {
      setError('Please select a worker.');
      return;
    }
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setError('Enter a valid advance amount greater than 0.');
      return;
    }
    setSubmitting(true);
    try {
      await onAdd({
        workerId: selectedWorker,
        date,
        amount: amt,
        notes: notes.trim(),
      });
      setAmount('');
      setNotes('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save advance entry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (adv: AdvanceRecord) => {
    if (
      !confirm(
        `Delete advance ₹${adv.amount} for ${adv.workerName} (${adv.date})?`
      )
    )
      return;
    await onDelete(adv.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Salary Advances
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Record prior advances taken by workers — automatically deducted from{' '}
            <strong>Weekly</strong> &amp; <strong>Monthly</strong> salary
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900">
          <Wallet className="h-4 w-4 text-amber-700" />
          Total Listed: ₹{totalAdvance.toLocaleString('en-IN')}
        </div>
      </div>

      {/* Add Advance Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Plus className="h-4 w-4 text-amber-600" />
          Record New Advance
        </h2>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Worker
            </label>
            <select
              value={workerId || activeWorkers[0]?.id || ''}
              onChange={(e) => setWorkerId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {activeWorkers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Date Given
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Amount (₹)
            </label>
            <div className="relative">
              <IndianRupee className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="number"
                min="1"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500"
                className="w-full rounded-lg border border-slate-300 py-2 pl-8 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Reason / Note
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Medical, Personal"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting || activeWorkers.length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting ? 'Saving...' : 'Add Advance'}
            </button>
          </div>
        </div>
      </form>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search worker, date or reason..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm shadow-sm focus:border-indigo-500 focus:outline-none"
        />
      </div>

      {/* Advance History Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Worker</th>
                <th className="px-5 py-3">Reason / Notes</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-slate-500"
                  >
                    No salary advances recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((adv) => (
                  <tr key={adv.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-medium text-slate-700">
                      {adv.date}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {adv.workerName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {adv.workerId} · {adv.id}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {adv.notes || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-amber-700">
                      ₹{Number(adv.amount).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => handleDelete(adv)}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete advance"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
