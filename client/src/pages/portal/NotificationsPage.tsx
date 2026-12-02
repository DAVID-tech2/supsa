import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Circle } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { NotificationItem } from '../../lib/types';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = () => {
    setLoading(true);
    apiRequest<NotificationItem[]>('/portal/notifications')
      .then((list) => setNotifications(Array.isArray(list) ? list : []))
      .catch((err) => setError((err as Error).message || 'Failed to load notifications.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markRead = async (id: string) => {
    try {
      await apiRequest(`/portal/notifications/${id}/read`, { method: 'POST' });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    await Promise.all(
      unread.map((n) =>
        apiRequest(`/portal/notifications/${n.id}/read`, { method: 'POST' }).catch(() => {})
      )
    );
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241]">Notifications</h1>
          <p className="text-sm text-slate-600 mt-1">
            Official SUPSA alerts, timetable releases, and academic updates.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B2241] hover:bg-[#132F57] text-white text-xs font-semibold px-4 py-2 transition"
          >
            <CheckCheck className="w-4 h-4 text-[#00AEEF]" /> Mark all as read ({unreadCount})
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-[#E2E8F0] rounded-2xl p-5 h-24 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-[#C81E2B] rounded-xl p-4 text-sm">
          {error}
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-14 text-center">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">You have no notifications yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && markRead(n.id)}
              className={`bg-white rounded-2xl border p-5 transition ${
                n.isRead
                  ? 'border-[#E2E8F0] opacity-85'
                  : 'border-[#00AEEF] border-l-4 shadow-sm cursor-pointer hover:bg-[#F0F9FF]/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {!n.isRead && (
                    <Circle className="w-2.5 h-2.5 fill-[#00AEEF] text-[#00AEEF] mt-1.5 shrink-0" />
                  )}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-bold text-sm text-[#0B2241]">
                        {n.title}
                      </h3>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-[#F1F5F9] text-slate-600">
                        {n.type}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-slate-400 shrink-0">
                  {new Date(n.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

