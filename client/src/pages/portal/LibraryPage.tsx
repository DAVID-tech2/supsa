import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Download,
  Search,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { apiRequest } from '../../lib/api';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';
import type { LibraryResource } from '../../lib/types';

export default function LibraryPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<LibraryResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Lecture Notes');
  const [courseUnit, setCourseUnit] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('PDF');
  const [publishMode, setPublishMode] = useState<'public' | 'members' | 'draft'>('public');
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const canUpload =
    user?.role === 'super_admin' ||
    user?.role === 'lecturer' ||
    Boolean(user?.permissions?.includes('manage_library'));

  const fetchLibrary = () => {
    setLoading(true);
    apiRequest<LibraryResource[]>('/portal/library')
      .then((list) => setItems(Array.isArray(list) ? list : []))
      .catch((err) => setError((err as Error).message || 'Failed to load library materials.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchLibrary();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!fileUrl.trim()) {
      setFeedback({ type: 'error', text: 'Please upload a study file or paste its URL.' });
      return;
    }

    setUploading(true);
    try {
      await apiRequest('/portal/library', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          category,
          courseUnit,
          fileUrl,
          fileName: fileName || 'resource.pdf',
          fileType,
          status: publishMode === 'draft' ? 'draft' : 'published',
          visibility: publishMode === 'public' ? 'public' : 'members',
        }),
      });
      setFeedback({ type: 'success', text: 'Study material added to the Academic Library.' });
      setTitle('');
      setDescription('');
      setCourseUnit('');
      setFileUrl('');
      setFileName('');
      fetchLibrary();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message || 'Upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const categories = ['all', ...Array.from(new Set(items.map((i) => i.category)))];
  const q = search.trim().toLowerCase();
  const filtered = items.filter((item) => {
    const matchCat = selectedCategory === 'all' || item.category === selectedCategory;
    const matchSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.courseUnit.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#0B2241]">Academic Library</h1>
        <p className="text-sm text-slate-600 mt-1">
          Curated pharmacy textbooks, pharmacology notes, clinical guides, and past papers.
        </p>
      </div>

      {canUpload && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm">
          <h2 className="font-display font-bold text-base text-[#0B2241] mb-4 flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#00AEEF]" /> Upload Academic Material
          </h2>
          <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Resource Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. Clinical Pharmacokinetics Notes"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Course Unit
              </label>
              <input
                value={courseUnit}
                onChange={(e) => setCourseUnit(e.target.value)}
                required
                placeholder="e.g. PHA 2104"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none bg-white"
              >
                <option value="Lecture Notes">Lecture Notes</option>
                <option value="Textbook">Textbook</option>
                <option value="Past Paper">Past Paper</option>
                <option value="Clinical Guideline">Clinical Guideline</option>
                <option value="Public Academic">Public Academic</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                File Format
              </label>
              <input
                value={fileType}
                onChange={(e) => setFileType(e.target.value)}
                required
                placeholder="PDF, DOCX, PPTX..."
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Visibility &amp; Publishing
              </label>
              <select
                value={publishMode}
                onChange={(e) =>
                  setPublishMode(e.target.value as 'public' | 'members' | 'draft')
                }
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none bg-white"
              >
                <option value="public">Public Website (Resources) &amp; Members Portal</option>
                <option value="members">Members Portal Only (Logged-In)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                placeholder="Summary of topics covered"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <MediaUploadInput
                label="Upload Study File"
                value={fileUrl}
                onChange={(url, name) => {
                  setFileUrl(url);
                  if (name) setFileName(name);
                }}
                folder="/supsa/library"
                accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
              />
            </div>

            {feedback && (
              <div
                className={`md:col-span-2 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                    : 'bg-red-50 text-[#C81E2B] border border-red-200'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 transition"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? 'Uploading...' : 'Publish to Library'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-3.5 rounded-2xl border border-[#E2E8F0]">
        <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#0B2241] text-white'
                  : 'text-slate-600 hover:bg-[#F1F5F9]'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or unit..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:border-[#00AEEF] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-[#E2E8F0] rounded-2xl p-5 h-44 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-[#C81E2B] rounded-xl p-4 text-sm">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-14 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">No academic library resources match your filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-sm hover:shadow-md transition flex flex-col space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-[#F0F9FF] border border-[#E0F2FE] px-2.5 py-1 text-xs font-semibold text-[#0284C7]">
                  {item.category}
                </span>
                <span className="font-mono text-[11px] font-semibold text-slate-500">
                  {item.courseUnit} · {item.fileType}
                </span>
              </div>
              <h3 className="font-display font-bold text-base text-[#0B2241]">
                {item.title}
              </h3>
              <p className="text-xs text-slate-600 line-clamp-3 flex-1">{item.description}</p>
              <p className="text-[11px] text-slate-400">
                By {item.uploadedByName} · {new Date(item.updatedAt).toLocaleDateString()}
              </p>
              <a
                href={item.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white transition py-2.5 text-xs font-semibold"
              >
                <Download className="w-4 h-4" /> Download Material
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

