import React, { useEffect, useState } from 'react';
import { Loader2, Award } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { LeadershipMember } from '../../lib/types';
import { AvatarInitials } from '../../components/common/AvatarInitials';
import { Reveal } from '../../components/common/Reveal';

export const LeadershipPage: React.FC = () => {
  const [members, setMembers] = useState<LeadershipMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<LeadershipMember[]>('/public/leadership')
      .then(setMembers)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="pb-16">
      <section className="bg-[#0B2241] text-white py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-[#00AEEF]">
            Official Executive Cabinet
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-4xl mt-2">
            SUPSA Leadership (2026)
          </h1>
          <p className="text-sm sm:text-base text-[#E0F2FE]/85 max-w-2xl mt-3">
            Official Executive Members Register of the Seeta University Pharmacy
            Students Association for Academic Year 2026.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-[#00AEEF]" />
          </div>
        ) : members.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center text-slate-500">
            No leadership profiles published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {members.map((m, idx) => (
              <Reveal key={m.id} direction="up" delayMs={(idx % 3) * 90}>
                <div className="h-full rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm hover:shadow-md transition flex flex-col items-center text-center supsa-card-lift">
                <AvatarInitials
                  name={m.name}
                  photoUrl={m.photoUrl}
                  className="w-28 h-28 rounded-2xl mb-4 shadow-sm"
                  textClassName="text-2xl font-bold"
                />
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E0F2FE] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B2241]">
                  <Award className="w-3 h-3 text-[#0284C7]" />
                  {m.position}
                </span>
                <h2 className="font-display font-bold text-lg text-[#0B2241] mt-3">
                  {m.name}
                </h2>
                <p className="text-xs font-mono text-slate-400 mt-0.5">
                  Academic Year {m.academicYear}
                </p>
                {m.description && (
                  <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                    {m.description}
                  </p>
                )}
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

