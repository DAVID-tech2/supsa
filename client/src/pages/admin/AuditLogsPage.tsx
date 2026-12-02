import React, { useEffect, useState } from 'react';
import { Activity, Search } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { AdministrativeLog } from '../../lib/types';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AdministrativeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiRequest<AdministrativeLog[]>('/admin/audit-logs')
      .then((list) => setLogs(Array.isArray(list) ? list : []))
      .catch((err) => setError((err as Error).message || 'Failed to load audit logs.'))
      .finally(() => setLoading(false));
  }, []);

  const q = search.trim().toLowerCase();
  const filtered = logs.filter(
    (l) =>
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.actorName.toLowerCase().includes(q) ||
      l.targetCollection.toLowerCase().includes(q) ||
      l.summary.toLowerCase().includes(q)
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241] flex items-center gap-2">
            <Activity className="w-6 h-6 text-[#00AEEF]" /> Administrative Audit Logs
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Immutable operational record of executive actions, member provisioning, finance entries, and election controls.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter logs..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-sm focus:border-[#00AEEF] focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading audit logs...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">No audit entries found.</div>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#F1F5F9] text-slate-600 uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Timestamp</th>
                <th className="px-4 py-3 text-left">Actor</th>
                <th className="px-4 py-3 text-left">Action</th>
                <th className="px-4 py-3 text-left">Collection</th>
                <th className="px-4 py-3 text-left">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filtered.map((l) => (
                <tr key={l.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                    {new Date(l.timestamp).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-[#0B2241]">{l.actorName}</span>{' '}
                    <span className="text-slate-400 font-mono">({l.actorRole})</span>
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#0284C7]">{l.action}</td>
                  <td className="px-4 py-3 font-mono text-slate-500">{l.targetCollection}</td>
                  <td className="px-4 py-3 text-slate-600 max-w-lg">{l.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

