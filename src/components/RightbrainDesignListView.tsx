'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  isDefaultMockDesigns,
  mapDesignThemesToIdentitasDesigns,
  parseIdentitasShowcase,
  type IdentitasDesignItem,
} from '@/lib/identitasShowcase';
import { useSiteSettings } from '@/hooks/useSiteSettings';
import { supabase } from '@/lib/supabase';
import { navigateWithCirclePortal } from '@/lib/portalTransition';

interface RightbrainDesignListViewProps {
  initialDesigns: IdentitasDesignItem[];
  initialSettings?: Record<string, string>;
}

type DesignCategoryFilter = 'all' | 'infografis' | 'banner';

const palette = {
  bg: '#0B0B0B',
  surface: '#121212',
  border: '#272727',
  borderStrong: '#3B3B3B',
  ink: '#F2EFE9',
  inkSoft: '#BDB9B0',
  inkMuted: '#8F8B83',
  accent: '#EA6A12',
};

export default function RightbrainDesignListView({
  initialDesigns,
  initialSettings,
}: RightbrainDesignListViewProps) {
  const router = useRouter();
  const { settings } = useSiteSettings(initialSettings);
  const [legacyDesigns, setLegacyDesigns] =
    useState<IdentitasDesignItem[]>(initialDesigns);
  const [filter, setFilter] = useState<DesignCategoryFilter>('all');
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data } = await supabase
          .from('design_themes')
          .select('*')
          .order('created_at', { ascending: false });
        if (mounted && data && data.length > 0) {
          setLegacyDesigns(mapDesignThemesToIdentitasDesigns(data as any[]));
        }
      } catch {
        // ignore fallback error
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const designs = useMemo(() => {
    const parsed = parseIdentitasShowcase(settings.identitas_showcase);
    if (!isDefaultMockDesigns(parsed.designs) && parsed.designs.length > 0) {
      return parsed.designs;
    }
    if (legacyDesigns.length > 0) {
      return legacyDesigns;
    }
    return initialDesigns;
  }, [settings.identitas_showcase, legacyDesigns, initialDesigns]);

  const filteredDesigns = useMemo(() => {
    if (filter === 'all') return designs;
    return designs.filter((item) => {
      const hay = `${item.title} ${(item.tags || []).join(' ')}`.toLowerCase();
      if (filter === 'banner') {
        return hay.includes('banner') || hay.includes('ucapan');
      }
      return (
        hay.includes('infografis') ||
        hay.includes('infographic') ||
        (!hay.includes('banner') && !hay.includes('ucapan'))
      );
    });
  }, [designs, filter]);

  const activeItem =
    activeIdx !== null && filteredDesigns[activeIdx]
      ? filteredDesigns[activeIdx]
      : null;

  const stepActive = (dir: -1 | 1) => {
    if (activeIdx === null || filteredDesigns.length <= 1) return;
    setActiveIdx(
      (activeIdx + dir + filteredDesigns.length) % filteredDesigns.length
    );
  };

  useEffect(() => {
    if (activeIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIdx(null);
      else if (e.key === 'ArrowRight') stepActive(1);
      else if (e.key === 'ArrowLeft') stepActive(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    if (activeIdx !== null) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeIdx]);

  return (
    <div
      data-dev-theme="dark"
      className="art-swiss-scope min-h-screen w-full overflow-x-clip selection:bg-[#EA6A12] selection:text-[#0B0B0B]"
      style={{ backgroundColor: palette.bg, color: palette.ink }}
    >
      {/* Ultra-Thin Swiss Midpoint Utility Bar */}
      <header
        className={`fixed inset-x-0 top-0 z-50 w-full transition-colors duration-200 ${
          activeItem ? '' : 'mix-blend-difference'
        }`}
        style={{ backgroundColor: activeItem ? palette.bg : 'transparent' }}
      >
        <div className="grid h-[28px] w-full grid-cols-2 items-center px-2.5 sm:px-3 font-sans text-[11px] font-semibold uppercase tracking-[0.02em] text-[#FFFFFF] [filter:contrast(1.35)]">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={(e) => navigateWithCirclePortal('/', router, e)}
              className="inline-flex cursor-pointer items-center gap-1 text-[#FFFFFF] hover:underline hover:underline-offset-[2px]"
            >
              <ArrowLeft size={10} aria-hidden="true" />
              <span>DEV</span>
            </button>
            <Link
              href="/rightbrain"
              className="hidden sm:inline font-medium normal-case text-[#FFFFFF] hover:underline hover:underline-offset-[2px]"
            >
              Adrian (Dri4n)
            </Link>
            <Link
              href="/rightbrain/about"
              className="hidden sm:inline text-[#FFFFFF] hover:underline hover:underline-offset-[2px]"
            >
              ABOUT
            </Link>
          </div>

          <div className="flex items-center justify-end gap-3 sm:justify-start">
            <nav
              aria-label="Creative archive sections"
              className="hidden sm:flex items-center gap-4"
            >
              <Link
                href="/rightbrain#photo"
                className="text-[#FFFFFF] hover:underline hover:underline-offset-[2px]"
              >
                PHOTO
              </Link>
              <Link
                href="/rightbrain#media-production"
                className="text-[#FFFFFF] underline underline-offset-[2px]"
              >
                MEDSOS
              </Link>
              <Link
                href="/rightbrain#print-works"
                className="text-[#FFFFFF] hover:underline hover:underline-offset-[2px]"
              >
                PRINT
              </Link>
              <Link
                href="/rightbrain#writing"
                className="text-[#FFFFFF] hover:underline hover:underline-offset-[2px]"
              >
                WRITING
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full px-3 pb-16 pt-14 sm:px-5 lg:px-7">
        {/* Minimal Swiss Header + Filter */}
        <div className="mb-8 flex flex-col justify-between gap-5 border-b pb-5 sm:flex-row sm:items-end" style={{ borderColor: palette.border }}>
          <div className="space-y-2">
            <Link
              href="/rightbrain#identitas-unhas"
              className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] transition-opacity hover:opacity-75"
              style={{ color: palette.inkMuted }}
            >
              <ArrowLeft size={11} aria-hidden="true" />
              <span>Back to Rightbrain</span>
            </Link>
            <h1 className="font-sans text-[26px] font-normal tracking-[-0.025em] sm:text-[32px]" style={{ color: palette.ink }}>
              Design Archive
            </h1>
            <p className="max-w-[540px] font-sans text-[13.5px] leading-[1.55]" style={{ color: palette.inkSoft }}>
              Complete collection of editorial infographics, data journalism carousels, and visual campaign banners created for PK Identitas Universitas Hasanuddin.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-sans text-[13px] tracking-[-0.01em]">
            {(
              [
                ['all', `All (${designs.length})`],
                ['infografis', 'Infografis'],
                ['banner', 'Desain Banner'],
              ] as [DesignCategoryFilter, string][]
            ).map(([key, label]) => {
              const isSelected = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setFilter(key);
                    setActiveIdx(null);
                  }}
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  style={{
                    color: isSelected ? palette.ink : palette.inkMuted,
                    fontWeight: isSelected ? 600 : 400,
                    textDecoration: isSelected ? 'underline' : 'none',
                    textUnderlineOffset: '4px',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4:5 Editorial Grid of All Design Packages */}
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filteredDesigns.map((des, idx) => {
            const totalSlides =
              1 + (Array.isArray(des.extraImages) ? des.extraImages.length : 0);
            return (
              <button
                key={des.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className="group flex cursor-pointer flex-col text-left"
              >
                <div
                  className="relative aspect-[4/5] w-full overflow-hidden rounded-none"
                  style={{ backgroundColor: palette.surface }}
                >
                  <img
                    src={des.image}
                    alt={des.title}
                    loading={idx < 10 ? 'eager' : 'lazy'}
                    className="block h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                  {totalSlides > 1 && (
                    <span className="absolute bottom-2 right-2 bg-black/75 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.06em] text-white/90 backdrop-blur-sm">
                      {totalSlides} slides
                    </span>
                  )}
                </div>

                <h2
                  className="mt-2 line-clamp-2 font-sans text-[12.5px] font-normal leading-[1.35] tracking-[-0.01em] group-hover:underline group-hover:underline-offset-[2px]"
                  style={{ color: palette.ink }}
                >
                  {des.title}
                </h2>
              </button>
            );
          })}
        </div>
      </main>

      {/* Full-Width Sidebarless Horizontal Slide Reader */}
      {activeItem && activeIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Horizontal reader for ${activeItem.title}`}
          className="fixed inset-x-0 bottom-0 top-[28px] z-40 overflow-hidden"
          style={{ backgroundColor: palette.bg, color: palette.ink }}
        >
          <button
            type="button"
            onClick={() => setActiveIdx(null)}
            aria-label="Close design reader"
            className="fixed right-2.5 top-[36px] z-50 flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-none transition-colors hover:opacity-80"
            style={{
              backgroundColor: palette.surface,
              border: `1px solid ${palette.border}`,
              color: palette.ink,
            }}
          >
            <X size={14} aria-hidden="true" />
          </button>

          <div
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
            className="flex h-full w-full items-center gap-2.5 overflow-x-auto overflow-y-hidden px-3 py-3 pr-12"
          >
            {[activeItem.image, ...(activeItem.extraImages || [])]
              .filter(Boolean)
              .map((imgSrc, sIdx) => (
                <div
                  key={`${activeItem.id}-slide-${sIdx}`}
                  className="h-[calc(100vh-56px)] shrink-0 overflow-hidden rounded-none"
                  style={{ backgroundColor: palette.surface }}
                >
                  <img
                    src={imgSrc}
                    alt={`${activeItem.title} slide ${sIdx + 1}`}
                    loading={sIdx < 3 ? 'eager' : 'lazy'}
                    className="block h-full w-auto max-w-none object-contain"
                  />
                </div>
              ))}
          </div>

          {filteredDesigns.length > 1 && (
            <div
              className="fixed bottom-3 left-3 z-50 flex items-center gap-2 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em]"
              style={{
                backgroundColor: 'rgba(11, 11, 11, 0.82)',
                border: `1px solid ${palette.border}`,
                color: palette.inkMuted,
                backdropFilter: 'blur(8px)',
              }}
            >
              <span className="tabular-nums text-[#F2EFE9]">
                {String(activeIdx + 1).padStart(2, '0')} /{' '}
                {String(filteredDesigns.length).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => stepActive(-1)}
                  aria-label="Previous design package"
                  className="flex h-[22px] w-[22px] cursor-pointer items-center justify-center rounded-none transition-colors hover:opacity-80"
                  style={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                    color: palette.ink,
                  }}
                >
                  <ChevronLeft size={12} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => stepActive(1)}
                  aria-label="Next design package"
                  className="flex h-[22px] w-[22px] cursor-pointer items-center justify-center rounded-none transition-colors hover:opacity-80"
                  style={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                    color: palette.ink,
                  }}
                >
                  <ChevronRight size={12} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
