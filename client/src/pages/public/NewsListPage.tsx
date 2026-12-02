import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ArrowRight, Loader2, Newspaper } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { NewsArticle } from '../../lib/types';

export const NewsListPage: React.FC = () => {
  const [items, setItems] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => {
    apiRequest<NewsArticle[]>('/public/news')
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  const categories = ['All', ...Array.from(new Set(items.map((i) => i.category)))];
  const filtered =
    categoryFilter === 'All'
      ? items
      : items.filter((i) => i.category === categoryFilter);

  return (
    <div className="pb-16">
      <section className="bg-[#0B2241] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-[#00AEEF]">
            Official Notices & Bulletins
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-4xl mt-2">
            News & Updates
          </h1>
          <p className="text-sm text-[#E0F2FE]/85 mt-2 max-w-2xl">
            Verified notices, regulatory updates, and official announcements from SUPSA and national pharmacy bodies.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {categories.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  categoryFilter === cat
                    ? 'bg-[#0B2241] text-white'
                    : 'bg-white border border-[#E2E8F0] text-[#0B2241] hover:bg-[#E0F2FE]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-[#00AEEF]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center space-y-2">
            <Newspaper className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm text-slate-500">No news articles published yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
              >
                {item.featuredImageUrl && (
                  <div className="h-52 bg-[#F1F5F9] overflow-hidden">
                    <img
                      src={item.featuredImageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="rounded bg-[#E0F2FE] px-2.5 py-0.5 font-semibold text-[#0B2241]">
                      {item.category}
                    </span>
                    <span className="font-mono text-slate-400 flex items-center gap-1 text-[11px]">
                      <Calendar className="w-3 h-3" />
                      {new Date(item.publishedAt || item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-lg text-[#0B2241] mb-2">
                    {item.title}
                  </h2>
                  <p className="text-sm text-slate-600 line-clamp-3 flex-1">
                    {item.excerpt}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#F1F5F9]">
                    <Link
                      to={`/news/${item.slug || item.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0284C7] hover:text-[#0B2241]"
                    >
                      Read More <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

