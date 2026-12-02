import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  FileText,
  Download,
  ExternalLink,
  RefreshCw,
  Search,
  ShieldCheck,
  FolderOpen,
  Lock,
  ChevronRight,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  ACADEMIC_YEARS,
  BPHARM_CATEGORIES,
  RESOURCE_TYPES,
  getResourceTypeBadgeClass,
  getSubtopicsForCategory,
} from '../../lib/bpharmTaxonomy';
import type { LibraryResource, OfficialDocument } from '../../lib/types';

interface PublicResourcesResponse {
  documents: OfficialDocument[];
  publicMaterials: LibraryResource[];
}

export const ResourcesPage: React.FC = () => {
  const [data, setData] = useState<PublicResourcesResponse>({
    documents: [],
    publicMaterials: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Taxonomy & Multi-filter state
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedSubtopic, setSelectedSubtopic] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [search, setSearch] = useState('');

  const fetchResources = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<PublicResourcesResponse>('/public/resources');
      setData({
        documents: res.documents || [],
        publicMaterials: res.publicMaterials || [],
      });
    } catch (err) {
      setError((err as Error).message || 'Failed to load public resources.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  const handleSelectCategory = (cat: string) => {
    setActiveCategory(cat);
    setSelectedSubtopic('all');
  };

  // Live count badges per discipline
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of BPHARM_CATEGORIES) counts[cat] = 0;
    for (const item of data.publicMaterials) {
      if (counts[item.category] !== undefined) {
        counts[item.category] += 1;
      }
    }
    return counts;
  }, [data.publicMaterials]);

  const availableSubtopics = useMemo(() => {
    if (activeCategory === 'all' || activeCategory === 'official_docs') {
      return Array.from(
        new Set(data.publicMaterials.map((m) => m.subtopic).filter(Boolean) as string[])
      );
    }
    return getSubtopicsForCategory(activeCategory);
  }, [activeCategory, data.publicMaterials]);

  const q = search.trim().toLowerCase();

  const filteredMaterials = useMemo(() => {
    if (activeCategory === 'official_docs') return [];
    return data.publicMaterials.filter((mat) => {
      const matchCat = activeCategory === 'all' || mat.category === activeCategory;
      const matchSub = selectedSubtopic === 'all' || mat.subtopic === selectedSubtopic;
      const matchType =
        selectedType === 'all' ||
        (mat.resourceType || 'Textbook / Reference') === selectedType;
      const matchYear =
        selectedYear === 'all' ||
        (mat.academicYear || 'General / All Years') === selectedYear;
      const matchQuery =
        !q ||
        mat.title.toLowerCase().includes(q) ||
        mat.description.toLowerCase().includes(q) ||
        mat.category.toLowerCase().includes(q) ||
        (mat.subtopic || '').toLowerCase().includes(q) ||
        (mat.courseUnit || '').toLowerCase().includes(q);
      return matchCat && matchSub && matchType && matchYear && matchQuery;
    });
  }, [
    data.publicMaterials,
    activeCategory,
    selectedSubtopic,
    selectedType,
    selectedYear,
    q,
  ]);

  const filteredDocs = useMemo(() => {
    if (activeCategory !== 'all' && activeCategory !== 'official_docs') return [];
    if (selectedSubtopic !== 'all' || selectedType !== 'all' || selectedYear !== 'all') {
      return [];
    }
    return data.documents.filter((doc) => {
      return (
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.description.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q)
      );
    });
  }, [data.documents, activeCategory, selectedSubtopic, selectedType, selectedYear, q]);

  const hasAnyResults = filteredDocs.length > 0 || filteredMaterials.length > 0;
  const hasActiveFilters =
    activeCategory !== 'all' ||
    selectedSubtopic !== 'all' ||
    selectedType !== 'all' ||
    selectedYear !== 'all' ||
    Boolean(q);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Hero Banner */}
      <section className="bg-[#0B2241] text-white py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#132F57] border border-[#00AEEF]/30 px-3.5 py-1 text-xs font-mono uppercase tracking-wider text-[#E0F2FE] mb-4">
            <BookOpen className="w-3.5 h-3.5 text-[#00AEEF]" /> Uganda BPharm Curriculum Library
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-5xl mb-3">
            SUPSA Academic Library &amp; Resources
          </h1>
          <p className="text-sm sm:text-base text-[#E0F2FE]/85 max-w-2xl mx-auto">
            Browse textbooks, past papers, lecture notes, Uganda national clinical guidelines, and official SUPSA documents organized across all 8 pharmacy disciplines.
          </p>
        </div>
      </section>

      {/* Sticky Category Pill Bar + Multi-Filter Controls */}
      <section className="sticky top-0 z-10 bg-white border-b border-[#E2E8F0] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 space-y-3">
          {/* Horizontal Scrollable 8-Discipline Pill Bar with Live Count Badges */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                activeCategory === 'all'
                  ? 'bg-[#0B2241] text-white shadow-sm'
                  : 'bg-[#F1F5F9] text-slate-700 hover:bg-[#E0F2FE] hover:text-[#0B2241]'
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
                {data.publicMaterials.length + data.documents.length}
              </span>
            </button>

            {data.documents.length > 0 && (
              <button
                type="button"
                onClick={() => handleSelectCategory('official_docs')}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeCategory === 'official_docs'
                    ? 'bg-[#0B2241] text-white shadow-sm'
                    : 'bg-[#F1F5F9] text-slate-700 hover:bg-[#E0F2FE] hover:text-[#0B2241]'
                }`}
              >
                <span>Official SUPSA Docs</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    activeCategory === 'official_docs'
                      ? 'bg-[#00AEEF] text-white'
                      : 'bg-white text-slate-600'
                  }`}
                >
                  {data.documents.length}
                </span>
              </button>
            )}

            {BPHARM_CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              const count = categoryCounts[cat] || 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectCategory(cat)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#0B2241] text-white shadow-sm'
                      : 'bg-[#F1F5F9] text-slate-700 hover:bg-[#E0F2FE] hover:text-[#0B2241]'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                      active ? 'bg-[#00AEEF] text-white' : 'bg-white text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Multi-Filter Dropdowns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
            <div className="relative lg:col-span-4">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search textbooks, past papers, guidelines..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-[#E2E8F0] focus:outline-none focus:border-[#00AEEF]"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                value={selectedSubtopic}
                onChange={(e) => setSelectedSubtopic(e.target.value)}
                aria-label="Filter by subtopic"
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs sm:text-sm text-[#0B2241] focus:border-[#00AEEF] focus:outline-none"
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
                aria-label="Filter by resource type"
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs sm:text-sm text-[#0B2241] focus:border-[#00AEEF] focus:outline-none"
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
                aria-label="Filter by academic year"
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs sm:text-sm text-[#0B2241] focus:border-[#00AEEF] focus:outline-none"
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
      </section>

      {/* Main Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl border border-[#E2E8F0] p-6 animate-pulse h-56"
              />
            ))}
          </div>
        ) : error ? (
          <div className="bg-white border border-red-200 rounded-2xl p-8 text-center max-w-lg mx-auto">
            <p className="text-[#C81E2B] font-medium mb-4">{error}</p>
            <button
              onClick={fetchResources}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B2241] text-white px-5 py-2.5 text-sm font-medium hover:bg-[#132F57]"
            >
              <RefreshCw className="w-4 h-4" /> Retry
            </button>
          </div>
        ) : !hasAnyResults ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center max-w-xl mx-auto space-y-3">
            <FolderOpen className="w-12 h-12 text-[#00AEEF] mx-auto" />
            <h2 className="font-display font-bold text-xl text-[#0B2241]">
              No Matching Resources Found
            </h2>
            <p className="text-sm text-slate-600">
              {hasActiveFilters
                ? 'Try clearing one of your filters or selecting another BPharm discipline.'
                : 'Books, past papers, guidelines, and official documents uploaded by SUPSA will appear here.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  setSelectedSubtopic('all');
                  setSelectedType('all');
                  setSelectedYear('all');
                  setSearch('');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#00AEEF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0284C7]"
              >
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* BPharm Academic Resources & Past Papers Grid */}
            {filteredMaterials.length > 0 && (
              <div>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#0B2241] mb-5 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#00AEEF]" />
                  {activeCategory === 'all' ? 'BPharm Textbooks, Past Papers & Guidelines' : activeCategory}
                  <span className="text-xs font-mono text-slate-500 font-normal ml-1">
                    ({filteredMaterials.length})
                  </span>
                </h2>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredMaterials.map((item) => {
                    const isLocked = Boolean(item.locked);
                    return (
                      <div
                        key={item.id}
                        className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm hover:shadow-md transition flex flex-col"
                      >
                        {/* Top Badges: Resource Type + Academic Year */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getResourceTypeBadgeClass(
                              item.resourceType
                            )}`}
                          >
                            {item.resourceType || 'Textbook / Reference'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {item.academicYear && (
                              <span className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#0B2241] text-[11px] font-mono font-semibold">
                                {item.academicYear}
                              </span>
                            )}
                            {isLocked && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                                <Lock className="w-3 h-3" /> Members
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Category -> Subtopic Breadcrumb */}
                        <div className="flex flex-wrap items-center gap-1 text-[11px] text-[#0284C7] font-medium mb-1.5">
                          <span>{item.category}</span>
                          {item.subtopic && (
                            <>
                              <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="text-slate-600">{item.subtopic}</span>
                            </>
                          )}
                        </div>

                        <h3 className="font-display font-bold text-base sm:text-lg text-[#0B2241] mb-1.5 leading-snug">
                          {item.title}
                        </h3>

                        <p className="text-xs sm:text-sm text-slate-600 flex-1 mb-4 line-clamp-3">
                          {item.description}
                        </p>

                        {/* Meta line */}
                        <p className="text-[11px] text-slate-400 font-mono mb-3">
                          {[
                            item.courseUnit,
                            item.semester && item.semester !== 'N/A' ? item.semester : '',
                            item.fileSize,
                          ]
                            .filter(Boolean)
                            .join(' · ') || item.fileType}
                        </p>

                        {/* Actions: Preview / Download OR Members-Only Lock Prompt */}
                        {isLocked ? (
                          <Link
                            to="/login"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2241] hover:bg-[#132F57] text-white text-xs sm:text-sm font-semibold py-2.5 px-4 transition"
                          >
                            <Lock className="w-4 h-4 text-[#00AEEF]" />
                            Sign In to Access Resource
                          </Link>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <a
                              href={item.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0B2241]/20 bg-[#F8FAFC] hover:bg-[#E0F2FE] text-[#0B2241] text-xs font-semibold py-2.5 px-3 transition"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-[#0284C7]" />
                              Preview / Read
                            </a>
                            <a
                              href={item.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={item.fileName || true}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs font-semibold py-2.5 px-3 transition"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Official SUPSA Documents */}
            {filteredDocs.length > 0 && (
              <div>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#0B2241] mb-5 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#00AEEF]" /> Official SUPSA Documents
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm hover:shadow-md transition flex flex-col"
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F0F9FF] text-[#0284C7] capitalize">
                          <FileText className="w-3.5 h-3.5" /> {doc.category}
                        </span>
                        <span className="text-xs font-mono text-slate-400">
                          {new Date(doc.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-lg text-[#0B2241] mb-2">
                        {doc.title}
                      </h3>
                      <p className="text-sm text-slate-600 flex-1 mb-4 line-clamp-3">
                        {doc.description}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0B2241]/20 bg-[#F8FAFC] hover:bg-[#E0F2FE] text-[#0B2241] text-xs font-semibold py-2.5 px-3 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[#0284C7]" />
                          Preview
                        </a>
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={doc.fileName || true}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs font-semibold py-2.5 px-3 transition"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default ResourcesPage;
