import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight, Loader2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { BlogArticle } from '../../lib/types';

export const BlogListPage: React.FC = () => {
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<BlogArticle[]>('/public/blog')
      .then(setArticles)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="pb-16">
      <section className="bg-[#0B2241] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-[#00AEEF]">
            Educational & Professional Perspectives
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-4xl mt-2">
            SUPSA Blog
          </h1>
          <p className="text-sm text-[#E0F2FE]/85 mt-2 max-w-2xl">
            Long-form academic, clinical pharmacy, and professional development articles written by SUPSA contributors.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-[#00AEEF]" />
          </div>
        ) : articles.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-[#00AEEF] mx-auto" />
            <h2 className="font-display font-semibold text-lg text-[#0B2241]">
              No Blog Articles Published Yet
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Authorized editors can write and publish educational blog articles from Executive Management → Blog Management.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {articles.map((post) => (
              <article
                key={post.id}
                className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
              >
                {post.featuredImageUrl && (
                  <div className="h-48 bg-[#F1F5F9] overflow-hidden">
                    <img
                      src={post.featuredImageUrl}
                      alt={post.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="rounded bg-[#F0F9FF] border border-[#E0F2FE] px-2.5 py-0.5 font-semibold text-[#0284C7]">
                      {post.category}
                    </span>
                    <span className="font-mono text-slate-400 text-[11px]">
                      {new Date(post.publishedAt || post.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-lg text-[#0B2241] mb-2">
                    {post.title}
                  </h2>
                  <p className="text-sm text-slate-600 line-clamp-3 flex-1">
                    {post.excerpt}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                    <span className="text-slate-500">By {post.author}</span>
                    <Link
                      to={`/blog/${post.slug || post.id}`}
                      className="inline-flex items-center gap-1 font-bold text-[#0284C7] hover:text-[#0B2241]"
                    >
                      Read Article <ArrowRight className="w-3.5 h-3.5" />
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

