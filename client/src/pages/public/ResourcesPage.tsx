import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  FileText,
  Download,
  RefreshCw,
  Search,
  ShieldCheck,
  FolderOpen,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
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
  const [activeFilter, setActiveFilter] = useState<string>('all');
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

  const docCategories = Array.from(new Set(data.documents.map((d) => d.category)));
  const filterTabs = ['all', 'materials', ...docCategories];

  const q = search.trim().toLowerCase();
  const filteredDocs = data.documents.filter((doc) => {
    const matchTab = activeFilter === 'all' || activeFilter === doc.category;
    const matchQuery =
      !q ||
      doc.title.toLowerCase().includes(q) ||
      doc.description.toLowerCase().includes(q) ||
      doc.category.toLowerCase().includes(q);
    return matchTab && matchQuery;
  });

  const filteredMaterials = data.publicMaterials.filter((mat) => {
    const matchTab = activeFilter === 'all' || activeFilter === 'materials';
    const matchQuery =
      !q ||
      mat.title.toLowerCase().includes(q) ||
      mat.description.toLowerCase().includes(q) ||
      mat.courseUnit.toLowerCase().includes(q);
    return matchTab && matchQuery;
  });

  const hasAnyResults = filteredDocs.length > 0 || filteredMaterials.length > 0;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <section className="bg-[#0B2241] text-white py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#132F57] border border-[#00AEEF]/30 px-3.5 py-1 text-xs font-mono uppercase tracking-wider text-[#E0F2FE] mb-4">
            <BookOpen className="w-3.5 h-3.5 text-[#00AEEF]" /> Public Repository
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-5xl mb-3">
            SUPSA Resources & Official Documents
          </h1>
          <p className="text-sm sm:text-base text-[#E0F2FE]/85 max-w-2xl mx-auto">
            Access publicly shared association documents, pharmacy guidelines, and open academic study resources.
          </p>
        </div>
      </section>

      <section className="sticky top-0 z-10 bg-white border-b border-[#E2E8F0] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {filterTabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveFilter(tab)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold capitalize transition ${
                  activeFilter === tab
                    ? 'bg-[#00AEEF] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-[#F1F5F9] hover:text-[#0B2241]'
                }`}
              >
                {tab === 'all' ? 'All Resources' : tab === 'materials' ? 'Academic Materials' : tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search documents or materials..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-[#E2E8F0] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00AEEF]/30 focus:border-[#00AEEF]"
            />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-[#E2E8F0] p-6 animate-pulse space-y-3">
                <div className="w-10 h-10 rounded-xl bg-slate-200" />
                <div className="h-5 bg-slate-200 rounded w-3/4" />
                <div className="h-4 bg-slate-100 rounded w-full" />
                <div className="h-9 bg-slate-100 rounded-lg" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center">
            <p className="font-display font-semibold text-[#C81E2B] text-lg mb-1">
              Unable to load resources
            </p>
            <p className="text-sm text-slate-500 mb-5">{error}</p>
            <button
              onClick={fetchResources}
              className="inline-flex items-center gap-2 rounded-lg bg-[#00AEEF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0284C7] transition"
            >
              <RefreshCw className="w-4 h-4" /> Retry
            </button>
          </div>
        ) : !hasAnyResults ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-14 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F0F9FF] text-[#00AEEF] flex items-center justify-center mb-4">
              <FolderOpen className="w-7 h-7" />
            </div>
            <h2 className="font-display font-bold text-lg text-[#0B2241] mb-1">
              No Public Resources Yet
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Official public documents and open academic resources uploaded by the SUPSA Executive will appear here. Members can access full course notes inside the Member Portal.
            </p>
          </div>
        ) : (
          <>
            {filteredDocs.length > 0 && (
              <div className="space-y-4">
                <h2 className="font-display font-bold text-xl text-[#0B2241] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#00AEEF]" /> Official Public Documents
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm hover:shadow-md transition flex flex-col"
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F0F9FF] border border-[#E0F2FE] px-2.5 py-1 text-xs font-semibold text-[#0284C7] capitalize">
                          <FileText className="w-3.5 h-3.5" /> {doc.category}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {new Date(doc.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-base text-[#0B2241] mb-2">
                        {doc.title}
                      </h3>
                      <p className="text-sm text-slate-600 flex-1 mb-4 line-clamp-3">
                        {doc.description}
                      </p>
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-sm font-semibold py-2.5 px-4 transition"
                      >
                        <Download className="w-4 h-4" /> View / Download
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {filteredMaterials.length > 0 && (
              <div className="space-y-4">
                <h2 className="font-display font-bold text-xl text-[#0B2241] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#00AEEF]" /> Public Academic Materials
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredMaterials.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm hover:shadow-md transition flex flex-col"
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="rounded-md bg-[#E0F2FE] px-2.5 py-1 text-xs font-semibold text-[#0B2241]">
                          {item.courseUnit}
                        </span>
                        <span className="text-xs font-mono text-slate-500">{item.fileType}</span>
                      </div>
                      <h3 className="font-display font-bold text-base text-[#0B2241] mb-2">
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-600 flex-1 mb-4 line-clamp-3">
                        {item.description}
                      </p>
                      <a
                        href={item.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2241] hover:bg-[#132F57] text-white text-sm font-semibold py-2.5 px-4 transition"
                      >
                        <Download className="w-4 h-4" /> Download ({item.fileName})
                      </a>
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
