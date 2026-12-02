import React, { useEffect, useState } from 'react';
import { Vote, Plus, Trophy, ShieldCheck, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';
import { AvatarInitials } from '../../components/common/AvatarInitials';
import type { Election, ElectionCandidate, ElectionPosition } from '../../lib/types';

interface AdminElectionEnriched extends Election {
  positions: ElectionPosition[];
  candidates: ElectionCandidate[];
  turnoutCount: number;
}

interface TallyResponse {
  electionId: string;
  totalBallotsCast: number;
  totalVerifiedParticipants: number;
  positions: Array<{
    positionId: string;
    positionTitle: string;
    candidates: Array<{
      id: string;
      name: string;
      photoUrl?: string;
      votes: number;
    }>;
  }>;
}

export default function ElectionsAdminPage() {
  const [elections, setElections] = useState<AdminElectionEnriched[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [tallies, setTallies] = useState<Record<string, TallyResponse>>({});

  // Create Election Modal
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [opensAt, setOpensAt] = useState('');
  const [closesAt, setClosesAt] = useState('');
  const [creating, setCreating] = useState(false);

  // Add Position & Candidate inline states
  const [newPosTitle, setNewPosTitle] = useState('');
  const [candForm, setCandForm] = useState({
    positionId: '',
    name: '',
    bio: '',
    manifesto: '',
    photoUrl: '',
  });

  const loadElections = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiRequest<AdminElectionEnriched[]>('/elections/admin/all');
      setElections(Array.isArray(list) ? list : []);
    } catch (err) {
      setError((err as Error).message || 'Failed to load elections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadElections();
  }, []);

  const createElection = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      await apiRequest('/elections/admin', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle,
          description: newDesc,
          opensAt: new Date(opensAt).toISOString(),
          closesAt: new Date(closesAt).toISOString(),
          eligibleYears: [],
          requireVerified: true,
        }),
      });
      setShowCreate(false);
      setNewTitle('');
      setNewDesc('');
      setOpensAt('');
      setClosesAt('');
      await loadElections();
    } catch (err) {
      setError((err as Error).message || 'Failed to create election.');
    } finally {
      setCreating(false);
    }
  };

  const patchElection = async (
    id: string,
    payload: { status?: 'draft' | 'open' | 'closed'; resultsPublished?: boolean }
  ) => {
    try {
      await apiRequest(`/elections/admin/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      await loadElections();
    } catch (err) {
      setError((err as Error).message || 'Failed to update election.');
    }
  };

  const addPosition = async (electionId: string, currentCount: number) => {
    if (!newPosTitle.trim()) return;
    try {
      await apiRequest(`/elections/admin/${electionId}/positions`, {
        method: 'POST',
        body: JSON.stringify({ title: newPosTitle.trim(), order: currentCount + 1 }),
      });
      setNewPosTitle('');
      await loadElections();
    } catch (err) {
      setError((err as Error).message || 'Failed to add position.');
    }
  };

  const addCandidate = async (electionId: string) => {
    if (!candForm.positionId || !candForm.name.trim() || !candForm.bio.trim()) return;
    try {
      await apiRequest(`/elections/admin/${electionId}/candidates`, {
        method: 'POST',
        body: JSON.stringify(candForm),
      });
      setCandForm({ positionId: '', name: '', bio: '', manifesto: '', photoUrl: '' });
      await loadElections();
    } catch (err) {
      setError((err as Error).message || 'Failed to add candidate.');
    }
  };

  const deleteCandidate = async (candidateId: string) => {
    if (!window.confirm('Remove this candidate?')) return;
    try {
      await apiRequest(`/elections/admin/candidates/${candidateId}`, { method: 'DELETE' });
      await loadElections();
    } catch (err) {
      setError((err as Error).message || 'Failed to remove candidate.');
    }
  };

  const fetchResults = async (electionId: string) => {
    try {
      const tally = await apiRequest<TallyResponse>(`/elections/admin/${electionId}/results`);
      setTallies((prev) => ({ ...prev, [electionId]: tally }));
    } catch (err) {
      setError((err as Error).message || 'Failed to fetch results.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241]">
            Elections & Secret Ballots
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure elections, positions, and candidates. Voter identities and ballot choices remain strictly isolated.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold transition"
        >
          <Plus className="w-4 h-4" /> Create Election
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-[#E2E8F0] h-28 animate-pulse" />
          ))}
        </div>
      ) : elections.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-14 text-center space-y-2">
          <Vote className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-display font-bold text-[#0B2241]">No Elections Created</p>
          <p className="text-sm text-slate-500">
            Create an election window to add positions and verified candidates.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {elections.map((el) => {
            const expanded = expandedId === el.id;
            const tally = tallies[el.id];
            return (
              <div
                key={el.id}
                className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden"
              >
                <div
                  onClick={() => setExpandedId(expanded ? null : el.id)}
                  className="p-5 cursor-pointer flex items-start justify-between gap-4 hover:bg-[#F8FAFC] transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-display font-bold text-base text-[#0B2241]">
                        {el.title}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                          el.status === 'open'
                            ? 'bg-emerald-50 text-[#16A34A]'
                            : el.status === 'closed'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {el.status}
                      </span>
                      {el.resultsPublished && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F0F9FF] text-[#0284C7]">
                          Results Published
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">{el.description}</p>
                    <p className="text-[11px] font-mono text-slate-400">
                      Turnout: {el.turnoutCount} verified voters · {el.positions.length} positions ·{' '}
                      {new Date(el.opensAt).toLocaleDateString()} →{' '}
                      {new Date(el.closesAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-slate-400 text-sm">{expanded ? '▲' : '▼'}</span>
                </div>

                {expanded && (
                  <div className="border-t border-[#E2E8F0] p-5 space-y-6 bg-[#F8FAFC]/50">
                    {/* Controls */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      {el.status === 'draft' && (
                        <button
                          onClick={() => patchElection(el.id, { status: 'open' })}
                          className="px-4 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-semibold hover:bg-emerald-700"
                        >
                          Open Voting Window
                        </button>
                      )}
                      {el.status === 'open' && (
                        <button
                          onClick={() => patchElection(el.id, { status: 'closed' })}
                          className="px-4 py-2 rounded-xl bg-[#F97316] text-white text-xs font-semibold hover:opacity-90"
                        >
                          Close Voting Window
                        </button>
                      )}
                      {el.status === 'closed' && !el.resultsPublished && (
                        <button
                          onClick={() => patchElection(el.id, { resultsPublished: true })}
                          className="px-4 py-2 rounded-xl bg-[#00AEEF] text-white text-xs font-semibold hover:bg-[#0284C7]"
                        >
                          Publish Official Results
                        </button>
                      )}
                      <button
                        onClick={() => fetchResults(el.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#0B2241] text-[#0B2241] text-xs font-semibold hover:bg-[#0B2241] hover:text-white transition"
                      >
                        <Trophy className="w-3.5 h-3.5" /> Compute Live Tally
                      </button>
                    </div>

                    {/* Tally display */}
                    {tally && (
                      <div className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-4">
                        <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                          <span className="font-display font-bold text-sm text-[#0B2241] flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-[#16A34A]" /> Anonymous Ballot Tally
                          </span>
                          <span>
                            Ballots: {tally.totalBallotsCast} / Voters: {tally.totalVerifiedParticipants}
                          </span>
                        </div>
                        {tally.positions.map((pos) => {
                          const total = pos.candidates.reduce((s, c) => s + c.votes, 0);
                          return (
                            <div key={pos.positionId} className="space-y-1.5">
                              <p className="text-xs font-bold text-[#0B2241]">{pos.positionTitle}</p>
                              {pos.candidates.map((c) => {
                                const pct = total ? Math.round((c.votes / total) * 100) : 0;
                                return (
                                  <div key={c.id} className="text-xs space-y-1">
                                    <div className="flex justify-between">
                                      <span>{c.name}</span>
                                      <span className="font-mono">
                                        {c.votes} votes ({pct}%)
                                      </span>
                                    </div>
                                    <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-[#00AEEF] rounded-full"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Positions & Candidates */}
                    <div className="space-y-4">
                      <h4 className="font-display font-bold text-sm text-[#0B2241]">
                        Positions & Candidates
                      </h4>

                      {el.positions.map((pos) => {
                        const posCands = el.candidates.filter((c) => c.positionId === pos.id);
                        return (
                          <div
                            key={pos.id}
                            className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3"
                          >
                            <p className="font-display font-bold text-sm text-[#0B2241]">
                              {pos.title}
                            </p>
                            <div className="space-y-2">
                              {posCands.map((c) => (
                                <div
                                  key={c.id}
                                  className="flex items-center gap-3 p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]"
                                >
                                  <AvatarInitials
                                    name={c.name}
                                    photoUrl={c.photoUrl}
                                    className="w-9 h-9 rounded-full"
                                    textClassName="text-xs font-bold"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-[#0B2241]">{c.name}</p>
                                    <p className="text-[11px] text-slate-600 truncate">{c.bio}</p>
                                  </div>
                                  <button
                                    onClick={() => deleteCandidate(c.id)}
                                    className="p-1.5 text-slate-400 hover:text-[#C81E2B]"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              ))}
                            </div>

                            {candForm.positionId === pos.id ? (
                              <div className="p-3 bg-[#F0F9FF] rounded-xl space-y-2.5 border border-[#E0F2FE]">
                                <input
                                  placeholder="Candidate full name"
                                  value={candForm.name}
                                  onChange={(e) =>
                                    setCandForm((f) => ({ ...f, name: e.target.value }))
                                  }
                                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs bg-white"
                                />
                                <input
                                  placeholder="Short bio / Year of study"
                                  value={candForm.bio}
                                  onChange={(e) =>
                                    setCandForm((f) => ({ ...f, bio: e.target.value }))
                                  }
                                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs bg-white"
                                />
                                <textarea
                                  rows={2}
                                  placeholder="Manifesto statement (optional)"
                                  value={candForm.manifesto}
                                  onChange={(e) =>
                                    setCandForm((f) => ({ ...f, manifesto: e.target.value }))
                                  }
                                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs bg-white"
                                />
                                <MediaUploadInput
                                  label="Candidate Photo (Optional)"
                                  value={candForm.photoUrl}
                                  onChange={(url) =>
                                    setCandForm((f) => ({ ...f, photoUrl: url }))
                                  }
                                  folder="/supsa/elections"
                                />
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => addCandidate(el.id)}
                                    className="px-3 py-1.5 rounded-lg bg-[#00AEEF] text-white text-xs font-semibold"
                                  >
                                    Save Candidate
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCandForm({
                                        positionId: '',
                                        name: '',
                                        bio: '',
                                        manifesto: '',
                                        photoUrl: '',
                                      })
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setCandForm({
                                    positionId: pos.id,
                                    name: '',
                                    bio: '',
                                    manifesto: '',
                                    photoUrl: '',
                                  })
                                }
                                className="text-xs font-semibold text-[#0284C7] hover:underline"
                              >
                                + Add Candidate to {pos.title}
                              </button>
                            )}
                          </div>
                        );
                      })}

                      <div className="flex gap-2">
                        <input
                          value={newPosTitle}
                          onChange={(e) => setNewPosTitle(e.target.value)}
                          placeholder="New position title (e.g. President, General Secretary)"
                          className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs bg-white focus:border-[#00AEEF] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => addPosition(el.id, el.positions.length)}
                          className="px-4 py-2 rounded-lg bg-[#0B2241] text-white text-xs font-semibold"
                        >
                          + Add Position
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-[#0B2241]">Create Election</h2>
              <button onClick={() => setShowCreate(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={createElection} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Title *</label>
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. SUPSA 2026/2027 Executive Elections"
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Opens At *</label>
                  <input
                    required
                    type="datetime-local"
                    value={opensAt}
                    onChange={(e) => setOpensAt(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Closes At *
                  </label>
                  <input
                    required
                    type="datetime-local"
                    value={closesAt}
                    onChange={(e) => setClosesAt(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F1F5F9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00AEEF] text-white"
                >
                  {creating ? 'Creating...' : 'Create Election'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
