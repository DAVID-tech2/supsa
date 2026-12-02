import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  ExternalLink,
  Search,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Plus,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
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

export default function LibraryPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<LibraryResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedSubtopic, setSelectedSubtopic] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedYear, setSelectedYear] = useState('all');
  const [search, setSearch] = useState('');

  // Upload form state (for lecturers & authorized admins)
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(DEFAULT_CATEGORY);
  const [subtopic, setSubtopic] = useState(DEFAULT_SUBTOPIC);
  const [resourceType, setResourceType] = useState<string>(RESOURCE_TYPES[0]);
  const [academicYear, setAcademicYear] = useState<string>('Year 1');
  const [semester, setSemester] = useState<string>('Semester I');
  const [courseUnit, setCourseUnit] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState('');
  const [publishMode, setPublishMode] = useState<'public' | 'members_only' | 'draft'>(
    'members_only'
  );
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const canUpload =
    user?.role === 'super_admin' ||
    user?.role === 'lecturer' ||
    Boolean(user?.permissions?.includes('manage_library'));

  const fetchLibrary = () => {
    setLoading(true);
    apiRequest<LibraryResource[]>('/portal/library')
      .then((list) => setItems(Array.isArray(list) ? list : []))
      .catch((err) =>
        setError((err as Error).message || 'Failed to load library materials.')
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchLibrary();
  }, []);

  const handleUploadCategoryChange = (cat: string) => {
    setCategory(cat);
    const subs = getSubtopicsForCategory(cat);
    setSubtopic(subs[0] || '');
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!fileUrl.trim()) {
      setFeedback({
        type: 'error',
        text: 'Please upload a study file or paste its Google Drive / PDF URL.',
      });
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
          subtopic,
          resourceType,
          academicYear,
          semester,
          courseUnit,
          fileUrl,
          fileName: fileName || 'resource.pdf',
          fileType: 'PDF',
          fileSize,
          status: publishMode === 'draft' ? 'draft' : 'published',
          accessLevel: publishMode === 'public' ? 'public' : 'members_only',
          visibility: publishMode === 'public' ? 'public' : 'members',
        }),
      });
      setFeedback({
        type: 'success',
        text: 'Academic resource saved to the BPharm Library.',
      });
      setTitle('');
      setDescription('');
      setCourseUnit('');
      setFileUrl('');
      setFileName('');
      setFileSize('');
      fetchLibrary();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: (err as Error).message || 'Upload failed.',
      });
    } finally {
      setUploading(false);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of BPHARM_CATEGORIES) counts[cat] = 0;
    for (const item of items) {
      if (counts[item.category] !== undefined) {
        counts[item.category] += 1;
      }
    }
    return counts;
  }, [items]);

  const availableSubtopics = useMemo(() => {
    if (activeCategory === 'all') {
      return Array.from(
        new Set(items.map((m) => m.subtopic).filter(Boolean) as string[])
      );
    }
    return getSubtopicsForCategory(activeCategory);
  }, [activeCategory, items]);

  const q = search.trim().toLowerCase();
  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchCat = activeCategory === 'all' || item.category === activeCategory;
      const matchSub = selectedSubtopic === 'all' || item.subtopic === selectedSubtopic;
      const matchType =
        selectedType === 'all' ||
        (item.resourceType || 'Textbook / Reference') === selectedType;
      const matchYear =
        selectedYear === 'all' ||
        (item.academicYear || 'General / All Years') === selectedYear;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.subtopic || '').toLowerCase().includes(q) ||
        (item.courseUnit || '').toLowerCase().includes(q);
      return matchCat && matchSub && matchType && matchYear && matchSearch;
    });
  }, [items, activeCategory, selectedSubtopic, selectedType, selectedYear, q]);

  const uploadSubtopics = getSubtopicsForCategory(category);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241]">
            BPharm Academic Library
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Full member access to pharmacy textbooks, past papers, lecture notes, and clinical guidelines across all 8 disciplines.
          </p>
        </div>
        {canUpload && (
          <button
            type="button"
            onClick={() => setShowUploadForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition"
          >
            {showUploadForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showUploadForm ? 'Close Upload Form' : 'Upload Book / Past Paper'}
          </button>
        )}
      </div>

      {/* Authorized Upload Form */}
      {canUpload && showUploadForm && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm">
          <h2 className="font-display font-bold text-base text-[#0B2241] mb-4 flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#00AEEF]" /> Upload Academic Material
          </h2>
          <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Resource Title *
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. Katzung Basic & Clinical Pharmacology 15th Ed"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Curriculum Discipline *
              </label>
              <select
                value={category}
                onChange={(e) => handleUploadCategoryChange(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none bg-white"
              >
                {BPHARM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Subtopic *
              </label>
              <select
                value={subtopic}
                onChange={(e) => setSubtopic(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none bg-white"
              >
                {uploadSubtopics.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Resource Type *
              </label>
              <select
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none bg-white"
              >
                {RESOURCE_TYPES.map((rt) => (
                  <option key={rt} value={rt}>
                    {rt}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                  Academic Year
                </label>
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none bg-white"
                >
                  {ACADEMIC_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                  Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none bg-white"
                >
                  {SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Course Unit (Optional)
              </label>
              <input
                value={courseUnit}
                onChange={(e) => setCourseUnit(e.target.value)}
                placeholder="e.g. PHA 2104"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Access Level &amp; Publishing
              </label>
              <select
                value={publishMode}
                onChange={(e) =>
                  setPublishMode(e.target.value as 'public' | 'members_only' | 'draft')
                }
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none bg-white"
              >
                <option value="members_only">Members Portal Only</option>
                <option value="public">Public Website (/resources) &amp; Members Portal</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
                Description *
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
                label="Upload Study File (up to 25 MB) or Paste Google Drive Link *"
                value={fileUrl}
                onChange={(url, name, size) => {
                  setFileUrl(url);
                  if (name) setFileName(name);
                  if (size) setFileSize(size);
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
                className="inline-flex items-center gap-2 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 transition"
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                {uploading ? 'Publishing...' : 'Publish to Library'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 8-Discipline Category Pill Bar + Multi-Filter Controls */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setActiveCategory('all');
              setSelectedSubtopic('all');
            }}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              activeCategory === 'all'
                ? 'bg-[#0B2241] text-white'
                : 'bg-[#F1F5F9] text-slate-700 hover:bg-[#E0F2FE]'
            }`}
          >
            <span>All Categories</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                activeCategory === 'all'
                  ? 'bg-[#00AEEF] text-white'
                  : 'bg-white text-slate-600'
              }`}
            >
              {items.length}
            </span>
          </button>

          {BPHARM_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setSelectedSubtopic('all');
                }}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#0B2241] text-white'
                    : 'bg-[#F1F5F9] text-slate-700 hover:bg-[#E0F2FE]'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    active ? 'bg-[#00AEEF] text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  {categoryCounts[cat] || 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <div className="relative lg:col-span-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search textbooks, past papers, course units..."
              className="w-full rounded-xl border border-[#E2E8F0] pl-9 pr-3 py-2 text-xs sm:text-sm focus:border-[#00AEEF] focus:outline-none"
            />
          </div>
          <div className="lg:col-span-3">
            <select
              value={selectedSubtopic}
              onChange={(e) => setSelectedSubtopic(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs sm:text-sm text-[#0B2241]"
            >
              <option value="all">All Subtopics</option>
              {availableSubtopics.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-3">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs sm:text-sm text-[#0B2241]"
            >
              <option value="all">All Resource Types</option>
              {RESOURCE_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {rt}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-2">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs sm:text-sm text-[#0B2241]"
            >
              <option value="all">All Years</option>
              {ACADEMIC_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center space-y-2">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-display font-semibold text-[#0B2241]">
            No library resources found
          </p>
          <p className="text-xs text-slate-500">
            Try another discipline, subtopic, resource type, or year filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-sm hover:shadow-md transition flex flex-col gap-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getResourceTypeBadgeClass(
                    item.resourceType
                  )}`}
                >
                  {item.resourceType || 'Textbook / Reference'}
                </span>
                {item.academicYear && (
                  <span className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#0B2241] text-[11px] font-mono font-semibold">
                    {item.academicYear}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1 text-[11px] text-[#0284C7] font-medium">
                <span>{item.category}</span>
                {item.subtopic && (
                  <>
                    <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="text-slate-600">{item.subtopic}</span>
                  </>
                )}
              </div>

              <h3 className="font-display font-bold text-base text-[#0B2241] leading-snug">
                {item.title}
              </h3>

              <p className="text-xs text-slate-600 line-clamp-3 flex-1">
                {item.description}
              </p>

              <p className="text-[11px] text-slate-400 font-mono">
                {[
                  item.courseUnit,
                  item.semester && item.semester !== 'N/A' ? item.semester : '',
                  item.fileSize,
                ]
                  .filter(Boolean)
                  .join(' · ') || `By ${item.uploadedByName}`}
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={item.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#0B2241]/20 bg-[#F8FAFC] hover:bg-[#E0F2FE] text-[#0B2241] transition py-2 text-xs font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#0284C7]" /> Preview
                </a>
                <a
                  href={item.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={item.fileName || true}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white transition py-2 text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
