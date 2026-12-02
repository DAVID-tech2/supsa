import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';
import type { LibraryResource } from '../../lib/types';

export default function LibraryAdminPage() {
  const [items, setItems] = useState<LibraryResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LibraryResource | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Lecture Notes',
    courseUnit: '',
    fileUrl: '',
    fileName: '',
    fileType: 'PDF',
    status: 'published' as 'draft' | 'published',
    visibility: 'public' as 'public' | 'members',
  });

  const loadItems = async () => {
    setLoading(true);
    try {
      const list = await apiRequest<LibraryResource[]>('/admin/library');
      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      setError((err as Error).message || 'Failed to load library items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      category: 'Lecture Notes',
      courseUnit: '',
      fileUrl: '',
      fileName: '',
      fileType: 'PDF',
      status: 'published',
      visibility: 'public',
    });
    setModalOpen(true);
  };

  const openEdit = (item: LibraryResource) => {
    setEditing(item);
    setForm({
      title: item.title,
      description: item.description,
      category: item.category,
      courseUnit: item.courseUnit,
      fileUrl: item.fileUrl,
      fileName: item.fileName,
      fileType: item.fileType,
      status: item.status,
      visibility:
        item.visibility ||
        (item.category.toLowerCase().includes('public') ? 'public' : 'members'),
    });
    setModalOpen(true);
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fileUrl.trim()) {
      setError('Please upload or provide a resource file URL.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = { ...form, fileName: form.fileName || 'resource.pdf' };
      if (editing) {
        await apiRequest(`/admin/library/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/admin/library', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadItems();
    } catch (err) {
      setError((err as Error).message || 'Failed to save resource.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Delete this library resource?')) return;
    try {
      await apiRequest(`/admin/library/${id}`, { method: 'DELETE' });
      await loadItems();
    } catch (err) {
      setError((err as Error).message || 'Delete failed.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241]">
            Academic Library Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Publish notes, past papers, textbooks, and clinical pharmacy guides.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Resource
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading library...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">No library items yet.</div>
        ) : (
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Title</th>
                <th className="px-4 py-3 text-left">Course Unit</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Visibility</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {items.map((item) => {
                const isPublic =
                  item.status === 'published' &&
                  (item.visibility === 'public' ||
                    (!item.visibility && item.category.toLowerCase().includes('public')));
                const badgeLabel =
                  item.status === 'draft'
                    ? 'Draft'
                    : isPublic
                    ? 'Public + Portal'
                    : 'Portal Only';
                const badgeCls =
                  item.status === 'draft'
                    ? 'bg-slate-100 text-slate-600'
                    : isPublic
                    ? 'bg-emerald-50 text-[#16A34A]'
                    : 'bg-[#F0F9FF] text-[#0284C7]';
                return (
                <tr key={item.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-medium text-[#0B2241]">{item.title}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[#0284C7]">{item.courseUnit}</td>
                  <td className="px-4 py-3 text-slate-600">{item.category}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${badgeCls}`}
                    >
                      {badgeLabel}
                    </span>
                  </td>
                  <td className="px-4 py-3 flex gap-2">
                    <button
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#00AEEF]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => remove(item.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#C81E2B]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
                );
              })}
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
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-[#0B2241]">
                {editing ? 'Edit Library Resource' : 'Add Library Resource'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveItem} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Course Unit *
                  </label>
                  <input
                    required
                    value={form.courseUnit}
                    onChange={(e) => setForm((f) => ({ ...f, courseUnit: e.target.value }))}
                    placeholder="e.g. PHA 1102"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="Lecture Notes">Lecture Notes</option>
                    <option value="Textbook">Textbook</option>
                    <option value="Past Paper">Past Paper</option>
                    <option value="Clinical Guideline">Clinical Guideline</option>
                    <option value="Public Academic">Public Academic (Visible on Public Site)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <MediaUploadInput
                label="Study File"
                value={form.fileUrl}
                onChange={(url, name) =>
                  setForm((f) => ({ ...f, fileUrl: url, fileName: name || f.fileName }))
                }
                folder="/supsa/library"
                accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
              />
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Visibility &amp; Publishing
                </label>
                <select
                  value={form.status === 'draft' ? 'draft' : form.visibility}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'draft') {
                      setForm((f) => ({ ...f, status: 'draft', visibility: 'members' }));
                    } else {
                      setForm((f) => ({
                        ...f,
                        status: 'published',
                        visibility: val as 'public' | 'members',
                      }));
                    }
                  }}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                >
                  <option value="public">Public Website (Resources) &amp; Members Portal</option>
                  <option value="members">Members Portal Only (Logged-In)</option>
                  <option value="draft">Draft (Hidden — Admin Only)</option>
                </select>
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
                  {saving ? 'Saving...' : 'Save Resource'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
