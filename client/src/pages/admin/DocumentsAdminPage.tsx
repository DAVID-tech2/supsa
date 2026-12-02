import React, { useEffect, useState } from 'react';
import { Plus, Trash2, ExternalLink, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';
import type { OfficialDocument } from '../../lib/types';

export default function DocumentsAdminPage() {
  const [documents, setDocuments] = useState<OfficialDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'official' as 'constitution' | 'minutes' | 'report' | 'official' | 'academic',
    visibility: 'members' as 'public' | 'members' | 'executive',
    fileUrl: '',
    fileName: '',
    description: '',
  });

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const list = await apiRequest<OfficialDocument[]>('/admin/documents');
      setDocuments(Array.isArray(list) ? list : []);
    } catch (err) {
      setError((err as Error).message || 'Failed to load official documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fileUrl.trim()) {
      setError('Please upload a document file or paste a URL.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await apiRequest('/admin/documents', {
        method: 'POST',
        body: JSON.stringify({ ...form, fileName: form.fileName || 'document.pdf' }),
      });
      setModalOpen(false);
      setForm({
        title: '',
        category: 'official',
        visibility: 'members',
        fileUrl: '',
        fileName: '',
        description: '',
      });
      await loadDocuments();
    } catch (err) {
      setError((err as Error).message || 'Failed to upload document.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await apiRequest(`/admin/documents/${id}`, { method: 'DELETE' });
      await loadDocuments();
    } catch (err) {
      setError((err as Error).message || 'Failed to delete document.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241]">Official Documents</h1>
          <p className="text-sm text-slate-600 mt-1">
            Store constitutions, general assembly minutes, executive reports, and official circulars with visibility controls.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Upload Document
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No official documents uploaded yet.
          </div>
        ) : (
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Title</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Visibility</th>
                <th className="px-4 py-3 text-left">Uploaded By</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {documents.map((d) => (
                <tr key={d.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-medium text-[#0B2241]">{d.title}</td>
                  <td className="px-4 py-3 capitalize text-slate-600">{d.category}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono uppercase bg-[#F0F9FF] text-[#0284C7]">
                      {d.visibility}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{d.uploadedByName}</td>
                  <td className="px-4 py-3 flex items-center gap-2">
                    <a
                      href={d.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0F9FF] text-[#0284C7] text-xs font-semibold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> View
                    </a>
                    <button
                      onClick={() => handleDelete(d.id)}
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
                Upload Official Document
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        category: e.target.value as OfficialDocument['category'],
                      }))
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="constitution">Constitution</option>
                    <option value="minutes">Minutes</option>
                    <option value="report">Report</option>
                    <option value="official">Official Circular</option>
                    <option value="academic">Academic Policy</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Visibility
                  </label>
                  <select
                    value={form.visibility}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        visibility: e.target.value as OfficialDocument['visibility'],
                      }))
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="public">Public Website (Resources) &amp; Members Portal</option>
                    <option value="members">Members Portal Only (Logged-In)</option>
                    <option value="draft">Draft (Hidden — Admin Only)</option>
                    <option value="executive">Executive Only</option>
                  </select>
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
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <MediaUploadInput
                label="Document File"
                value={form.fileUrl}
                onChange={(url, name) =>
                  setForm((f) => ({ ...f, fileUrl: url, fileName: name || f.fileName }))
                }
                folder="/supsa/documents"
                accept=".pdf,.doc,.docx,image/*"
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
                  {saving ? 'Uploading...' : 'Save Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

