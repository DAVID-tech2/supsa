import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck, Stethoscope, BookOpen, ArrowRight } from 'lucide-react';

export const AcademicPage: React.FC = () => {
  return (
    <div className="pb-16">
      <section className="bg-[#0B2241] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-[#00AEEF]">
            Pharmacy Training & Standards
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-4xl mt-2">
            Academic & Professional
          </h1>
          <p className="text-sm text-[#E0F2FE]/85 mt-2 max-w-2xl">
            Supporting Seeta University pharmacy students in academic excellence,
            ethical conduct, and professional readiness.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#E0F2FE] flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-[#0284C7]" />
            </div>
            <h2 className="font-display font-bold text-lg text-[#0B2241]">
              Academic Support
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Verified SUPSA members gain structured access to class timetables,
              faculty-uploaded study resources, and academic guidance through the
              Members Portal.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#E0F2FE] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-[#0284C7]" />
            </div>
            <h2 className="font-display font-bold text-lg text-[#0B2241]">
              Ethics & Regulatory Awareness
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Guided by the Pharmacy and Drugs Act (Cap 309) and the standards of
              the Pharmaceutical Society of Uganda (PSU), SUPSA promotes
              responsible pharmaceutical practice.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#E0F2FE] flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-[#0284C7]" />
            </div>
            <h2 className="font-display font-bold text-lg text-[#0B2241]">
              Community Health Engagement
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Through community medical outreaches and public health education,
              students bridge classroom pharmacology with patient-centered care.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0B2241] text-white p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00AEEF]">
              <BookOpen className="w-4 h-4" />
              <span>Members Academic Portal</span>
            </div>
            <h3 className="font-display font-bold text-2xl">
              Access Timetables & Pharmacy Library
            </h3>
            <p className="text-sm text-slate-300">
              Sign in with your Seeta University Registration Number or Lecturer ID
              to view published timetables and course materials.
            </p>
          </div>
          <Link
            to="/login"
            className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#00AEEF] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0284C7] transition"
          >
            Member Login <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
};

