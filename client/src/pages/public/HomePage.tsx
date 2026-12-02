import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Calendar,
  BookOpen,
  Users,
  FolderCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  Target,
  Shield,
  Quote,
} from 'lucide-react';
import { useSite } from '../../contexts/SiteContext';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { AvatarInitials } from '../../components/common/AvatarInitials';
import { Reveal } from '../../components/common/Reveal';
import { MobileAppInstallBanner } from '../../components/common/MobileAppInstallBanner';
import { apiRequest } from '../../lib/api';

function AnimatedCounter({
  target,
  startAnimation,
  reducedMotion,
}: {
  target: number;
  startAnimation: boolean;
  reducedMotion: boolean;
}) {
  const [value, setValue] = useState(reducedMotion ? target : 0);

  useEffect(() => {
    if (reducedMotion) {
      setValue(target);
      return;
    }
    if (!startAnimation) return;

    let frame = 0;
    const duration = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, startAnimation, reducedMotion]);

  return <span className="font-mono">{value}</span>;
}

export const HomePage: React.FC = () => {
  const { siteData, loading, error, reloadSiteData } = useSite();
  const reducedMotion = useReducedMotion();

  const slides = (siteData?.homepage?.heroSlides || []).sort(
    (a, b) => a.order - b.order
  );
  const [activeSlide, setActiveSlide] = useState(0);

  // Section 3: 3-second auto carousel respecting reduced motion
  useEffect(() => {
    if (reducedMotion || slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [slides.length, reducedMotion]);

  // Section 4: Viewport trigger for stats count-up
  const statsRef = useRef<HTMLElement | null>(null);
  const [statsVisible, setStatsVisible] = useState(false);

  useEffect(() => {
    const el = statsRef.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      setStatsVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStatsVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [loading]);

  // Section 10: Email subscription state
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [subFeedback, setSubFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubFeedback(null);

    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setSubFeedback({
        type: 'error',
        text: 'Please enter a valid email address.',
      });
      return;
    }
    if (!consent) {
      setSubFeedback({
        type: 'error',
        text: 'Please confirm your consent to receive SUPSA updates.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/public/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email: trimmed, consentGiven: true }),
      });
      setSubFeedback({ type: 'success', text: res.message });
      setEmail('');
      setConsent(false);
    } catch (err) {
      setSubFeedback({
        type: 'error',
        text: (err as Error).message || 'Could not save subscription.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex items-center gap-3 text-[#0B2241]">
          <Loader2 className="w-6 h-6 animate-spin text-[#00AEEF]" />
          <span className="font-medium text-sm">Loading SUPSA platform...</span>
        </div>
      </div>
    );
  }

  if (error || !siteData) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm space-y-3">
          <AlertCircle className="w-8 h-8 text-[#C81E2B] mx-auto" />
          <h2 className="font-display font-bold text-lg text-[#0B2241]">
            Unable to Connect to SUPSA Server
          </h2>
          <p className="text-sm text-slate-600">
            {error || 'Please ensure the SUPSA backend API is running and try again.'}
          </p>
          <button
            type="button"
            onClick={() => reloadSiteData()}
            className="inline-flex items-center justify-center rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const { homepage: hp, statistics: stats, latestNews, featuredBlogs } = siteData;

  return (
    <div>
      {/* SECTION 3: HERO CAROUSEL */}
      <section
        aria-roledescription="carousel"
        aria-label="SUPSA Featured Highlights"
        className="relative bg-[#081933] overflow-hidden"
      >
        <div className="relative h-[430px] sm:h-[500px] lg:h-[580px] w-full">
          {slides.map((slide, idx) => {
            const isActive = idx === activeSlide;
            return (
              <div
                key={slide.id}
                aria-hidden={!isActive}
                className={`absolute inset-0 transition-opacity duration-700 ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <img
                  src={slide.imageUrl}
                  alt={slide.title}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081933]/95 via-[#0B2241]/60 to-[#081933]/25" />
                <div className="absolute inset-0 flex items-end pb-16 sm:pb-20">
                  <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
                    <div className="max-w-2xl space-y-3 sm:space-y-4">
                      <span className="inline-flex items-center rounded-full bg-[#00AEEF]/20 border border-[#00AEEF]/40 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#E0F2FE]">
                        Seeta University Pharmacy Students Association
                      </span>
                      <h1 className="font-display font-bold text-2xl sm:text-4xl lg:text-5xl text-white leading-tight">
                        {slide.title}
                      </h1>
                      <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
                        {slide.description}
                      </p>
                      {slide.ctaLabel && slide.ctaLink && (
                        <div className="pt-1">
                          <Link
                            to={slide.ctaLink}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#00AEEF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0284C7] transition shadow-md"
                          >
                            {slide.ctaLabel}
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Side Arrows */}
          {slides.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() =>
                  setActiveSlide((p) => (p - 1 + slides.length) % slides.length)
                }
                className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#081933]/70 text-white border border-white/20 flex items-center justify-center hover:bg-[#00AEEF] transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setActiveSlide((p) => (p + 1) % slides.length)}
                className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#081933]/70 text-white border border-white/20 flex items-center justify-center hover:bg-[#00AEEF] transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Dash-shaped pagination indicators */}
          {slides.length > 1 && (
            <div className="absolute bottom-5 left-0 right-0 z-20 flex items-center justify-center gap-2.5">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Go to slide ${idx + 1}`}
                  aria-current={idx === activeSlide}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeSlide
                      ? 'w-10 bg-[#00AEEF]'
                      : 'w-5 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 4: ANIMATED STATISTICS */}
      <section
        ref={statsRef}
        aria-label="SUPSA Key Statistics"
        className="bg-[#0B2241] text-white py-10 sm:py-12 border-y border-[#132F57]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div className="rounded-xl bg-[#0E2547] border border-[#132F57] p-5 text-center">
              <Users className="w-6 h-6 text-[#00AEEF] mx-auto mb-2" />
              <div className="text-3xl sm:text-4xl font-bold text-white">
                <AnimatedCounter
                  target={stats?.members ?? 125}
                  startAnimation={statsVisible}
                  reducedMotion={reducedMotion}
                />
              </div>
              <p className="text-xs sm:text-sm text-[#E0F2FE]/80 mt-1 font-medium">
                Members
              </p>
            </div>

            <div className="rounded-xl bg-[#0E2547] border border-[#132F57] p-5 text-center">
              <BookOpen className="w-6 h-6 text-[#00AEEF] mx-auto mb-2" />
              <div className="text-3xl sm:text-4xl font-bold text-white">
                <AnimatedCounter
                  target={stats?.publicResources ?? 25}
                  startAnimation={statsVisible}
                  reducedMotion={reducedMotion}
                />
              </div>
              <p className="text-xs sm:text-sm text-[#E0F2FE]/80 mt-1 font-medium">
                Public Academic Resources
              </p>
            </div>

            <div className="rounded-xl bg-[#0E2547] border border-[#132F57] p-5 text-center">
              <FolderCheck className="w-6 h-6 text-[#00AEEF] mx-auto mb-2" />
              <div className="text-3xl sm:text-4xl font-bold text-white">
                <AnimatedCounter
                  target={stats?.completedProjects ?? 13}
                  startAnimation={statsVisible}
                  reducedMotion={reducedMotion}
                />
              </div>
              <p className="text-xs sm:text-sm text-[#E0F2FE]/80 mt-1 font-medium">
                Completed Projects
              </p>
            </div>

            <div className="rounded-xl bg-[#0E2547] border border-[#132F57] p-5 text-center">
              <Clock className="w-6 h-6 text-[#00AEEF] mx-auto mb-2" />
              <div className="text-3xl sm:text-4xl font-bold font-mono text-white">
                {stats?.platformAccess || '24/7'}
              </div>
              <p className="text-xs sm:text-sm text-[#E0F2FE]/80 mt-1 font-medium">
                Platform Access
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: MOTTO, VISION AND MISSION */}
      <section className="py-14 sm:py-18 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <Reveal direction="up">
              <span className="text-xs font-bold uppercase tracking-widest text-[#00AEEF]">
                Our Foundation
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0B2241] mt-1">
                Motto, Vision & Mission
              </h2>
            </Reveal>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Vision */}
            <Reveal direction="up" delayMs={0}>
              <div className="h-full rounded-2xl bg-white border border-[#E2E8F0] p-6 sm:p-7 shadow-sm supsa-card-lift">
                <div className="w-11 h-11 rounded-xl bg-[#E0F2FE] text-[#0B2241] flex items-center justify-center mb-4">
                  <Eye className="w-5 h-5 text-[#0284C7]" />
                </div>
                <h3 className="font-display font-bold text-lg text-[#0B2241] mb-2">
                  Vision
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{hp.vision}</p>
              </div>
            </Reveal>

            {/* Mission */}
            <Reveal direction="up" delayMs={120}>
              <div className="h-full rounded-2xl bg-white border border-[#E2E8F0] p-6 sm:p-7 shadow-sm supsa-card-lift">
                <div className="w-11 h-11 rounded-xl bg-[#E0F2FE] text-[#0B2241] flex items-center justify-center mb-4">
                  <Target className="w-5 h-5 text-[#0284C7]" />
                </div>
                <h3 className="font-display font-bold text-lg text-[#0B2241] mb-2">
                  Mission
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{hp.mission}</p>
              </div>
            </Reveal>

            {/* Motto & Core Values */}
            <Reveal direction="up" delayMs={240}>
              <div className="h-full rounded-2xl bg-[#0B2241] text-white p-6 sm:p-7 shadow-sm supsa-card-lift">
                <div className="w-11 h-11 rounded-xl bg-[#132F57] text-[#00AEEF] flex items-center justify-center mb-4">
                  <Shield className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-lg text-white mb-2">
                  Motto & Core Values
                </h3>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#00AEEF] mb-3">
                  Motto: {hp.motto || 'Pharmacia Progrediens'}
                </p>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-200">
                  {hp.coreValues.map((cv, i) => (
                    <li key={i}>
                      <span className="font-semibold text-white">{cv.title}:</span>{' '}
                      {cv.description}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* SECTION 6: ABOUT SUPSA */}
      <section className="py-14 sm:py-18 bg-white border-y border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <Reveal direction="right">
              <div className="space-y-5">
                <span className="inline-block rounded-md bg-[#F0F9FF] border border-[#E0F2FE] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#0284C7]">
                  Who We Are
                </span>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0B2241]">
                  {hp.aboutHeading || 'About SUPSA'}
                </h2>
                <p className="text-base text-slate-600 leading-relaxed whitespace-pre-line">
                  {hp.aboutBody}
                </p>
                <div className="pt-2">
                  <Link
                    to="/about"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0B2241] px-5 py-3 text-sm font-semibold text-white hover:bg-[#132F57] transition"
                  >
                    Learn More About SUPSA
                    <ArrowRight className="w-4 h-4 text-[#00AEEF]" />
                  </Link>
                </div>
              </div>
            </Reveal>

            <Reveal direction="left" delayMs={120}>
              <div className="rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-md bg-[#F1F5F9] supsa-card-lift">
                <img
                  src={hp.aboutImageUrl || '/assets/about/about-supsa.jpg'}
                  alt="Seeta University Pharmacy Students Association members"
                  className="w-full h-[300px] sm:h-[380px] object-cover"
                />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* SECTION 7: PRESIDENT'S MESSAGE */}
      <section className="py-14 sm:py-18 bg-[#F0F9FF]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal direction="up">
            <div className="rounded-2xl bg-white border border-[#E2E8F0] shadow-sm p-6 sm:p-10 supsa-card-lift">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-4 flex flex-col items-center text-center">
                <AvatarInitials
                  name={hp.presidentName}
                  photoUrl={hp.presidentPhotoUrl}
                  className="w-44 h-52 sm:w-52 sm:h-60 rounded-2xl shadow-md"
                  textClassName="text-4xl font-bold"
                  imgClassName="w-full h-full object-cover object-[50%_20%]"
                />
                <h3 className="font-display font-bold text-lg text-[#0B2241] mt-4">
                  {hp.presidentName}
                </h3>
                <p className="text-xs font-semibold text-[#0284C7] uppercase tracking-wider mt-0.5">
                  {hp.presidentTitle}
                </p>
              </div>

              <div className="md:col-span-8 space-y-4">
                <div className="flex items-center gap-2 text-[#00AEEF]">
                  <Quote className="w-6 h-6" />
                  <span className="text-xs font-bold uppercase tracking-widest text-[#0B2241]">
                    Executive Address
                  </span>
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0B2241]">
                  {hp.presidentHeading || "President's Message"}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                  {hp.presidentMessage}
                </p>
              </div>
            </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* SECTION 8: LATEST NEWS */}
      <section className="py-14 sm:py-18 bg-white border-t border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#C81E2B]">
                Official Updates
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0B2241] mt-1">
                Latest News
              </h2>
            </div>
            <Link
              to="/news"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0B2241]"
            >
              View All News <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {latestNews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-10 text-center text-sm text-slate-500">
              No published news articles yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {latestNews.map((item, idx) => (
                <Reveal key={item.id} direction="up" delayMs={idx * 110}>
                  <article className="h-full rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm hover:shadow-md transition flex flex-col supsa-card-lift">
                  {item.featuredImageUrl && (
                    <div className="h-48 bg-[#F1F5F9] overflow-hidden">
                      <img
                        src={item.featuredImageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  )}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-xs mb-2">
                      <span className="rounded-md bg-[#E0F2FE] px-2.5 py-0.5 font-semibold text-[#0B2241]">
                        {item.category}
                      </span>
                      <span className="text-slate-400 flex items-center gap-1 font-mono text-[11px]">
                        <Calendar className="w-3 h-3" />
                        {new Date(item.publishedAt || item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-[#0B2241] line-clamp-2 mb-2">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 flex-1">
                      {item.excerpt}
                    </p>
                    <div className="mt-4 pt-3 border-t border-[#F1F5F9]">
                      <Link
                        to={`/news/${item.slug || item.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0284C7] hover:text-[#0B2241]"
                      >
                        Read More <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 9: FEATURED BLOG ARTICLES (SEPARATE FROM NEWS) */}
      <section className="py-14 sm:py-18 bg-[#F8FAFC] border-t border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#00AEEF]">
                Academic & Professional Writing
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0B2241] mt-1">
                Featured Blog Articles
              </h2>
            </div>
            <Link
              to="/blog"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0B2241]"
            >
              Explore Blog <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {featuredBlogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white p-10 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-[#00AEEF] mx-auto" />
              <p className="font-display font-semibold text-base text-[#0B2241]">
                Featured Blog Articles Coming Soon
              </p>
              <p className="text-sm text-slate-500 max-w-lg mx-auto">
                Educational and professional pharmacy articles authored by SUPSA members and faculty will appear here once published in Executive Management.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredBlogs.map((post, idx) => (
                <Reveal key={post.id} direction="up" delayMs={idx * 110}>
                  <article className="h-full rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm hover:shadow-md transition flex flex-col supsa-card-lift">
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
                    <div className="flex items-center justify-between gap-2 text-xs mb-2">
                      <span className="rounded-md bg-[#F0F9FF] border border-[#E0F2FE] px-2.5 py-0.5 font-semibold text-[#0284C7]">
                        {post.category}
                      </span>
                      <span className="text-slate-400 font-mono text-[11px]">
                        {new Date(post.publishedAt || post.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-[#0B2241] line-clamp-2 mb-2">
                      {post.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 flex-1">
                      {post.excerpt}
                    </p>
                    <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">By {post.author}</span>
                      <Link
                        to={`/blog/${post.slug || post.id}`}
                        className="inline-flex items-center gap-1 font-bold text-[#0284C7] hover:text-[#0B2241]"
                      >
                        Read Article <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 10: EMAIL SUBSCRIPTION */}
      <section className="py-14 sm:py-16 bg-[#0B2241] text-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="font-display font-bold text-2xl sm:text-3xl">
            Stay Connected with SUPSA
          </h2>
          <p className="text-sm sm:text-base text-[#E0F2FE]/85">
            Register your email address with SUPSA to stay informed when official
            announcements, events, and academic updates are shared.
          </p>

          <form onSubmit={handleSubscribe} className="max-w-xl mx-auto space-y-3 text-left">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address"
                className="flex-1 rounded-xl border border-[#132F57] bg-[#081933] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-[#00AEEF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#00AEEF] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0284C7] disabled:opacity-60 transition inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Subscribe
              </button>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 rounded border-slate-500 text-[#00AEEF] focus:ring-[#00AEEF]"
              />
              <span>
                I consent to SUPSA securely storing my email address for official
                association communications.
              </span>
            </label>

            {subFeedback && (
              <div
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium ${
                  subFeedback.type === 'success'
                    ? 'bg-[#16A34A]/20 text-emerald-200 border border-[#16A34A]/40'
                    : 'bg-[#C81E2B]/20 text-red-200 border border-[#C81E2B]/40'
                }`}
              >
                {subFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{subFeedback.text}</span>
              </div>
            )}
          </form>
        </div>
      </section>

      {/* SECTION 10B: DOWNLOAD MOBILE APP (hidden inside installed standalone app) */}
      <MobileAppInstallBanner />
    </div>
  );
};

