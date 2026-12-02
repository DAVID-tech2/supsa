import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useSite } from '../../contexts/SiteContext';
import type { GalleryItem } from '../../lib/types';

function Lightbox({
  images,
  index,
  onClose,
  onPrev,
  onNext,
}: {
  images: GalleryItem[];
  index: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const image = images[index];

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    },
    [onClose, onPrev, onNext]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [handleKeyDown]);

  if (!image) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        aria-label="Close"
        className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition"
      >
        <X className="w-5 h-5" />
      </button>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onPrev();
        }}
        disabled={index === 0}
        aria-label="Previous"
        className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition disabled:opacity-30"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>

      <div
        className="max-w-5xl w-full flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={image.imageUrl}
          alt={image.caption || image.title}
          className="max-h-[75vh] w-auto rounded-xl object-contain shadow-2xl"
        />
        {(image.title || image.caption) && (
          <div className="text-center max-w-xl px-4">
            {image.title && (
              <p className="font-display font-semibold text-white text-base">{image.title}</p>
            )}
            {image.caption && (
              <p className="text-white/80 text-sm mt-1">{image.caption}</p>
            )}
          </div>
        )}
        <p className="font-mono text-white/50 text-xs">
          {index + 1} / {images.length}
        </p>
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onNext();
        }}
        disabled={index === images.length - 1}
        aria-label="Next"
        className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition disabled:opacity-30"
      >
        <ChevronRight className="w-6 h-6" />
      </button>
    </div>,
    document.body
  );
}

export const GalleryPage: React.FC = () => {
  const { siteData, loading } = useSite();
  const images = siteData?.homepage?.galleryImages || [];
  const [activeCategory, setActiveCategory] = useState('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const categories = [
    'all',
    ...Array.from(new Set(images.map((img) => img.category).filter(Boolean))),
  ];

  const filtered =
    activeCategory === 'all'
      ? images
      : images.filter((img) => img.category === activeCategory);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <section className="bg-[#0B2241] text-white py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#132F57] border border-[#00AEEF]/30 px-3.5 py-1 text-xs font-mono uppercase tracking-wider text-[#E0F2FE] mb-4">
            <Camera className="w-3.5 h-3.5 text-[#00AEEF]" /> Gallery
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-5xl mb-3">
            SUPSA Photo Gallery
          </h1>
          <p className="text-sm sm:text-base text-[#E0F2FE]/85 max-w-2xl mx-auto">
            Moments from academic presentations, community outreach initiatives, and pharmacy student life at Seeta University.
          </p>
        </div>
      </section>

      {!loading && categories.length > 1 && (
        <section className="sticky top-0 z-10 bg-white border-b border-[#E2E8F0] shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex gap-1.5 overflow-x-auto">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`flex-shrink-0 px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition ${
                  activeCategory === cat
                    ? 'bg-[#00AEEF] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-[#F1F5F9] hover:text-[#0B2241]'
                }`}
              >
                {cat === 'all' ? 'All Photos' : cat}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-xl bg-slate-200 aspect-[4/3] animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-14 text-center">
            <Camera className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h2 className="font-display font-bold text-lg text-[#0B2241] mb-1">
              No Photos Available
            </h2>
            <p className="text-sm text-slate-500">
              Official photographs can be uploaded via the Executive Website Settings panel.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((img, idx) => (
              <button
                key={img.id || idx}
                onClick={() => setLightboxIndex(idx)}
                className="group relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-100 border border-[#E2E8F0] text-left focus:outline-none focus:ring-2 focus:ring-[#00AEEF]"
              >
                <img
                  src={img.imageUrl}
                  alt={img.caption || img.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081933]/85 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
                  {img.title && (
                    <p className="font-display font-bold text-white text-sm">{img.title}</p>
                  )}
                  {img.caption && (
                    <p className="text-white/85 text-xs line-clamp-2 mt-0.5">{img.caption}</p>
                  )}
                </div>
                {img.category && (
                  <span className="absolute top-3 left-3 bg-[#00AEEF] text-white text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize shadow-sm">
                    {img.category}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      {lightboxIndex !== null && (
        <Lightbox
          images={filtered}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onPrev={() => setLightboxIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
          onNext={() =>
            setLightboxIndex((i) => (i !== null && i < filtered.length - 1 ? i + 1 : i))
          }
        />
      )}
    </div>
  );
};
export default GalleryPage;
