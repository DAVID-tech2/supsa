import React, { useEffect, useState } from 'react';
import {
  Vote,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Trophy,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { AvatarInitials } from '../../components/common/AvatarInitials';
import type { Election, ElectionCandidate, ElectionPosition } from '../../lib/types';

interface ActiveElectionResponse {
  eligible: boolean;
  hasVoted?: boolean;
  votedAt?: string | null;
  reason?: string;
  election: Election | null;
  positions?: ElectionPosition[];
  candidates?: ElectionCandidate[];
}

interface PublishedResultsResponse {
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

export default function ElectionsPage() {
  const [data, setData] = useState<ActiveElectionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [voteSuccess, setVoteSuccess] = useState<string | null>(null);
  const [results, setResults] = useState<PublishedResultsResponse | null>(null);

  const loadElection = () => {
    setLoading(true);
    setError(null);
    apiRequest<ActiveElectionResponse>('/elections/active')
      .then((res) => {
        setData(res);
        if (res.election?.resultsPublished) {
          apiRequest<PublishedResultsResponse>(
            `/elections/${res.election.id}/published-results`
          )
            .then(setResults)
            .catch(() => {});
        }
      })
      .catch((err) => setError((err as Error).message || 'Failed to load election status.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadElection();
  }, []);

  const handleVoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.election || !data.positions) return;
    setError(null);

    for (const pos of data.positions) {
      if (!choices[pos.id]) {
        setError(`Please select a candidate for ${pos.title}.`);
        return;
      }
    }

    if (!window.confirm('Confirm submitting your secret ballot? Votes cannot be changed once submitted.')) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string; votedAt: string }>(
        `/elections/${data.election.id}/vote`,
        {
          method: 'POST',
          body: JSON.stringify({ choices }),
        }
      );
      setVoteSuccess(res.message);
      loadElection();
    } catch (err) {
      setError((err as Error).message || 'Unable to submit ballot.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#0B2241]">
          SUPSA Elections & Secret Ballot Voting
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Verified student members participate in transparent, anonymous association elections.
        </p>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 h-48 animate-pulse" />
      ) : error && !data ? (
        <div className="bg-red-50 border border-red-200 text-[#C81E2B] rounded-xl p-4 text-sm">
          {error}
        </div>
      ) : !data?.election ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-14 text-center space-y-2">
          <Vote className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="font-display font-bold text-lg text-[#0B2241]">
            No Active Election Right Now
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {data?.reason ||
              'There is currently no open election window for your account. Check announcements for upcoming SUPSA Electoral Commission schedules.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-[#0B2241] text-white rounded-2xl p-6 shadow-md">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00AEEF]/20 text-[#00AEEF] px-3 py-0.5 text-xs font-semibold mb-2">
                  <ShieldCheck className="w-3.5 h-3.5" /> Secret Ballot Election
                </span>
                <h2 className="font-display font-bold text-xl">{data.election.title}</h2>
                <p className="text-sm text-[#E0F2FE]/80 mt-1">{data.election.description}</p>
              </div>
              <div className="text-xs font-mono text-[#E0F2FE]/70 text-right">
                <p>Opens: {new Date(data.election.opensAt).toLocaleString()}</p>
                <p>Closes: {new Date(data.election.closesAt).toLocaleString()}</p>
              </div>
            </div>
          </div>

          {voteSuccess && (
            <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-[#16A34A] font-medium">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{voteSuccess}</span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-3 rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-[#C81E2B]">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {data.hasVoted ? (
            <div className="bg-white rounded-2xl border border-emerald-200 p-8 text-center space-y-2 shadow-sm">
              <CheckCircle2 className="w-12 h-12 text-[#16A34A] mx-auto" />
              <h3 className="font-display font-bold text-lg text-[#0B2241]">
                Your Ballot Has Been Recorded
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Thank you for participating in SUPSA democratic leadership. For ballot secrecy, your individual candidate selections are separated from your identity record and cannot be viewed or altered.
              </p>
              {data.votedAt && (
                <p className="text-xs font-mono text-slate-400 pt-2">
                  Participation timestamp: {new Date(data.votedAt).toLocaleString()}
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleVoteSubmit} className="space-y-6">
              <div className="rounded-xl bg-[#F0F9FF] border border-[#E0F2FE] p-4 text-xs text-slate-700 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                <span>
                  Your selections below are stored anonymously in an isolated ballot collection with zero user identifiers. Select one candidate per position.
                </span>
              </div>

              {(data.positions || []).map((pos) => {
                const posCands = (data.candidates || []).filter(
                  (c) => c.positionId === pos.id
                );
                return (
                  <div
                    key={pos.id}
                    className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-4"
                  >
                    <h3 className="font-display font-bold text-lg text-[#0B2241] border-b border-[#F1F5F9] pb-2">
                      {pos.title}
                    </h3>

                    {posCands.length === 0 ? (
                      <p className="text-xs text-slate-400">No candidates listed for this position.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {posCands.map((cand) => {
                          const selected = choices[pos.id] === cand.id;
                          return (
                            <label
                              key={cand.id}
                              className={`cursor-pointer rounded-xl border p-4 flex items-start gap-3 transition ${
                                selected
                                  ? 'border-[#00AEEF] bg-[#F0F9FF] ring-2 ring-[#00AEEF]/30'
                                  : 'border-[#E2E8F0] hover:border-[#00AEEF]/60'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`pos-${pos.id}`}
                                value={cand.id}
                                checked={selected}
                                onChange={() =>
                                  setChoices((prev) => ({ ...prev, [pos.id]: cand.id }))
                                }
                                className="mt-1 text-[#00AEEF] focus:ring-[#00AEEF]"
                              />
                              <AvatarInitials
                                name={cand.name}
                                photoUrl={cand.photoUrl}
                                className="w-11 h-11 rounded-full"
                                textClassName="text-xs font-bold"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="font-display font-bold text-sm text-[#0B2241]">
                                  {cand.name}
                                </p>
                                <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                                  {cand.bio}
                                </p>
                                {cand.manifesto && (
                                  <p className="text-[11px] text-slate-500 italic mt-1 line-clamp-2">
                                    “{cand.manifesto}”
                                  </p>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-60 text-white font-semibold px-8 py-3.5 text-sm shadow transition"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Vote className="w-4 h-4" />}
                {submitting ? 'Submitting Ballot...' : 'Cast My Anonymous Ballot'}
              </button>
            </form>
          )}

          {results && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
                <h3 className="font-display font-bold text-lg text-[#0B2241] flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[#D99B26]" /> Official Published Results
                </h3>
                <span className="font-mono text-xs text-slate-500">
                  Total Ballots: {results.totalBallotsCast}
                </span>
              </div>
              <div className="space-y-5">
                {results.positions.map((pos) => {
                  const posTotal = pos.candidates.reduce((s, c) => s + c.votes, 0);
                  return (
                    <div key={pos.positionId} className="space-y-2">
                      <h4 className="font-display font-semibold text-sm text-[#0B2241]">
                        {pos.positionTitle}
                      </h4>
                      {pos.candidates.map((c, idx) => {
                        const pct = posTotal ? Math.round((c.votes / posTotal) * 100) : 0;
                        return (
                          <div key={c.id} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-semibold text-[#0B2241]">
                                {idx === 0 && c.votes > 0 ? '★ ' : ''}
                                {c.name}
                              </span>
                              <span className="font-mono text-slate-500">
                                {c.votes} votes ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: idx === 0 ? '#00AEEF' : '#94A3B8',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

