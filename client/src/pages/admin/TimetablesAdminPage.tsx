import React, { useEffect, useState } from 'react';
import { Plus, Trash2, ExternalLink, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';
import type { TimetableItem } from '../../lib/types';

export default function TimetablesAdminPage() {
  const [timetables, setTimetables] = useState<TimetableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    academicYear: '2025/2026',
    semester: 'Semester 1',
    classGroup: 'Year 1',
    fileUrl: '',
    fileName: '',
    status: 'published' as 'draft' | 'published',
  });

  const loadTimetables = async () => {
    setLoading(true);
    try {
      const list = await apiRequest<TimetableItem[]>('/admin/timetables');
      setTimetables(Array.isArray(list) ? list : []);
    } catch (err) {
      setError((err as Error).message || 'Failed to load timetables.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimetables();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fileUrl.trim()) {
      setError('Please upload a timetable PDF or image.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await apiRequest('/admin/timetables', {
        method: 'POST',
        body: JSON.stringify({ ...form, fileName: form.fileName || 'timetable.pdf' }),
      });
      setModalOpen(false);
      setForm({
        title: '',
        description: '',
        academicYear: '2025/2026',
        semester: 'Semester 1',
        classGroup: 'Year 1',
        fileUrl: '',
        fileName: '',
        status: 'published',
      });
      await loadTimetables();
    } catch (err) {
      setError((err as Error).message || 'Failed to create timetable.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this timetable?')) return;
    try {
      await apiRequest(`/admin/timetables/${id}`, { method: 'DELETE' });
      await loadTimetables();
    } catch (err) {
      setError((err as Error).message || 'Failed to delete timetable.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241]">Timetables</h1>
          <p className="text-sm text-slate-600 mt-1">
            Publish official academic lecture and laboratory schedules.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Publish Timetable
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading timetables...</div>
        ) : timetables.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">No timetables uploaded yet.</div>
        ) : (
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Title</th>
                <th className="px-4 py-3 text-left">Class Group</th>
                <th className="px-4 py-3 text-left">Semester / Year</th>
                <th className="px-4 py-3 text-left">Uploaded By</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {timetables.map((t) => (
                <tr key={t.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-medium text-[#0B2241]">{t.title}</td>
                  <td className="px-4 py-3 text-slate-600">{t.classGroup}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {t.semester} · {t.academicYear}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{t.uploadedByName}</td>
                  <td className="px-4 py-3 flex items-center gap-2">
                    <a
                      href={t.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0F9FF] text-[#0284C7] text-xs font-semibold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> View
                    </a>
                    <button
                      onClick={() => handleDelete(t.id)}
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
              <h2 className="font-display font-bold text-lg text-[#0B2241]">Publish Timetable</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Class *</label>
                  <input
                    required
                    value={form.classGroup}
                    onChange={(e) => setForm((f) => ({ ...f, classGroup: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Semester *
                  </label>
                  <input
                    required
                    value={form.semester}
                    onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Year *</label>
                  <input
                    required
                    value={form.academicYear}
                    onChange={(e) => setForm((f) => ({ ...f, academicYear: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description *
                </label>
                <input
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <MediaUploadInput
                label="Timetable File"
                value={form.fileUrl}
                onChange={(url, name) =>
                  setForm((f) => ({ ...f, fileUrl: url, fileName: name || f.fileName }))
                }
                folder="/supsa/timetables"
                accept=".pdf,image/*"
              />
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
                  {saving ? 'Publishing...' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
