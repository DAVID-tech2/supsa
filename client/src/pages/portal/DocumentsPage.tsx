import React, { useEffect, useState } from 'react';
import { FileText, Download, Lock } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { OfficialDocument } from '../../lib/types';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<OfficialDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<OfficialDocument[]>('/portal/documents')
      .then((list) => setDocuments(Array.isArray(list) ? list : []))
      .catch((err) => setError((err as Error).message || 'Failed to load official documents.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#0B2241]">Official Documents</h1>
        <p className="text-sm text-slate-600 mt-1">
          SUPSA constitution, meeting minutes, official circulars, and association reports.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-[#E2E8F0] rounded-2xl p-5 h-40 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-[#C81E2B] rounded-xl p-4 text-sm">
          {error}
        </div>
      ) : documents.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-14 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">No official documents uploaded yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-sm flex flex-col space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-[#F0F9FF] border border-[#E0F2FE] px-2.5 py-1 text-xs font-semibold text-[#0284C7] capitalize">
                  {doc.category}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 capitalize">
                  <Lock className="w-3 h-3" /> {doc.visibility}
                </span>
              </div>
              <h3 className="font-display font-bold text-base text-[#0B2241]">{doc.title}</h3>
              <p className="text-xs text-slate-600 line-clamp-3 flex-1">{doc.description}</p>
              <p className="text-[11px] font-mono text-slate-400">
                Uploaded by {doc.uploadedByName} · {new Date(doc.createdAt).toLocaleDateString()}
              </p>
              <a
                href={doc.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full rounded-xl bg-[#0B2241] hover:bg-[#132F57] text-white transition py-2.5 text-xs font-semibold"
              >
                <Download className="w-4 h-4" /> View / Download ({doc.fileName})
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

