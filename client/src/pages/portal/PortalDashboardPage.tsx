import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Calendar,
  Megaphone,
  Vote,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { apiRequest } from '../../lib/api';
import type {
  Announcement,
  LecturerProfile,
  NotificationItem,
  StudentProfile,
} from '../../lib/types';

interface PortalDashboardResponse {
  student: StudentProfile | null;
  lecturer: LecturerProfile | null;
  recentAnnouncements: Announcement[];
  recentNotifications: NotificationItem[];
  unreadNotificationsCount: number;
  timetablesCount: number;
  libraryCount: number;
  votingAvailable: boolean;
}

export default function PortalDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<PortalDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<PortalDashboardResponse>('/portal/dashboard')
      .then(setData)
      .catch((err) => setError((err as Error).message || 'Failed to load portal dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  const firstName = user?.fullName?.split(' ')[0] || 'Member';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0B2241]">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            SUPSA Members Portal ·{' '}
            <span className="font-mono text-[#0284C7]">{user?.identifier}</span>
          </p>
        </div>

        {data?.student && (
          <div className="flex flex-wrap gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                data.student.membershipVerified
                  ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              {data.student.membershipVerified ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5" />
              )}
              {data.student.membershipVerified ? 'Verified Member' : 'Pending Verification'}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                data.student.subscriptionStatus === 'paid'
                  ? 'bg-[#F0F9FF] text-[#0284C7] border border-[#E0F2FE]'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              Subscription: {data.student.subscriptionStatus.toUpperCase()}
            </span>
          </div>
        )}
      </div>

      {data?.votingAvailable && (
        <Link
          to="/portal/elections"
          className="flex items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#0B2241] to-[#132F57] text-white p-5 shadow-md border border-[#00AEEF]/40 hover:border-[#00AEEF] transition"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#00AEEF] text-white flex items-center justify-center shrink-0">
              <Vote className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-base">
                SUPSA Election Voting is Now Open
              </p>
              <p className="text-xs text-[#E0F2FE]/80 mt-0.5">
                You are eligible to cast an anonymous secret ballot. Click here to review candidates and vote.
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-[#00AEEF] shrink-0" />
        </Link>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 h-24 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-[#C81E2B]">
          {error}
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              to="/portal/notifications"
              className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm hover:border-[#00AEEF] transition flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-[#F0F9FF] text-[#00AEEF] flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <p className="font-mono font-bold text-2xl text-[#0B2241]">
                  {data.unreadNotificationsCount}
                </p>
                <p className="text-xs text-slate-500">Unread Notifications</p>
              </div>
            </Link>

            <Link
              to="/portal/timetables"
              className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm hover:border-[#00AEEF] transition flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#16A34A] flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <p className="font-mono font-bold text-2xl text-[#0B2241]">
                  {data.timetablesCount}
                </p>
                <p className="text-xs text-slate-500">Published Timetables</p>
              </div>
            </Link>

            <Link
              to="/portal/library"
              className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm hover:border-[#00AEEF] transition flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#D99B26] flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="font-mono font-bold text-2xl text-[#0B2241]">
                  {data.libraryCount}
                </p>
                <p className="text-xs text-slate-500">Library Materials</p>
              </div>
            </Link>

            <Link
              to="/portal/elections"
              className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm hover:border-[#00AEEF] transition flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-[#0B2241]/10 text-[#0B2241] flex items-center justify-center">
                <Vote className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display font-bold text-lg text-[#0B2241]">
                  {data.votingAvailable ? 'Open' : 'None'}
                </p>
                <p className="text-xs text-slate-500">Active Election</p>
              </div>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Notifications */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-[#0B2241] flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#00AEEF]" /> Recent Notifications
                </h2>
                <Link
                  to="/portal/notifications"
                  className="text-xs font-semibold text-[#0284C7] hover:underline"
                >
                  View all →
                </Link>
              </div>

              {data.recentNotifications.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">
                  No notifications yet.
                </div>
              ) : (
                <div className="divide-y divide-[#F1F5F9]">
                  {data.recentNotifications.map((n) => {
                    const isRead = user ? n.readByUids.includes(user.uid) : true;
                    return (
                      <div key={n.id} className="p-4 flex items-start gap-3">
                        <span
                          className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                            isRead ? 'bg-slate-200' : 'bg-[#00AEEF]'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#0B2241] truncate">
                            {n.title}
                          </p>
                          <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                            {n.message}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400 mt-1">
                            {new Date(n.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Portal Announcements */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0]">
                <h2 className="font-display font-bold text-base text-[#0B2241] flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#00AEEF]" /> Member Announcements
                </h2>
              </div>

              {data.recentAnnouncements.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">
                  No portal announcements yet.
                </div>
              ) : (
                <div className="divide-y divide-[#F1F5F9]">
                  {data.recentAnnouncements.map((a) => (
                    <div key={a.id} className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#0B2241]">{a.title}</p>
                        <span className="text-[11px] font-mono text-slate-400">
                          {new Date(a.publishedAt || a.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-3">{a.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
