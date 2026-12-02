import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Megaphone } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';
import type { Announcement } from '../../lib/types';

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    content: '',
    audience: 'both' as 'public' | 'portal' | 'both',
    status: 'published' as 'draft' | 'published',
    isActiveTicker: true,
    imageUrl: '',
  });

  const loadAnnouncements = async () => {
    setLoading(true);
    try {
      const list = await apiRequest<Announcement[]>('/admin/announcements');
      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      setError((err as Error).message || 'Failed to load announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      content: '',
      audience: 'both',
      status: 'published',
      isActiveTicker: true,
      imageUrl: '',
    });
    setModalOpen(true);
  };

  const openEdit = (a: Announcement) => {
    setEditing(a);
    setForm({
      title: a.title,
      content: a.content,
      audience: a.audience,
      status: a.status,
      isActiveTicker: a.isActiveTicker,
      imageUrl: a.imageUrl || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await apiRequest(`/admin/announcements/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
      } else {
        await apiRequest('/admin/announcements', {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      setModalOpen(false);
      await loadAnnouncements();
    } catch (err) {
      setError((err as Error).message || 'Failed to save announcement.');
    } finally {
      setSaving(false);
    }
  };

  const toggleTicker = async (a: Announcement) => {
    try {
      await apiRequest(`/admin/announcements/${a.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActiveTicker: !a.isActiveTicker }),
      });
      await loadAnnouncements();
    } catch (err) {
      setError((err as Error).message || 'Failed to update ticker state.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await apiRequest(`/admin/announcements/${id}`, { method: 'DELETE' });
      await loadAnnouncements();
    } catch (err) {
      setError((err as Error).message || 'Failed to delete announcement.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241]">
            Announcements & Top Ticker
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Control moving public ticker announcements and internal member portal alerts.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> New Announcement
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading announcements...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400 space-y-2">
            <Megaphone className="w-8 h-8 text-slate-300 mx-auto" />
            <p>No announcements yet.</p>
          </div>
        ) : (
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Title & Message</th>
                <th className="px-4 py-3 text-left">Audience</th>
                <th className="px-4 py-3 text-left">Ticker</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {items.map((a) => (
                <tr key={a.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 max-w-md">
                    <p className="font-semibold text-[#0B2241]">{a.title}</p>
                    <p className="text-xs text-slate-500 line-clamp-1">{a.content}</p>
                  </td>
                  <td className="px-4 py-3 capitalize font-mono text-xs text-slate-600">
                    {a.audience}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleTicker(a)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        a.isActiveTicker
                          ? 'bg-[#F0F9FF] text-[#0284C7] border border-[#E0F2FE]'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {a.isActiveTicker ? 'Active Ticker' : 'Off'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                        a.status === 'published'
                          ? 'bg-emerald-50 text-[#16A34A]'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 flex items-center gap-2">
                    <button
                      onClick={() => openEdit(a)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#00AEEF]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(a.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#C81E2B]"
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
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-[#0B2241]">
                {editing ? 'Edit Announcement' : 'New Announcement'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Announcement Text *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Audience
                  </label>
                  <select
                    value={form.audience}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        audience: e.target.value as 'public' | 'portal' | 'both',
                      }))
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="both">Both Public & Portal</option>
                    <option value="public">Public Website Only</option>
                    <option value="portal">Members Portal Only</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as 'draft' | 'published' }))
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>
              <MediaUploadInput
                label="Image (Optional)"
                value={form.imageUrl}
                onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
                folder="/supsa/announcements"
              />
              <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2241] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActiveTicker}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, isActiveTicker: e.target.checked }))
                  }
                />
                Show in Homepage Moving Announcement Ticker
              </label>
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
                  {saving ? 'Saving...' : 'Save Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

