import React, { useEffect, useState } from 'react';
import { Bot, Plus, Trash2, X, Sparkles } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { PharmifyDocument } from '../../lib/types';

export default function PharmifyAdminPage() {
  const [docs, setDocs] = useState<PharmifyDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    sourceType: 'manual' as PharmifyDocument['sourceType'],
    accessLevel: 'public' as PharmifyDocument['accessLevel'],
    rawText: '',
  });

  const loadDocs = async () => {
    setLoading(true);
    try {
      const list = await apiRequest<PharmifyDocument[]>('/admin/pharmify/docs');
      setDocs(Array.isArray(list) ? list : []);
    } catch (err) {
      setError((err as Error).message || 'Failed to load Mr Supsa knowledge documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const indexDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiRequest('/admin/pharmify/docs', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setModalOpen(false);
      setForm({ title: '', sourceType: 'manual', accessLevel: 'public', rawText: '' });
      await loadDocs();
    } catch (err) {
      setError((err as Error).message || 'Failed to index document.');
    } finally {
      setSaving(false);
    }
  };

  const removeDoc = async (id: string) => {
    if (!window.confirm('Remove this document and its RAG chunks from Mr Supsa?')) return;
    try {
      await apiRequest(`/admin/pharmify/docs/${id}`, { method: 'DELETE' });
      await loadDocs();
    } catch (err) {
      setError((err as Error).message || 'Failed to delete document.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241]">
            Mr Supsa AI — RAG Knowledge Base
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Index SUPSA constitutions, policies, FAQs, and pharmacy academic briefs with role-based access filtering.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Index New Knowledge Doc
        </button>
      </div>

      <div className="rounded-2xl bg-[#F0F9FF] border border-[#E0F2FE] p-4 flex items-start gap-3 text-xs text-slate-700">
        <Sparkles className="w-4 h-4 text-[#D99B26] shrink-0 mt-0.5" />
        <p>
          Documents added here are automatically chunked and embedded (Gemini primary + keyword hybrid fallback). Mr Supsa enforces the configured access level (Public, Student, Lecturer, or Admin) before answering any prompt.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Loading indexed documents...
          </div>
        ) : docs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400 space-y-2">
            <Bot className="w-8 h-8 text-slate-300 mx-auto" />
            <p>No RAG knowledge documents indexed yet.</p>
          </div>
        ) : (
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Title</th>
                <th className="px-4 py-3 text-left">Source Type</th>
                <th className="px-4 py-3 text-left">Access Level</th>
                <th className="px-4 py-3 text-left">Uploaded By</th>
                <th className="px-4 py-3 text-left">Indexed On</th>
                <th className="px-4 py-3 text-left">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {docs.map((d) => (
                <tr key={d.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-medium text-[#0B2241]">{d.title}</td>
                  <td className="px-4 py-3 font-mono text-xs capitalize text-slate-600">
                    {d.sourceType}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono uppercase bg-[#F0F9FF] text-[#0284C7]">
                      {d.accessLevel}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{d.uploadedByName}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    {new Date(d.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => removeDoc(d.id)}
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
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-[#0B2241]">
                Index Mr Supsa Knowledge Document
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={indexDocument} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Document Title *
                </label>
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
                    Source Type
                  </label>
                  <select
                    value={form.sourceType}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        sourceType: e.target.value as PharmifyDocument['sourceType'],
                      }))
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="constitution">Constitution</option>
                    <option value="objectives">Objectives</option>
                    <option value="leadership">Leadership</option>
                    <option value="announcement">Announcement</option>
                    <option value="event">Event</option>
                    <option value="resource">Academic Resource</option>
                    <option value="document">Official Document</option>
                    <option value="manual">Manual FAQ / Guide</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Access Level
                  </label>
                  <select
                    value={form.accessLevel}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        accessLevel: e.target.value as PharmifyDocument['accessLevel'],
                      }))
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="public">Public (Visitors & Members)</option>
                    <option value="student">Students & Above</option>
                    <option value="lecturer">Lecturers & Admins</option>
                    <option value="admin">Admins Only</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Document Text Content (min 20 characters) *
                </label>
                <textarea
                  required
                  minLength={20}
                  rows={8}
                  value={form.rawText}
                  onChange={(e) => setForm((f) => ({ ...f, rawText: e.target.value }))}
                  placeholder="Paste the exact text from SUPSA constitution, policy, or guide..."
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
                  {saving ? 'Chunking & Indexing...' : 'Index into Mr Supsa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

