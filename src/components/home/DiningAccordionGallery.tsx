import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { useRoyalApp } from '../../context/RoyalAppContext';
import type { SiteMediaTag } from '../../types/royal';

type GalleryTag = 'All' | SiteMediaTag;
const GALLERY_TABS: GalleryTag[] = ['All', 'Exterior', 'Dining Hall', 'Live Kitchen', 'Food & Sweets'];

export function DiningAccordionGallery() {
  const { mediaLibrary } = useRoyalApp();
  const [filter, setFilter] = useState<GalleryTag>('All');
  const [expandedIdx, setExpandedIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const activePhotos = useMemo(
    () =>
      mediaLibrary
        .filter((m) => m.isActive && m.type === 'photo')
        .map((m) => ({ src: m.url, caption: m.caption || m.title, tag: m.tag })),
    [mediaLibrary],
  );

  const activeVideos = useMemo(
    () => mediaLibrary.filter((m) => m.isActive && m.type === 'video'),
    [mediaLibrary],
  );

  const photos = useMemo(
    () =>
      filter === 'All'
        ? activePhotos
        : activePhotos.filter((p) => p.tag === filter),
    [filter, activePhotos],
  );

  // Show 6 slats at a time in the expanding accordion strip, plus thumbnails to browse all
  const slatPhotos = useMemo(() => photos.slice(0, 6), [photos]);
  const safeExpanded = Math.min(expandedIdx, Math.max(0, slatPhotos.length - 1));
  const activeLightbox =
    lightboxIdx !== null ? photos[lightboxIdx % photos.length] : null;

  const stepLightbox = (delta: number) => {
    if (lightboxIdx === null || photos.length === 0) return;
    setLightboxIdx((lightboxIdx + delta + photos.length) % photos.length);
  };

  return (
    <section id="dining-gallery" className="bg-[#160508] text-[#FAF3E6] py-14 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-7">
        {/* Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#F5B700]">
              Real Photos · Sawaiya Hasan, NH-30
            </p>
            <h2 className="font-poster font-extrabold uppercase tracking-tight text-4xl sm:text-5xl lg:text-[56px] leading-[0.95]">
              Dining at Batohi Dhaba
            </h2>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {GALLERY_TABS.map((tab) => {
              const active = filter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setFilter(tab);
                    setExpandedIdx(0);
                    setLightboxIdx(null);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F5B700] text-[#1D0F0E]'
                      : 'bg-[#2C0B12] text-[#FAF3E6]/80 hover:bg-[#8B0D22]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Expanding Vertical Slats (Video 00:21–00:24) */}
        <div className="hidden lg:flex h-[440px] gap-2.5">
          {slatPhotos.map((photo, idx) => {
            const isOpen = idx === safeExpanded;
            return (
              <button
                key={photo.src}
                type="button"
                onMouseEnter={() => setExpandedIdx(idx)}
                onClick={() => {
                  if (isOpen) setLightboxIdx(idx);
                  else setExpandedIdx(idx);
                }}
                style={{ flex: isOpen ? '3.8 1 0%' : '1 1 0%' }}
                className="relative h-full rounded-2xl overflow-hidden border border-[#F5B700]/25 bg-[#2C0B12] text-left transition-[flex] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer group"
                aria-label={`Inspect photo: ${photo.caption}`}
              >
                <img
                  src={photo.src}
                  alt={photo.caption}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#160508]/92 via-[#160508]/20 to-transparent" />

                {isOpen ? (
                  <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4">
                    <div className="space-y-1 max-w-md">
                      <p className="text-[11px] font-semibold text-[#F5B700]">
                        {String(idx + 1).padStart(2, '0')} · {photo.tag}
                      </p>
                      <p className="text-base font-semibold text-[#FAF3E6] leading-snug">
                        {photo.caption}
                      </p>
                    </div>
                    <span className="w-10 h-10 rounded-full bg-[#F5B700] text-[#1D0F0E] inline-flex items-center justify-center shrink-0">
                      <Expand className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                ) : (
                  <div className="absolute inset-x-0 bottom-4 flex justify-center">
                    <span className="font-mono text-xs font-bold text-[#F5B700]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Mobile / Tablet Swipeable Photo Strip */}
        <div className="flex lg:hidden gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
          {photos.map((photo, idx) => (
            <button
              key={photo.src}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="relative w-[78vw] max-w-[320px] aspect-[4/3] rounded-2xl overflow-hidden border border-[#F5B700]/30 shrink-0 text-left cursor-pointer"
            >
              <img
                src={photo.src}
                alt={photo.caption}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#160508]/92 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3.5 space-y-0.5">
                <p className="text-[10px] font-semibold text-[#F5B700]">{photo.tag}</p>
                <p className="text-xs font-medium text-[#FAF3E6] line-clamp-2">{photo.caption}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Remaining Real Photos Compact Grid (Desktop) */}
        {photos.length > 6 && (
          <div className="hidden lg:grid grid-cols-7 gap-2.5 pt-1">
            {photos.slice(6).map((photo, i) => {
              const globalIdx = i + 6;
              return (
                <button
                  key={`${photo.src}-${globalIdx}`}
                  type="button"
                  onClick={() => setLightboxIdx(globalIdx)}
                  className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-[#FAF3E6]/15 hover:border-[#F5B700] cursor-pointer"
                  aria-label={`View photo: ${photo.caption}`}
                >
                  <img
                    src={photo.src}
                    alt={photo.caption}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/25 group-hover:bg-black/0 transition-colors" />
                </button>
              );
            })}
          </div>
        )}

        {/* Live Promotional Videos uploaded by Owner */}
        {activeVideos.length > 0 && (
          <div className="space-y-4 pt-6 border-t border-[#FAF3E6]/12">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#F5B700]">Featured Reels &amp; Videos</p>
              <h3 className="font-poster uppercase text-2xl sm:text-3xl tracking-wide text-[#FAF3E6]">
                Watch Our Kitchen Live
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeVideos.map((vid) => (
                <div
                  key={vid.id}
                  className="rounded-2xl overflow-hidden border border-[#F5B700]/25 bg-[#2C0B12] flex flex-col"
                >
                  <video
                    src={vid.url}
                    poster={vid.posterUrl || undefined}
                    controls
                    muted
                    playsInline
                    preload="metadata"
                    className="w-full aspect-video object-cover bg-black"
                  />
                  <div className="p-3.5 space-y-0.5">
                    <p className="text-sm font-bold text-[#FAF3E6]">{vid.title}</p>
                    {vid.caption && (
                      <p className="text-xs text-[#FAF3E6]/75 line-clamp-2">{vid.caption}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {activeLightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Photo gallery viewer"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close viewer"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#2C0B12] border border-[#F5B700]/50 text-[#F5B700] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              stepLightbox(-1);
            }}
            aria-label="Previous photo"
            className="absolute left-3 sm:left-6 w-10 h-10 rounded-full bg-[#2C0B12] border border-[#F5B700]/50 text-[#F5B700] inline-flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="max-w-4xl w-full space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="rounded-2xl overflow-hidden border border-[#F5B700]/40 bg-[#160508] max-h-[75vh] flex items-center justify-center">
              <img
                src={activeLightbox.src}
                alt={activeLightbox.caption}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            <div className="text-center space-y-1 px-2">
              <p className="text-xs font-semibold text-[#F5B700]">
                {activeLightbox.tag} · {(lightboxIdx ?? 0) + 1} / {photos.length}
              </p>
              <p className="text-sm text-[#FAF3E6]/90">{activeLightbox.caption}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              stepLightbox(1);
            }}
            aria-label="Next photo"
            className="absolute right-3 sm:right-6 w-10 h-10 rounded-full bg-[#2C0B12] border border-[#F5B700]/50 text-[#F5B700] inline-flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
