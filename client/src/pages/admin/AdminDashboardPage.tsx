import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  CreditCard,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Activity,
  RefreshCw,
  Plus,
  CalendarDays,
  Megaphone,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { AdministrativeLog, Announcement, AssociationEvent } from '../../lib/types';

interface OverviewResponse {
  totalStudents: number;
  verifiedMembers: number;
  unverifiedMembers: number;
  paidSubscriptions: number;
  unpaidSubscriptions: number;
  recordedIncome: number;
  recordedExpenses: number;
  netBalance: number;
  upcomingEvents: AssociationEvent[];
  recentAnnouncements: Announcement[];
  recentActivity: AdministrativeLog[];
}

const formatUGX = (n: number) => `UGX ${n.toLocaleString('en-UG')}`;

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<OverviewResponse>('/admin/overview');
      setData(res);
    } catch (err) {
      setError((err as Error).message || 'Failed to load executive overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const today = new Date().toLocaleDateString('en-UG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const statCards = data
    ? [
        {
          label: 'Total Students',
          value: data.totalStudents.toLocaleString(),
          sub: `${data.verifiedMembers} verified · ${data.unverifiedMembers} pending`,
          icon: Users,
          color: 'text-[#00AEEF] bg-[#F0F9FF]',
        },
        {
          label: 'Paid Subscriptions',
          value: data.paidSubscriptions.toLocaleString(),
          sub: `${data.unpaidSubscriptions} unpaid`,
          icon: CreditCard,
          color: 'text-[#16A34A] bg-emerald-50',
        },
        {
          label: 'Recorded Income',
          value: formatUGX(data.recordedIncome),
          sub: 'Manual UGX ledger',
          icon: TrendingUp,
          color: 'text-[#16A34A] bg-emerald-50',
        },
        {
          label: 'Recorded Expenses',
          value: formatUGX(data.recordedExpenses),
          sub: 'Manual UGX ledger',
          icon: TrendingDown,
          color: 'text-[#C81E2B] bg-red-50',
        },
        {
          label: 'Net Treasury Balance',
          value: formatUGX(data.netBalance),
          sub: 'Income minus expenses',
          icon: DollarSign,
          color: 'text-[#0B2241] bg-[#E0F2FE]',
        },
        {
          label: 'Verified Membership Rate',
          value: data.totalStudents
            ? `${Math.round((data.verifiedMembers / data.totalStudents) * 100)}%`
            : '0%',
          sub: `${data.verifiedMembers} active verified accounts`,
          icon: CheckCircle2,
          color: 'text-[#0284C7] bg-[#F0F9FF]',
        },
      ]
    : [];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0B2241]">
            Executive Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">{today}</p>
        </div>

        <button
          onClick={loadOverview}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-[#0B2241] bg-white border border-[#E2E8F0] hover:bg-[#F1F5F9] transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-[#C81E2B] rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 h-28 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm flex items-start justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {card.label}
                  </p>
                  <p className="font-mono font-bold text-xl sm:text-2xl text-[#0B2241] mt-1">
                    {card.value}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
                </div>
                <div className={`p-3 rounded-xl shrink-0 ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm">
        <h2 className="font-display font-bold text-sm text-[#0B2241] mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#00AEEF]" /> Quick Executive Actions
        </h2>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/members"
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#0B2241] hover:bg-[#132F57] transition"
          >
            + Provision Student / CSV Import
          </Link>
          <Link
            to="/admin/news"
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#00AEEF] hover:bg-[#0284C7] transition"
          >
            + Publish News
          </Link>
          <Link
            to="/admin/blog"
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0B2241] transition"
          >
            + Write Blog Article
          </Link>
          <Link
            to="/admin/finance"
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#16A34A] hover:bg-emerald-700 transition"
          >
            + Record UGX Transaction
          </Link>
          <Link
            to="/admin/elections"
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#D99B26] hover:opacity-90 transition"
          >
            Manage Elections
          </Link>
        </div>
      </div>

      {/* Upcoming Events & Recent Announcements */}
      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-[#0B2241] flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#00AEEF]" /> Upcoming Published Events
              </h2>
              <Link to="/admin/events" className="text-xs font-semibold text-[#0284C7] hover:underline">
                Manage →
              </Link>
            </div>
            {data.upcomingEvents.length === 0 ? (
              <p className="p-6 text-xs text-slate-400">No upcoming events scheduled.</p>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {data.upcomingEvents.map((ev) => (
                  <div key={ev.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B2241] truncate">{ev.title}</p>
                      <p className="text-xs text-slate-500">
                        {ev.venue} · {ev.time}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#0284C7] shrink-0">{ev.date}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-[#0B2241] flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#00AEEF]" /> Recent Announcements
              </h2>
              <Link
                to="/admin/announcements"
                className="text-xs font-semibold text-[#0284C7] hover:underline"
              >
                Manage →
              </Link>
            </div>
            {data.recentAnnouncements.length === 0 ? (
              <p className="p-6 text-xs text-slate-400">No announcements yet.</p>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {data.recentAnnouncements.map((ann) => (
                  <div key={ann.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B2241] truncate">{ann.title}</p>
                      <p className="text-xs text-slate-500 truncate">{ann.content}</p>
                    </div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F1F5F9] text-slate-600 uppercase shrink-0">
                      {ann.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="font-display font-bold text-sm text-[#0B2241] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#00AEEF]" /> Recent Administrative Audit Log
          </h2>
          <Link to="/admin/audit-logs" className="text-xs font-semibold text-[#0284C7] hover:underline">
            Full Log →
          </Link>
        </div>

        {!data?.recentActivity?.length ? (
          <p className="p-6 text-sm text-slate-400">No recent administrative activity recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#F1F5F9] text-slate-600 uppercase tracking-wider">
                  <th className="px-5 py-3 text-left">Action</th>
                  <th className="px-5 py-3 text-left">Actor</th>
                  <th className="px-5 py-3 text-left">Collection</th>
                  <th className="px-5 py-3 text-left">Summary</th>
                  <th className="px-5 py-3 text-left">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {data.recentActivity.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3 font-mono font-semibold text-[#0284C7]">
                      {log.action}
                    </td>
                    <td className="px-5 py-3 text-[#0B2241] font-medium">{log.actorName}</td>
                    <td className="px-5 py-3 font-mono text-slate-500">{log.targetCollection}</td>
                    <td className="px-5 py-3 text-slate-600 max-w-md truncate">{log.summary}</td>
                    <td className="px-5 py-3 font-mono text-slate-400 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
