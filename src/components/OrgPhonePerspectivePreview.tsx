'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import {
  getMediaCropStyle,
  isVideoMediaUrl,
  type OrgBrandingAccount,
  type OrgBrandingKey,
} from '@/lib/mediaShowcase';

interface OrgPhonePerspectivePreviewProps {
  activeOrg: OrgBrandingKey;
  onSelectOrg?: (next: OrgBrandingKey) => void;
  arjunaData: OrgBrandingAccount;
  kkntData: OrgBrandingAccount;
  isDark: boolean;
  onPauseChange?: (paused: boolean) => void;
}

const ACCENT_COLOR = '#EA6A12';

function ScrollableOrgScreen({
  mediaUrl,
  alt,
  handle,
  instagramUrl,
}: {
  mediaUrl: string;
  alt: string;
  handle: string;
  instagramUrl: string;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [atBottom, setAtBottom] = useState(false);
  const [status, setStatus] = useState<
    'idle' | 'arming' | 'opened' | 'blocked'
  >('idle');

  const clearArmTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearArmTimer();
  }, []);

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;

    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollTop > 12 && !hasScrolled) setHasScrolled(true);

    const maxScroll = scrollHeight - clientHeight;
    if (maxScroll <= 24) return;

    const remaining = maxScroll - scrollTop;
    if (remaining <= 14) {
      setAtBottom(true);
      if (!triggeredRef.current && status === 'idle') {
        triggeredRef.current = true;
        setStatus('arming');
        clearArmTimer();
        timerRef.current = window.setTimeout(() => {
          if (!instagramUrl || instagramUrl === '#') return;
          const win = window.open(
            instagramUrl,
            '_blank',
            'noopener,noreferrer'
          );
          setStatus(win ? 'opened' : 'blocked');
        }, 1200);
      }
    } else {
      setAtBottom(false);
      if (status === 'arming') {
        clearArmTimer();
        triggeredRef.current = false;
        setStatus('idle');
      } else if (remaining > maxScroll * 0.25 && triggeredRef.current) {
        triggeredRef.current = false;
        setStatus('idle');
      }
    }
  };

  return (
    <div className="relative h-full w-full bg-black">
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="org-persp-scroll h-full w-full overflow-y-auto overscroll-contain bg-black"
      >
        <a
          href={instagramUrl || '#'}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${alt}`}
          onClick={() => {
            clearArmTimer();
            setStatus('opened');
          }}
          className="block w-full cursor-pointer"
        >
          <img
            src={mediaUrl}
            alt={alt}
            className="block h-auto w-full select-none"
            draggable={false}
          />
        </a>
        <div className="flex flex-col items-center justify-center gap-2 border-t border-white/10 bg-[#0B0B0B] px-4 py-5 text-center">
          <p className="font-sans text-[11px] font-medium text-white/90">
            {status === 'arming'
              ? 'Membuka Instagram...'
              : status === 'opened'
              ? 'Terbuka di tab baru'
              : status === 'blocked'
              ? 'Popup diblokir — tap untuk buka'
              : 'Scroll sampai bawah untuk buka Instagram'}
          </p>
          <div className="h-[2px] w-28 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full"
              style={{
                backgroundColor: ACCENT_COLOR,
                width:
                  status === 'arming' || status === 'opened' ? '100%' : '0%',
                transition:
                  status === 'arming'
                    ? 'width 1200ms cubic-bezier(0.22, 1, 0.36, 1)'
                    : 'width 200ms ease',
              }}
            />
          </div>
          <a
            href={instagramUrl || '#'}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              clearArmTimer();
              setStatus('opened');
            }}
            className="mt-0.5 inline-flex items-center gap-1 rounded-full px-3 py-1 font-sans text-[10.5px] font-medium text-white transition-opacity hover:opacity-85"
            style={{
              backgroundColor:
                status === 'blocked' ? ACCENT_COLOR : 'rgba(255,255,255,0.1)',
            }}
          >
            <span>@{handle.replace(/^@/, '')}</span>
            <ArrowUpRight size={11} aria-hidden="true" />
          </a>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-2.5 z-20 flex justify-center transition-opacity duration-300"
        style={{ opacity: hasScrolled || atBottom ? 0 : 1 }}
      >
        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/75 px-2.5 py-1 font-sans text-[10px] font-medium text-white/85 backdrop-blur-md">
          <span>Scroll</span>
          <ChevronDown size={10} className="animate-bounce" />
        </span>
      </div>
    </div>
  );
}

function OrgFaceMedia({
  data,
  isDark,
}: {
  data: OrgBrandingAccount;
  isDark: boolean;
}) {
  const mediaUrl = data.mediaUrl || '';
  const isVideo = isVideoMediaUrl(mediaUrl);

  if (mediaUrl && data.mediaScrollable && !isVideo) {
    return (
      <ScrollableOrgScreen
        mediaUrl={mediaUrl}
        alt={`${data.handle} Instagram branding`}
        handle={data.handle}
        instagramUrl={data.instagramUrl || '#'}
      />
    );
  }

  return (
    <a
      href={data.instagramUrl || '#'}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${data.handle} on Instagram`}
      className="group relative block h-full w-full overflow-hidden"
      style={{ backgroundColor: isDark ? '#141414' : '#E9E5DC' }}
    >
      {mediaUrl ? (
        <div className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.02]">
          {isVideo ? (
            <video
              key={mediaUrl}
              src={mediaUrl}
              autoPlay
              loop
              muted
              playsInline
              style={getMediaCropStyle(data.mediaCrop)}
              className="block h-full w-full object-cover"
            />
          ) : (
            <img
              src={mediaUrl}
              alt={`${data.handle} Instagram branding`}
              style={getMediaCropStyle(data.mediaCrop)}
              className="block h-full w-full object-cover"
            />
          )}
        </div>
      ) : (
        <div className="flex h-full w-full items-center justify-center font-mono text-[11px] uppercase text-[#7E7A72]">
          Instagram Preview
        </div>
      )}
    </a>
  );
}

