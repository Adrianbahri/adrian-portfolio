'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import {
  getMediaCropStyle,
  isVideoMediaUrl,
  type MediaPlatformKey,
  type MediaPlatformShowcase,
} from '@/lib/mediaShowcase';

interface StackedPhoneMediaPreviewProps {
  activePlatform: MediaPlatformKey;
  onSelectPlatform: (next: MediaPlatformKey) => void;
  tiktokData: MediaPlatformShowcase;
  youtubeData: MediaPlatformShowcase;
  isDark: boolean;
  onPauseChange?: (paused: boolean) => void;
}

const ACCENT_COLOR = '#EA6A12';

function ScrollablePhoneScreen({
  mediaUrl,
  alt,
  platformLabel,
  handle,
  channelUrl,
}: {
  mediaUrl: string;
  alt: string;
  platformLabel: string;
  handle: string;
  channelUrl: string;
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

  const openTargetUrl = () => {
    if (!channelUrl || channelUrl === '#') return;
    const win = window.open(channelUrl, '_blank', 'noopener,noreferrer');
    setStatus(win ? 'opened' : 'blocked');
  };

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;

    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollTop > 12 && !hasScrolled) {
      setHasScrolled(true);
    }

    const maxScroll = scrollHeight - clientHeight;
    if (maxScroll <= 24) return;

    const remaining = maxScroll - scrollTop;
    const reachedBottom = remaining <= 14;

    if (reachedBottom) {
      setAtBottom(true);
      if (!triggeredRef.current && status === 'idle') {
        triggeredRef.current = true;
        setStatus('arming');
        clearArmTimer();
        timerRef.current = window.setTimeout(() => {
          openTargetUrl();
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
        className="phone-scroll-screen h-full w-full overflow-y-auto overscroll-contain bg-black"
      >
        <a
          href={channelUrl || '#'}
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

        {/* Smooth Bottom Auto-Open Destination Footer */}
        <div className="flex flex-col items-center justify-center gap-2 border-t border-white/10 bg-[#0B0B0B] px-4 py-5 text-center">
          <p className="font-sans text-[11px] font-medium text-white/90">
            {status === 'arming'
              ? `Membuka ${platformLabel}...`
              : status === 'opened'
              ? 'Terbuka di tab baru'
              : status === 'blocked'
              ? 'Popup diblokir browser — tap untuk buka'
              : `Scroll sampai bawah untuk buka ${platformLabel}`}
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
            href={channelUrl || '#'}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              clearArmTimer();
              setStatus('opened');
            }}
            className="mt-0.5 inline-flex items-center gap-1 rounded-full px-3 py-1 font-sans text-[10.5px] font-medium transition-opacity hover:opacity-85"
            style={{
              backgroundColor:
                status === 'blocked' ? ACCENT_COLOR : 'rgba(255,255,255,0.1)',
              color: '#FFFFFF',
            }}
          >
            <span>{handle || `Open ${platformLabel}`}</span>
            <ArrowUpRight size={11} aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Subtle Initial Scroll Cue (fades away once user scrolls) */}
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

function PhoneMediaContent({
  data,
  platformLabel,
}: {
  data: MediaPlatformShowcase;
  platformLabel: string;
}) {
  const mediaUrl = data.mediaUrl || data.screenshots?.[0]?.url || '';
  const isVideo = isVideoMediaUrl(mediaUrl);

  if (mediaUrl && data.mediaScrollable && !isVideo) {
    return (
      <ScrollablePhoneScreen
        mediaUrl={mediaUrl}
        alt={`${data.title} ${platformLabel}`}
        platformLabel={platformLabel}
        handle={data.handle}
        channelUrl={data.channelUrl || '#'}
      />
    );
  }

  return (
    <a
      href={data.channelUrl || '#'}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${data.title} on ${platformLabel}`}
      className="group relative block h-full w-full overflow-hidden bg-black"
    >
      {mediaUrl ? (
        <div className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.015]">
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
              alt={`${data.title} ${platformLabel}`}
              style={getMediaCropStyle(data.mediaCrop)}
              className="block h-full w-full object-cover"
            />
          )}
        </div>
      ) : (
        <div className="flex h-full w-full items-center justify-center font-mono text-[11px] uppercase text-[#7E7A72]">
          {platformLabel} Preview
        </div>
      )}
    </a>
  );
}

function PhoneShell({
  isFront,
  isDark,
  label,
  onBringToFront,
  children,
}: {
  isFront: boolean;
  isDark: boolean;
  label: string;
  onBringToFront: () => void;
  children: React.ReactNode;
}) {
  const frameShadow = isDark
    ? isFront
      ? '0 30px 60px -18px rgba(0, 0, 0, 0.85), 0 10px 22px -10px rgba(0, 0, 0, 0.65)'
      : '0 20px 40px -16px rgba(0, 0, 0, 0.7)'
    : isFront
    ? '0 28px 56px -18px rgba(17, 17, 17, 0.3), 0 8px 20px -8px rgba(17, 17, 17, 0.14)'
    : '0 18px 34px -14px rgba(17, 17, 17, 0.2)';

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden rounded-none bg-black transition-shadow duration-500"
      style={{
        boxShadow: frameShadow,
      }}
    >
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {children}
      </div>

      {/* Depth Dimming Scrim (GPU-composited opacity instead of filter repaint) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 bg-black transition-opacity duration-700 ease-out"
        style={{ opacity: isFront ? 0 : 0.28 }}
      />

      {/* Click Shield when card is tucked in the back so clicking it smoothly brings it forward */}
      {!isFront && (
        <button
          type="button"
          onClick={onBringToFront}
          aria-label={`Bring ${label} preview to front`}
          className="absolute inset-0 z-40 cursor-pointer bg-transparent"
        />
      )}
    </div>
  );
}

export default function StackedPhoneMediaPreview({
  activePlatform,
  onSelectPlatform,
  tiktokData,
  youtubeData,
  isDark,
  onPauseChange,
}: StackedPhoneMediaPreviewProps) {
  const prevPlatformRef = useRef<MediaPlatformKey>(activePlatform);
  const [animGeneration, setAnimGeneration] = useState(0);

  useEffect(() => {
    if (prevPlatformRef.current !== activePlatform) {
      prevPlatformRef.current = activePlatform;
      setAnimGeneration((g) => g + 1);
    }
  }, [activePlatform]);

  const tiktokIsFront = activePlatform === 'tiktok';
  const youtubeIsFront = activePlatform === 'youtube';

  const tiktokAnim =
    animGeneration === 0
      ? undefined
      : tiktokIsFront
      ? 'to-front'
      : 'to-back';
  const youtubeAnim =
    animGeneration === 0
      ? undefined
      : youtubeIsFront
      ? 'to-front'
      : 'to-back';

  return (
    <div
      className="phone-stack-stage relative mx-auto my-4 h-[440px] w-[286px] sm:h-[465px] sm:w-[310px]"
      style={{ perspective: '1400px', perspectiveOrigin: '50% 48%' }}
      onMouseEnter={() => onPauseChange?.(true)}
      onMouseLeave={() => onPauseChange?.(false)}
    >
      <style>{`
        .phone-deck-card {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          transform-style: preserve-3d;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          will-change: transform, opacity;
        }
        .phone-deck-card[data-pos='front'] {
          z-index: 20;
          transform: translate3d(18px, 12px, 32px) rotateY(-7deg) rotateX(0.8deg) rotateZ(0.4deg) scale(1);
          opacity: 1;
        }
        .phone-deck-card[data-pos='back'] {
          z-index: 10;
          transform: translate3d(-42px, -14px, -56px) rotateY(-15deg) rotateX(1.6deg) rotateZ(-3deg) scale(0.91);
          opacity: 0.86;
        }
        .phone-deck-card[data-anim='to-front'] {
          animation: phoneOrbitToFront 880ms linear forwards;
        }
        .phone-deck-card[data-anim='to-back'] {
          animation: phoneOrbitToBack 880ms linear forwards;
        }
        @keyframes phoneOrbitToFront {
          0% {
            z-index: 10;
            transform: translate3d(-42px, -14px, -56px) rotateY(-15deg) rotateX(1.6deg) rotateZ(-3deg) scale(0.91);
            opacity: 0.86;
            animation-timing-function: cubic-bezier(0.42, 0, 0.7, 0.72);
          }
          45% {
            z-index: 22;
            transform: translate3d(50px, 2px, 16px) rotateY(6deg) rotateX(0.2deg) rotateZ(2.2deg) scale(0.975);
            opacity: 0.98;
            animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
          }
          100% {
            z-index: 20;
            transform: translate3d(18px, 12px, 32px) rotateY(-7deg) rotateX(0.8deg) rotateZ(0.4deg) scale(1);
            opacity: 1;
          }
        }
        @keyframes phoneOrbitToBack {
          0% {
            z-index: 20;
            transform: translate3d(18px, 12px, 32px) rotateY(-7deg) rotateX(0.8deg) rotateZ(0.4deg) scale(1);
            opacity: 1;
            animation-timing-function: cubic-bezier(0.42, 0, 0.7, 0.72);
          }
          45% {
            z-index: 10;
            transform: translate3d(-56px, -4px, -22px) rotateY(-19deg) rotateX(2.2deg) rotateZ(-4deg) scale(0.94);
            opacity: 0.92;
            animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
          }
          100% {
            z-index: 10;
            transform: translate3d(-42px, -14px, -56px) rotateY(-15deg) rotateX(1.6deg) rotateZ(-3deg) scale(0.91);
            opacity: 0.86;
          }
        }
        .phone-scroll-screen {
          scrollbar-width: none;
          -ms-overflow-style: none;
          scroll-behavior: smooth;
        }
        .phone-scroll-screen::-webkit-scrollbar {
          display: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .phone-deck-card[data-anim='to-front'],
          .phone-deck-card[data-anim='to-back'] {
            animation: none !important;
          }
        }
      `}</style>

      {/* PHONE 1: TIKTOK */}
      <div
        className="phone-deck-card absolute inset-0 h-full w-full"
        data-pos={tiktokIsFront ? 'front' : 'back'}
        data-anim={tiktokAnim}
      >
        <PhoneShell
          isFront={tiktokIsFront}
          isDark={isDark}
          label="TikTok"
          onBringToFront={() => onSelectPlatform('tiktok')}
        >
          <PhoneMediaContent data={tiktokData} platformLabel="TikTok" />
        </PhoneShell>
      </div>

      {/* PHONE 2: YOUTUBE */}
      <div
        className="phone-deck-card absolute inset-0 h-full w-full"
        data-pos={youtubeIsFront ? 'front' : 'back'}
        data-anim={youtubeAnim}
      >
        <PhoneShell
          isFront={youtubeIsFront}
          isDark={isDark}
          label="YouTube"
          onBringToFront={() => onSelectPlatform('youtube')}
        >
          <PhoneMediaContent data={youtubeData} platformLabel="YouTube" />
        </PhoneShell>
      </div>
    </div>
  );
}
