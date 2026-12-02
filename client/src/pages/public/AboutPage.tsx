import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Target, Shield, ArrowRight } from 'lucide-react';
import { useSite } from '../../contexts/SiteContext';
import { Reveal } from '../../components/common/Reveal';

export const AboutPage: React.FC = () => {
  const { siteData } = useSite();
  const hp = siteData?.homepage;

  return (
    <div className="pb-16">
      <section className="bg-[#0B2241] text-white py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-[#00AEEF]">
            Institutional Profile
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-4xl mt-2">
            About SUPSA
          </h1>
          <p className="text-sm sm:text-base text-[#E0F2FE]/85 max-w-2xl mt-3">
            Seeta University Pharmacy Students Association (SUPSA) — uniting and
            empowering pharmacy students at Seeta University.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <Reveal direction="right">
            <div className="space-y-4">
              <span className="inline-block rounded-full bg-[#E0F2FE] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#0B2241]">
                Motto: {hp?.motto || 'Pharmacia Progrediens'}
              </span>
              <h2 className="font-display font-bold text-2xl text-[#0B2241]">
                Who We Represent
              </h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                {hp?.aboutBody ||
                  'SUPSA is the Pharmacy Students Association of Seeta University. The association represents pharmacy students while promoting academic development, professional growth, ethical conduct, advocacy, and student engagement.'}
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/leadership"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#00AEEF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0284C7]"
                >
                  Meet Executive Leadership <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/resources"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B2241] hover:bg-[#F1F5F9]"
                >
                  Explore Public Resources
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal direction="left" delayMs={120}>
            <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-md supsa-card-lift">
              <img
                src={hp?.aboutImageUrl || '/assets/about/about-supsa.jpg'}
                alt="SUPSA Students"
                className="w-full h-[340px] object-cover"
              />
            </div>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-sm space-y-2">
            <div className="flex items-center gap-2 text-[#0284C7] font-display font-bold text-lg">
              <Eye className="w-5 h-5" />
              <span>Vision</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{hp?.vision}</p>
          </div>

          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-sm space-y-2">
            <div className="flex items-center gap-2 text-[#0284C7] font-display font-bold text-lg">
              <Target className="w-5 h-5" />
              <span>Mission</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{hp?.mission}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0B2241] text-white p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2 text-[#00AEEF]">
              <Shield className="w-5 h-5" />
              <h2 className="font-display font-bold text-xl">Core Values</h2>
            </div>
            <div className="space-y-3 text-sm text-slate-200">
              {(hp?.coreValues || []).map((cv, i) => (
                <div key={i} className="rounded-xl bg-[#0E2547] border border-[#132F57] p-4">
                  <p className="font-semibold text-white">{cv.title}</p>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1">
                    {cv.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <img
              src={hp?.visionMissionImageUrl || '/assets/about/vision-mission-values.jpg'}
              alt="Official SUPSA Vision, Mission and Core Values"
              className="w-full rounded-xl border border-white/15 shadow-lg"
            />
          </div>
        </div>
      </section>
    </div>
  );
};