export default function OrgPhonePerspectivePreview({
  activeOrg,
  arjunaData,
  kkntData,
  isDark,
  onPauseChange,
}: OrgPhonePerspectivePreviewProps) {
  const isArjuna = activeOrg === 'arjuna';

  return (
    <div
      className="relative mx-auto my-5 h-[470px] w-[264px] sm:h-[496px] sm:w-[280px]"
      style={{
        perspective: '1000px',
        perspectiveOrigin: '50% 50%',
      }}
      onMouseEnter={() => onPauseChange?.(true)}
      onMouseLeave={() => onPauseChange?.(false)}
    >
      <style>{`
        .org-flip-card {
          position: relative;
          width: 100%;
          height: 100%;
          transform-style: preserve-3d;
          transition: transform 860ms cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }
        .org-flip-face {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          overflow: hidden;
        }
        .org-flip-face-back {
          transform: rotateY(180deg) translateZ(1px);
        }
        .arjuna-mascot-sticker {
          filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.85))
            drop-shadow(0 14px 26px rgba(0, 0, 0, 0.7));
        }
        .org-persp-scroll {
          scrollbar-width: none;
          -ms-overflow-style: none;
          scroll-behavior: smooth;
        }
        .org-persp-scroll::-webkit-scrollbar {
          display: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .org-flip-card {
            transition: none !important;
          }
          .arjuna-mascot-sticker {
            animation: none !important;
          }
        }
      `}</style>

      {/* Single 2-Sided 3D Flip Canvas: +20deg (Arjuna UH) <-> 160deg = mirrored -20deg (KKNT Assamaturu) */}
      <div
        className="org-flip-card"
        style={{
          transform: isArjuna
            ? 'rotateY(20deg)'
            : 'rotateY(160deg)',
        }}
      >
        {/* Front Face: Arjuna UH (+20deg perspective) */}
        <div
          className="org-flip-face"
          style={{
            pointerEvents: isArjuna ? 'auto' : 'none',
            boxShadow: isDark
              ? '-16px 26px 52px -16px rgba(0, 0, 0, 0.78)'
              : '-16px 26px 48px -16px rgba(17, 17, 17, 0.24)',
          }}
        >
          <OrgFaceMedia data={arjunaData} isDark={isDark} />
        </div>

        {/* Back Face: KKNT Assamaturu (160deg + 180deg = mirrored -20deg perspective) */}
        <div
          className="org-flip-face org-flip-face-back"
          style={{
            pointerEvents: !isArjuna ? 'auto' : 'none',
            boxShadow: isDark
              ? '16px 26px 52px -16px rgba(0, 0, 0, 0.78)'
              : '16px 26px 48px -16px rgba(17, 17, 17, 0.24)',
          }}
        >
          <OrgFaceMedia data={kkntData} isDark={isDark} />
        </div>
      </div>

      {/* Floating 3D Arjuna UH Mascot GIF on Bottom-Right Corner */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[24px] -right-[40px] z-30 w-[176px] sm:w-[192px] transition-all duration-500 ease-out"
        style={{
          opacity: isArjuna ? 1 : 0,
          transform: isArjuna
            ? 'scale(1) translateY(0)'
            : 'scale(0.82) translateY(14px)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-2 -z-10 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(0,0,0,0.58) 0%, rgba(0,0,0,0.22) 48%, transparent 74%)',
          }}
        />
        <img
          src="/images/arjuna-mascot.gif"
          alt=""
          className="arjuna-mascot-sticker block h-auto w-full select-none"
          draggable={false}
        />
      </div>

      {/* Floating 3D KKNT Assamaturu Mascot GIF on Mirrored Bottom-Left Corner */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[24px] -left-[40px] z-30 w-[164px] sm:w-[180px] transition-all duration-500 ease-out"
        style={{
          opacity: !isArjuna ? 1 : 0,
          transform: !isArjuna
            ? 'scale(1) translateY(0)'
            : 'scale(0.82) translateY(14px)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-2 -z-10 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.24) 48%, transparent 74%)',
          }}
        />
        <img
          src="/images/kknt-mascot.gif"
          alt=""
          className="arjuna-mascot-sticker block h-auto w-full select-none"
          draggable={false}
        />
      </div>
    </div>
  );
}
