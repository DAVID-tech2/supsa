import React, { useEffect, useState } from 'react';
import { Plus, Trash2, DollarSign, TrendingUp, TrendingDown, X } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiRequest } from '../../lib/api';
import type { FinanceTransaction } from '../../lib/types';

interface FinanceResponse {
  currency: 'UGX';
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  transactions: FinanceTransaction[];
}

const formatUGX = (n: number) => `UGX ${n.toLocaleString('en-UG')}`;

export default function FinancePage() {
  const [data, setData] = useState<FinanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    type: 'subscription' as 'subscription' | 'income' | 'expense',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    paymentMethod: 'Cash / Association Receipt',
    reference: '',
    description: '',
    memberIdentifier: '',
  });

  const loadFinance = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<FinanceResponse>('/admin/finance');
      setData(res);
    } catch (err) {
      setError((err as Error).message || 'Failed to load finance ledger.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinance();
  }, []);

  const recordTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiRequest('/admin/finance', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount),
          memberIdentifier: form.memberIdentifier.trim() || undefined,
          reference: form.reference.trim() || undefined,
        }),
      });
      setModalOpen(false);
      setForm({
        type: 'subscription',
        amount: '',
        date: new Date().toISOString().slice(0, 10),
        paymentMethod: 'Cash / Association Receipt',
        reference: '',
        description: '',
        memberIdentifier: '',
      });
      await loadFinance();
    } catch (err) {
      setError((err as Error).message || 'Failed to record transaction.');
    } finally {
      setSaving(false);
    }
  };

  const deleteTransaction = async (id: string) => {
    if (!window.confirm('Remove this ledger entry?')) return;
    try {
      await apiRequest(`/admin/finance/${id}`, { method: 'DELETE' });
      await loadFinance();
    } catch (err) {
      setError((err as Error).message || 'Failed to remove entry.');
    }
  };

  const chartData = data
    ? [
        { name: 'Total Income', amount: data.totalIncome },
        { name: 'Total Expenses', amount: data.totalExpenses },
        { name: 'Net Balance', amount: Math.max(0, data.balance) },
      ]
    : [];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241]">
            Association Finance Ledger (UGX)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Internal accounting record for subscriptions, income, and expenses. No online payment gateway is integrated.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Record Transaction
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-semibold text-slate-500">Total Income</p>
                <p className="font-mono font-bold text-2xl text-[#16A34A] mt-1">
                  {formatUGX(data.totalIncome)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 text-[#16A34A]">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-semibold text-slate-500">Total Expenses</p>
                <p className="font-mono font-bold text-2xl text-[#C81E2B] mt-1">
                  {formatUGX(data.totalExpenses)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-red-50 text-[#C81E2B]">
                <TrendingDown className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-[#0B2241] text-white rounded-2xl p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-semibold text-[#E0F2FE]/70">Net Balance</p>
                <p className="font-mono font-bold text-2xl text-[#00AEEF] mt-1">
                  {formatUGX(data.balance)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#132F57] text-[#00AEEF]">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm">
            <h2 className="font-display font-bold text-sm text-[#0B2241] mb-4">
              Treasury Summary (UGX)
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val: number) => formatUGX(val)} />
                  <Bar dataKey="amount" fill="#00AEEF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading transactions...</div>
        ) : !data?.transactions.length ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No finance records entered yet.
          </div>
        ) : (
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-left">Method / Ref</th>
                <th className="px-4 py-3 text-left">Amount (UGX)</th>
                <th className="px-4 py-3 text-left">Recorded By</th>
                <th className="px-4 py-3 text-left">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {data.transactions.map((t) => (
                <tr key={t.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{t.date}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                        t.type === 'expense'
                          ? 'bg-red-50 text-[#C81E2B]'
                          : t.type === 'subscription'
                          ? 'bg-[#F0F9FF] text-[#0284C7]'
                          : 'bg-emerald-50 text-[#16A34A]'
                      }`}
                    >
                      {t.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#0B2241]">
                    {t.description}
                    {t.memberIdentifier && (
                      <span className="ml-2 font-mono text-[11px] text-[#0284C7]">
                        ({t.memberIdentifier})
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {t.paymentMethod}
                    {t.reference ? ` · ${t.reference}` : ''}
                  </td>
                  <td
                    className={`px-4 py-3 font-mono font-bold ${
                      t.type === 'expense' ? 'text-[#C81E2B]' : 'text-[#16A34A]'
                    }`}
                  >
                    {t.type === 'expense' ? '-' : '+'} {formatUGX(t.amount)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{t.recordedByName}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => deleteTransaction(t.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#C81E2B]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-[#0B2241]">
                Record Finance Entry (UGX)
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={recordTransaction} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Type *</label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        type: e.target.value as 'subscription' | 'income' | 'expense',
                      }))
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="subscription">Student Subscription</option>
                    <option value="income">General Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Amount (UGX) *
                  </label>
                  <input
                    required
                    type="number"
                    min={100}
                    value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                    placeholder="e.g. 20000"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Date *</label>
                  <input
                    required
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Payment Method *
                  </label>
                  <input
                    required
                    value={form.paymentMethod}
                    onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              {form.type === 'subscription' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Student Reg No (Optional — auto-marks subscription paid)
                  </label>
                  <input
                    value={form.memberIdentifier}
                    onChange={(e) => setForm((f) => ({ ...f, memberIdentifier: e.target.value }))}
                    placeholder="e.g. SUPSA-STU-0001"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Receipt / Voucher Reference
                </label>
                <input
                  value={form.reference}
                  onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F1F5F9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00AEEF] text-white"
                >
                  {saving ? 'Recording...' : 'Record Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

