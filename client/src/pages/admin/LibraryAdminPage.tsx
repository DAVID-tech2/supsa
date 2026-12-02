import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, X, BookOpen, Lock, Globe } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';
import {
  ACADEMIC_YEARS,
  BPHARM_CATEGORIES,
  RESOURCE_TYPES,
  SEMESTERS,
  getResourceTypeBadgeClass,
  getSubtopicsForCategory,
} from '../../lib/bpharmTaxonomy';
import type { LibraryResource } from '../../lib/types';

const DEFAULT_CATEGORY = BPHARM_CATEGORIES[0];
const DEFAULT_SUBTOPIC = getSubtopicsForCategory(DEFAULT_CATEGORY)[0] || '';

export default function LibraryAdminPage() {
  const [items, setItems] = useState<LibraryResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LibraryResource | null>(null);
  const [saving, setSaving] = useState(false);
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterType, setFilterType] = useState('all');

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: DEFAULT_CATEGORY,
    subtopic: DEFAULT_SUBTOPIC,
    resourceType: RESOURCE_TYPES[0] as string,
    academicYear: 'Year 1',
    semester: 'Semester I',
    courseUnit: '',
    fileUrl: '',
    fileName: '',
    fileType: 'PDF',
    fileSize: '',
    status: 'published' as 'draft' | 'published',
    accessLevel: 'public' as 'public' | 'members_only',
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
    setError(null);
    setForm({
      title: '',
      description: '',
      category: DEFAULT_CATEGORY,
      subtopic: DEFAULT_SUBTOPIC,
      resourceType: RESOURCE_TYPES[0],
      academicYear: 'Year 1',
      semester: 'Semester I',
      courseUnit: '',
      fileUrl: '',
      fileName: '',
      fileType: 'PDF',
      fileSize: '',
      status: 'published',
      accessLevel: 'public',
    });
    setModalOpen(true);
  };

  const openEdit = (item: LibraryResource) => {
    setEditing(item);
    setError(null);
    const cat = BPHARM_CATEGORIES.includes(item.category)
      ? item.category
      : DEFAULT_CATEGORY;
    const subs = getSubtopicsForCategory(cat);
    const sub = item.subtopic && subs.includes(item.subtopic) ? item.subtopic : subs[0] || '';
    const isPublic =
      item.accessLevel === 'public' ||
      item.visibility === 'public' ||
      (!item.accessLevel && !item.visibility && item.category.toLowerCase().includes('public'));

    setForm({
      title: item.title,
      description: item.description,
      category: cat,
      subtopic: sub,
      resourceType: item.resourceType || RESOURCE_TYPES[0],
      academicYear: item.academicYear || 'General / All Years',
      semester: item.semester || 'N/A',
      courseUnit: item.courseUnit || '',
      fileUrl: item.fileUrl,
      fileName: item.fileName,
      fileType: item.fileType || 'PDF',
      fileSize: item.fileSize || '',
      status: item.status,
      accessLevel: isPublic ? 'public' : 'members_only',
    });
    setModalOpen(true);
  };

  const handleCategoryChange = (newCategory: string) => {
    const subs = getSubtopicsForCategory(newCategory);
    setForm((f) => ({
      ...f,
      category: newCategory,
      subtopic: subs[0] || '',
    }));
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fileUrl.trim()) {
      setError('Please upload a PDF/file or paste a Google Drive / external URL.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        fileName: form.fileName || 'resource.pdf',
        visibility: form.accessLevel === 'public' ? 'public' : 'members',
      };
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
    if (!window.confirm('Delete this academic library resource?')) return;
    try {
      await apiRequest(`/admin/library/${id}`, { method: 'DELETE' });
      await loadItems();
    } catch (err) {
      setError((err as Error).message || 'Delete failed.');
    }
  };

  const subtopics = getSubtopicsForCategory(form.category);
  const filteredItems = items.filter((item) => {
    const matchCat = filterCategory === 'all' || item.category === filterCategory;
    const matchType = filterType === 'all' || item.resourceType === filterType;
    return matchCat && matchType;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241] flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[#00AEEF]" /> BPharm Academic Library &amp; Past Papers
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload textbooks, past papers, lecture notes, and Uganda national guidelines organized by the 8 core BPharm curriculum disciplines.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" /> Upload Book / Past Paper
        </button>
      </div>

      {/* Quick Admin Filters */}
      <div className="flex flex-wrap gap-3 items-center bg-white rounded-2xl border border-[#E2E8F0] p-4">
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs sm:text-sm bg-white text-[#0B2241]"
        >
          <option value="all">All 8 BPharm Disciplines ({items.length})</option>
          {BPHARM_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs sm:text-sm bg-white text-[#0B2241]"
        >
          <option value="all">All Resource Types</option>
          {RESOURCE_TYPES.map((rt) => (
            <option key={rt} value={rt}>
              {rt}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading library...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No library resources match the selected filter yet.
          </div>
        ) : (
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Title</th>
                <th className="px-4 py-3 text-left">Discipline &amp; Subtopic</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">Year / Sem</th>
                <th className="px-4 py-3 text-left">Access</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filteredItems.map((item) => {
                const isPublic =
                  item.status === 'published' &&
                  (item.accessLevel === 'public' ||
                    item.visibility === 'public' ||
                    (!item.accessLevel &&
                      !item.visibility &&
                      item.category.toLowerCase().includes('public')));
                return (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0B2241]">{item.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {[item.courseUnit, item.fileSize].filter(Boolean).join(' · ') || item.fileType}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0B2241] text-xs">{item.category}</p>
                      {item.subtopic && (
                        <p className="text-[11px] text-slate-500">{item.subtopic}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getResourceTypeBadgeClass(
                          item.resourceType
                        )}`}
                      >
                        {item.resourceType || 'Textbook / Reference'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <span className="font-mono">{item.academicYear || 'All Years'}</span>
                      {item.semester && item.semester !== 'N/A' && (
                        <span className="block text-[11px] text-slate-400">{item.semester}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {item.status === 'draft' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                          Draft
                        </span>
                      ) : isPublic ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-[#16A34A]">
                          <Globe className="w-3 h-3" /> Public + Portal
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F0F9FF] text-[#0284C7]">
                          <Lock className="w-3 h-3" /> Members Only
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEdit(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#00AEEF]"
                          title="Edit resource"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => remove(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#C81E2B]"
                          title="Delete resource"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-[#0B2241]">
                {editing ? 'Edit BPharm Academic Resource' : 'Upload Textbook, Past Paper or Guide'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveItem} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Katzung Basic & Clinical Pharmacology 15th Ed"
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Curriculum Discipline (Category) *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    {BPHARM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Subtopic *
                  </label>
                  <select
                    value={form.subtopic}
                    onChange={(e) => setForm((f) => ({ ...f, subtopic: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    {subtopics.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Resource Type *
                  </label>
                  <select
                    value={form.resourceType}
                    onChange={(e) => setForm((f) => ({ ...f, resourceType: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    {RESOURCE_TYPES.map((rt) => (
                      <option key={rt} value={rt}>
                        {rt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Academic Year *
                  </label>
                  <select
                    value={form.academicYear}
                    onChange={(e) => setForm((f) => ({ ...f, academicYear: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    {ACADEMIC_YEARS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Semester
                  </label>
                  <select
                    value={form.semester}
                    onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    {SEMESTERS.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Course Unit Code (Optional)
                  </label>
                  <input
                    value={form.courseUnit}
                    onChange={(e) => setForm((f) => ({ ...f, courseUnit: e.target.value }))}
                    placeholder="e.g. PHA 2104"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    File Size (Auto-filled on upload)
                  </label>
                  <input
                    value={form.fileSize}
                    onChange={(e) => setForm((f) => ({ ...f, fileSize: e.target.value }))}
                    placeholder="e.g. 12.4 MB (optional for Drive links)"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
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
                  placeholder="Brief summary of the textbook, past paper year, or guideline coverage..."
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>

              <MediaUploadInput
                label="Upload PDF/File (up to 25 MB) or Paste Google Drive Link *"
                value={form.fileUrl}
                onChange={(url, name, size) =>
                  setForm((f) => ({
                    ...f,
                    fileUrl: url,
                    fileName: name || f.fileName,
                    fileSize: size || f.fileSize,
                  }))
                }
                folder="/supsa/library"
                accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
              />

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Access Level &amp; Publishing
                </label>
                <select
                  value={form.status === 'draft' ? 'draft' : form.accessLevel}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'draft') {
                      setForm((f) => ({ ...f, status: 'draft', accessLevel: 'members_only' }));
                    } else {
                      setForm((f) => ({
                        ...f,
                        status: 'published',
                        accessLevel: val as 'public' | 'members_only',
                      }));
                    }
                  }}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                >
                  <option value="public">
                    Public Website (/resources) &amp; Members Portal
                  </option>
                  <option value="members_only">
                    Members Portal Only (Shown Locked on /resources Until Sign-In)
                  </option>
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
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00AEEF] hover:bg-[#0284C7] text-white"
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
