import React, { useEffect, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useSite } from '../../contexts/SiteContext';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';
import type {
  GalleryItem,
  HeroSlide,
  HomepageSettings,
  SiteStatistics,
} from '../../lib/types';

interface SubscriberItem {
  id: string;
  email: string;
  consentGiven: boolean;
  subscribedAt: string;
}

interface SettingsResponse {
  homepage: HomepageSettings;
  statistics: SiteStatistics;
  subscribers: SubscriberItem[];
}

type Tab = 'hero' | 'brand' | 'president' | 'stats' | 'gallery' | 'contact' | 'subscribers';

export default function WebsiteSettingsPage() {
  const { reloadSiteData } = useSite();
  const [tab, setTab] = useState<Tab>('hero');
  const [homepage, setHomepage] = useState<HomepageSettings | null>(null);
  const [stats, setStats] = useState<SiteStatistics | null>(null);
  const [subscribers, setSubscribers] = useState<SubscriberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [newGallery, setNewGallery] = useState({
    title: '',
    caption: '',
    category: 'Campus Life',
    imageUrl: '',
  });

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<SettingsResponse>('/admin/settings');
      setHomepage(res.homepage);
      setStats(res.statistics);
      setSubscribers(res.subscribers || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: (err as Error).message || 'Failed to load website settings.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const saveHomepage = async (updated: HomepageSettings) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiRequest<HomepageSettings>('/admin/settings/homepage', {
        method: 'PUT',
        body: JSON.stringify(updated),
      });
      setHomepage(res);
      await reloadSiteData();
      setFeedback({ type: 'success', text: 'Website settings saved and published.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: (err as Error).message || 'Failed to save website settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const saveStatistics = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stats) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiRequest<SiteStatistics>('/admin/settings/statistics', {
        method: 'PUT',
        body: JSON.stringify({
          members: Number(stats.members),
          publicResources: Number(stats.publicResources),
          completedProjects: Number(stats.completedProjects),
          platformAccess: stats.platformAccess,
        }),
      });
      setStats(res);
      await reloadSiteData();
      setFeedback({ type: 'success', text: 'Homepage statistics updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: (err as Error).message || 'Failed to save statistics.',
      });
    } finally {
      setSaving(false);
    }
  };

  const exportSubscribersCsv = () => {
    const rows = [
      'email,consentGiven,subscribedAt',
      ...subscribers.map((s) => `${s.email},${s.consentGiven},${s.subscribedAt}`),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `supsa-email-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="p-8 text-sm text-slate-400">Loading website configuration...</div>;
  }
  if (!homepage || !stats) {
    return (
      <div className="p-8 text-sm text-[#C81E2B]">
        Unable to load settings. Ensure initial data is seeded.
      </div>
    );
  }

  const updateSlide = (idx: number, patch: Partial<HeroSlide>) => {
    const next = [...homepage.heroSlides];
    next[idx] = { ...next[idx], ...patch };
    setHomepage({ ...homepage, heroSlides: next });
  };

  const addSlide = () => {
    if (homepage.heroSlides.length >= 5) return;
    const next: HeroSlide[] = [
      ...homepage.heroSlides,
      {
        id: `slide-${Date.now()}`,
        imageUrl: '',
        title: 'New Hero Slide',
        description: 'Enter slide description...',
        ctaLabel: 'Learn More',
        ctaLink: '/about',
        order: homepage.heroSlides.length + 1,
      },
    ];
    setHomepage({ ...homepage, heroSlides: next });
  };

  const removeSlide = (idx: number) => {
    const next = homepage.heroSlides.filter((_, i) => i !== idx);
    setHomepage({ ...homepage, heroSlides: next });
  };

  const addGalleryPhoto = async () => {
    if (!newGallery.imageUrl.trim() || !newGallery.title.trim()) {
      setFeedback({
        type: 'error',
        text: 'Please enter a photo title and upload an image first.',
      });
      return;
    }
    const item: GalleryItem = {
      id: `gal-${Date.now()}`,
      title: newGallery.title.trim(),
      caption: newGallery.caption.trim(),
      category: newGallery.category.trim() || 'Campus Life',
      imageUrl: newGallery.imageUrl.trim(),
      createdAt: new Date().toISOString(),
    };
    const updated = {
      ...homepage,
      galleryImages: [item, ...(homepage.galleryImages || [])],
    };
    setHomepage(updated);
    setNewGallery({ title: '', caption: '', category: 'Campus Life', imageUrl: '' });
    await saveHomepage(updated);
  };

  const removeGalleryPhoto = async (id: string) => {
    const updated = {
      ...homepage,
      galleryImages: homepage.galleryImages.filter((g) => g.id !== id),
    };
    setHomepage(updated);
    await saveHomepage(updated);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#0B2241]">
          Website Media, Branding & Settings
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage hero carousel images, vision/mission text, president profile, statistics, gallery photos, and subscribers.
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl px-4 py-3 text-xs sm:text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
              : 'bg-red-50 text-[#C81E2B] border border-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-2xl border border-[#E2E8F0]">
        {(
          [
            { key: 'hero', label: 'Hero Carousel (5)' },
            { key: 'brand', label: 'Vision, Mission & About' },
            { key: 'president', label: "President's Message" },
            { key: 'stats', label: 'Statistics' },
            { key: 'gallery', label: 'Photo Gallery' },
            { key: 'contact', label: 'Contact & Social' },
            { key: 'subscribers', label: `Subscribers (${subscribers.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              tab === t.key
                ? 'bg-[#0B2241] text-white'
                : 'text-slate-600 hover:bg-[#F1F5F9]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'hero' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Configured slides: {homepage.heroSlides.length} / 5
            </p>
            <div className="flex gap-2">
              {homepage.heroSlides.length < 5 && (
                <button
                  onClick={addSlide}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B2241] text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Slide
                </button>
              )}
              <button
                onClick={() => saveHomepage(homepage)}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00AEEF] text-white text-xs font-semibold"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save Hero Slides
              </button>
            </div>
          </div>

          {homepage.heroSlides.map((slide, idx) => (
            <div
              key={slide.id}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm text-[#0B2241]">
                  Slide #{idx + 1}
                </h3>
                <button
                  onClick={() => removeSlide(idx)}
                  className="text-xs text-[#C81E2B] hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="aspect-video rounded-xl overflow-hidden bg-slate-100 border border-[#E2E8F0]">
                  {slide.imageUrl && (
                    <img
                      src={slide.imageUrl}
                      alt={slide.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="md:col-span-2 space-y-3">
                  <MediaUploadInput
                    label="Slide Image"
                    value={slide.imageUrl}
                    onChange={(url) => updateSlide(idx, { imageUrl: url })}
                    folder="/supsa/hero"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      value={slide.title}
                      onChange={(e) => updateSlide(idx, { title: e.target.value })}
                      placeholder="Slide Title"
                      className="sm:col-span-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={slide.order}
                      onChange={(e) => updateSlide(idx, { order: Number(e.target.value) || 1 })}
                      placeholder="Order"
                      className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={slide.description}
                    onChange={(e) => updateSlide(idx, { description: e.target.value })}
                    placeholder="Description"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={slide.ctaLabel || ''}
                      onChange={(e) => updateSlide(idx, { ctaLabel: e.target.value })}
                      placeholder="CTA Label (e.g. Learn More)"
                      className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
                    />
                    <input
                      value={slide.ctaLink || ''}
                      onChange={(e) => updateSlide(idx, { ctaLink: e.target.value })}
                      placeholder="CTA Path (e.g. /about)"
                      className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'brand' && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Official Motto
              </label>
              <input
                value={homepage.motto}
                onChange={(e) => setHomepage({ ...homepage, motto: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <MediaUploadInput
              label="About Section Image"
              value={homepage.aboutImageUrl}
              onChange={(url) => setHomepage({ ...homepage, aboutImageUrl: url })}
              folder="/supsa/about"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Vision</label>
            <textarea
              rows={2}
              value={homepage.vision}
              onChange={(e) => setHomepage({ ...homepage, vision: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Mission</label>
            <textarea
              rows={3}
              value={homepage.mission}
              onChange={(e) => setHomepage({ ...homepage, mission: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              About SUPSA Body Text
            </label>
            <textarea
              rows={4}
              value={homepage.aboutBody}
              onChange={(e) => setHomepage({ ...homepage, aboutBody: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>
          <button
            onClick={() => saveHomepage(homepage)}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00AEEF] text-white text-xs font-semibold"
          >
            <Save className="w-4 h-4" /> Save Branding & About
          </button>
        </div>
      )}

      {tab === 'president' && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                President Full Name
              </label>
              <input
                value={homepage.presidentName}
                onChange={(e) => setHomepage({ ...homepage, presidentName: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Official Title
              </label>
              <input
                value={homepage.presidentTitle}
                onChange={(e) => setHomepage({ ...homepage, presidentTitle: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <MediaUploadInput
            label="President Portrait Photograph"
            value={homepage.presidentPhotoUrl}
            onChange={(url) => setHomepage({ ...homepage, presidentPhotoUrl: url })}
            folder="/supsa/leadership"
          />
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Official President Message
            </label>
            <textarea
              rows={6}
              value={homepage.presidentMessage}
              onChange={(e) => setHomepage({ ...homepage, presidentMessage: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>
          <button
            onClick={() => saveHomepage(homepage)}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00AEEF] text-white text-xs font-semibold"
          >
            <Save className="w-4 h-4" /> Save President Section
          </button>
        </div>
      )}

      {tab === 'stats' && (
        <form
          onSubmit={saveStatistics}
          className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Members</label>
              <input
                type="number"
                value={stats.members}
                onChange={(e) => setStats({ ...stats, members: Number(e.target.value) })}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Public Academic Resources
              </label>
              <input
                type="number"
                value={stats.publicResources}
                onChange={(e) =>
                  setStats({ ...stats, publicResources: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Completed Projects
              </label>
              <input
                type="number"
                value={stats.completedProjects}
                onChange={(e) =>
                  setStats({ ...stats, completedProjects: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Platform Access Label
              </label>
              <input
                value={stats.platformAccess}
                onChange={(e) => setStats({ ...stats, platformAccess: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00AEEF] text-white text-xs font-semibold"
          >
            <Save className="w-4 h-4" /> Save Statistics
          </button>
        </form>
      )}

      {tab === 'gallery' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm space-y-3">
            <h3 className="font-display font-bold text-sm text-[#0B2241]">
              Add Photograph to Public Gallery
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                placeholder="Photo Title *"
                value={newGallery.title}
                onChange={(e) => setNewGallery((g) => ({ ...g, title: e.target.value }))}
                className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
              />
              <input
                placeholder="Category (e.g. Outreach, Academic)"
                value={newGallery.category}
                onChange={(e) => setNewGallery((g) => ({ ...g, category: e.target.value }))}
                className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
              />
              <input
                placeholder="Caption"
                value={newGallery.caption}
                onChange={(e) => setNewGallery((g) => ({ ...g, caption: e.target.value }))}
                className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
              />
            </div>
            <MediaUploadInput
              label="Gallery Photograph"
              value={newGallery.imageUrl}
              onChange={(url) => setNewGallery((g) => ({ ...g, imageUrl: url }))}
              folder="/supsa/gallery"
            />
            {newGallery.imageUrl && (
              <div className="rounded-xl overflow-hidden border border-[#E2E8F0] max-w-xs bg-[#F8FAFC]">
                <img
                  src={newGallery.imageUrl}
                  alt="Preview"
                  className="w-full h-36 object-cover"
                />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={addGalleryPhoto}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-60 text-white text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5" /> Add &amp; Publish Photo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(homepage.galleryImages || []).map((img) => (
              <div
                key={img.id}
                className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden shadow-sm"
              >
                <img
                  src={img.imageUrl}
                  alt={img.title}
                  className="w-full h-44 object-cover"
                />
                <div className="p-3.5 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display font-bold text-xs text-[#0B2241]">{img.title}</p>
                    <p className="text-[11px] text-slate-500">{img.category}</p>
                  </div>
                  <button
                    onClick={() => removeGalleryPhoto(img.id)}
                    className="p-1.5 text-slate-400 hover:text-[#C81E2B]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'contact' && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Primary WhatsApp
              </label>
              <input
                value={homepage.whatsappPrimary}
                onChange={(e) => setHomepage({ ...homepage, whatsappPrimary: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Secondary WhatsApp
              </label>
              <input
                value={homepage.whatsappSecondary}
                onChange={(e) =>
                  setHomepage({ ...homepage, whatsappSecondary: e.target.value })
                }
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Official Contact Email
              </label>
              <input
                value={homepage.contactEmail}
                onChange={(e) => setHomepage({ ...homepage, contactEmail: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Campus Location
              </label>
              <input
                value={homepage.contactLocation}
                onChange={(e) => setHomepage({ ...homepage, contactLocation: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            onClick={() => saveHomepage(homepage)}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00AEEF] text-white text-xs font-semibold"
          >
            <Save className="w-4 h-4" /> Save Contact Info
          </button>
        </div>
      )}

      {tab === 'subscribers' && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#0B2241]">
              Registered Email Subscribers ({subscribers.length})
            </h3>
            <button
              onClick={exportSubscribersCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2241] text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          {subscribers.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">No subscribers yet.</p>
          ) : (
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 text-left">Email</th>
                  <th className="px-4 py-3 text-left">Consent</th>
                  <th className="px-4 py-3 text-left">Subscribed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {subscribers.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-mono text-xs text-[#0B2241]">{s.email}</td>
                    <td className="px-4 py-3 text-xs text-[#16A34A]">
                      {s.consentGiven ? 'Consented' : 'No'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {new Date(s.subscribedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

