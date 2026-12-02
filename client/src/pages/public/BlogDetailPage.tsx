import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Loader2, User } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { BlogArticle } from '../../lib/types';

export const BlogDetailPage: React.FC = () => {
  const { slug } = useParams();
  const [article, setArticle] = useState<BlogArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    apiRequest<BlogArticle>(`/public/blog/${encodeURIComponent(slug)}`)
      .then(setArticle)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#00AEEF]" />
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-[#0B2241]">
          Blog Article Not Found
        </h1>
        <Link to="/blog" className="inline-flex items-center gap-1 text-sm font-semibold text-[#0284C7]">
          <ArrowLeft className="w-4 h-4" /> Back to Blog
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <Link
        to="/blog"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0B2241]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Blog
      </Link>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="rounded-md bg-[#E0F2FE] px-3 py-1 font-semibold text-[#0B2241]">
            {article.category}
          </span>
          <span className="text-slate-500 flex items-center gap-1">
            <User className="w-3.5 h-3.5" /> {article.author}
          </span>
          <span className="font-mono text-slate-500 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {new Date(article.publishedAt || article.createdAt).toLocaleDateString()}
          </span>
        </div>
        <h1 className="font-display font-bold text-2xl sm:text-4xl text-[#0B2241] leading-tight">
          {article.title}
        </h1>
      </div>

      {article.featuredImageUrl && (
        <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-sm">
          <img
            src={article.featuredImageUrl}
            alt={article.title}
            className="w-full max-h-[460px] object-cover"
          />
        </div>
      )}

      <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 sm:p-8 text-slate-700 leading-relaxed whitespace-pre-line">
        {article.content}
      </div>
    </article>
  );
};

