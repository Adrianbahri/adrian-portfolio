'use client';

import { useEffect, useRef, useState } from 'react';
import {
  getYouTubeId,
  toYouTubeEmbedUrl,
  type IdentitasVideoItem,
} from '@/lib/identitasShowcase';
import { isVideoMediaUrl } from '@/lib/mediaShowcase';

function PlayLineIcon({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <polygon points="6,4 20,12 6,20" />
    </svg>
  );
}

function PauseLineIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <line x1="8" y1="5" x2="8" y2="19" />
      <line x1="16" y1="5" x2="16" y2="19" />
    </svg>
  );
}

function VolumeOnLineIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <polygon points="4,9 9,9 14,5 14,19 9,15 4,15" />
      <path d="M17.5 8.5L20 12L17.5 15.5" />
    </svg>
  );
}

function VolumeOffLineIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <polygon points="4,9 9,9 14,5 14,19 9,15 4,15" />
      <line x1="17" y1="9" x2="21" y2="15" />
      <line x1="21" y1="9" x2="17" y2="15" />
    </svg>
  );
}

function SkipLineIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <polygon points="5,5 15,12 5,19" />
      <line x1="19" y1="5" x2="19" y2="19" />
    </svg>
  );
}

function SpinnerLineIcon({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="square"
      className="animate-spin"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" strokeOpacity="0.22" />
      <path d="M12 3a9 9 0 0 1 9 9" />
    </svg>
  );
}

interface IdentitasVideoSlotProps {
  vid: IdentitasVideoItem;
  palette: {
    bg: string;
    surface: string;
    border: string;
    ink: string;
    inkSoft: string;
    inkMuted: string;
    accent: string;
  };
  isMuted: boolean;
  onToggleMute: () => void;
  onForceMute: () => void;
  onRequestUnmute: () => void;
  onPlayingChange: (playing: boolean) => void;
  canSkip: boolean;
  onSkip: () => void;
  loopSingle: boolean;
  onEnded: () => void;
}

type PlayPhase = 'idle' | 'loading' | 'playing' | 'paused';

function resolveDirectMediaUrl(url: string): string {
  if (!url || !url.startsWith('/api/assets/')) return url;
  const baseUrl = (
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://api.dri4n.com'
  )
    .trim()
    .replace(/\/$/, '');
  return `${baseUrl}/storage/v1/object/public/portfolio-assets/${url.replace(
    /^\/api\/assets\//,
    ''
  )}`;
}

export function IdentitasVideoSlot({
  vid,
  palette,
  isMuted,
  onToggleMute,
  onForceMute,
  onRequestUnmute,
  onPlayingChange,
  canSkip,
  onSkip,
  loopSingle,
  onEnded,
}: IdentitasVideoSlotProps) {
  const [phase, setPhase] = useState<PlayPhase>('idle');
  const [hasError, setHasError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const directMediaUrl = resolveDirectMediaUrl(vid.mediaUrl);
  const directThumbUrl = vid.thumbnailUrl
    ? resolveDirectMediaUrl(vid.thumbnailUrl)
    : undefined;

  const ytId = getYouTubeId(vid.mediaUrl);
  const ytEmbed = toYouTubeEmbedUrl(vid.mediaUrl, {
    autoplay: true,
    mute: false,
    loop: loopSingle,
  });
  const isDirectVideo = isVideoMediaUrl(vid.mediaUrl);

  // Reset state whenever the video item changes
  useEffect(() => {
    setPhase('idle');
    setHasError(false);
  }, [vid.id, vid.mediaUrl]);

  const onPlayingChangeRef = useRef(onPlayingChange);
  onPlayingChangeRef.current = onPlayingChange;

  // Report playing status to parent for orange/gray number badge
  useEffect(() => {
    onPlayingChangeRef.current(phase === 'playing');
  }, [phase]);

  // Keep DOM <video>.muted strictly synced with parent exclusive-audio state
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const handleStartPlay = () => {
    setHasError(false);
    setPhase('loading');
    onRequestUnmute();
    requestAnimationFrame(() => {
      const el = videoRef.current;
      if (!el) return;
      el.muted = false;
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          el.muted = true;
          onForceMute();
          el.play().catch(() => {
            setPhase('idle');
          });
        });
      }
    });
  };

  const handleTogglePause = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      setPhase('loading');
      el.play().catch(() => setPhase('paused'));
    } else {
      el.pause();
      setPhase('paused');
    }
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleMute();
  };

  const handleSkipClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPhase('idle');
    onSkip();
  };

  // Static image fallback
  if (!isDirectVideo && !ytEmbed) {
    return (
      <div
        className="relative aspect-[9/16] w-1/2 overflow-hidden rounded-none sm:h-[66vh] sm:max-h-[620px] sm:w-auto"
        style={{ backgroundColor: palette.surface }}
      >
        {directMediaUrl ? (
          <img
            src={directMediaUrl}
            alt={vid.title}
            className="block h-full w-full object-cover"
          />
        ) : null}
      </div>
    );
  }

  // YouTube mode: grayscale thumbnail -> full color iframe on Play
  if (ytEmbed) {
    const thumbSrc =
      directThumbUrl ||
      (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '');

    return (
      <div
        className="group relative aspect-[9/16] w-1/2 overflow-hidden rounded-none sm:h-[66vh] sm:max-h-[620px] sm:w-auto"
        style={{ backgroundColor: palette.surface }}
      >
        {phase === 'idle' ? (
          <button
            type="button"
            onClick={() => setPhase('playing')}
            aria-label={`Putar ${vid.title}`}
            className="relative block h-full w-full cursor-pointer text-left"
          >
            {thumbSrc ? (
              <img
                src={thumbSrc}
                alt={vid.title}
                className="block h-full w-full object-cover grayscale transition-transform duration-500 group-hover:scale-[1.02]"
              />
            ) : null}
            <div className="absolute inset-0 bg-black/30 transition-colors duration-300 group-hover:bg-black/15" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="ml-1 text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] transition-transform duration-300 group-hover:scale-110">
                <PlayLineIcon size={34} />
              </span>
            </div>
          </button>
        ) : (
          <iframe
            src={ytEmbed}
            title={vid.title}
            onLoad={(e) => {
              try {
                e.currentTarget.contentWindow?.postMessage(
                  JSON.stringify({ event: 'listening' }),
                  '*'
                );
              } catch {
                // ignore cross-origin handshake errors
              }
            }}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        )}

        {canSkip && (
          <button
            type="button"
            onClick={handleSkipClick}
            aria-label="Video selanjutnya"
            title="Video selanjutnya"
            className="absolute bottom-3 right-3 z-10 cursor-pointer text-white/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] transition-transform hover:scale-110 hover:text-white"
          >
            <SkipLineIcon size={18} />
          </button>
        )}
      </div>
    );
  }

  // Direct MP4 / WebM / MOV mode (streams directly from api.dri4n.com CDN without proxy redirect hop)
  const showActiveVideo = phase !== 'idle';

  return (
    <div
      className="group relative aspect-[9/16] w-1/2 overflow-hidden rounded-none sm:h-[66vh] sm:max-h-[620px] sm:w-auto"
      style={{ backgroundColor: palette.surface }}
    >
      {/* Idle Preview Layer (grayscale, zero heavy download until Play) */}
      {!showActiveVideo ? (
        directThumbUrl ? (
          <img
            src={directThumbUrl}
            alt={vid.title}
            className="block h-full w-full object-cover grayscale transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <video
            key={`preview-${directMediaUrl}`}
            src={`${directMediaUrl}#t=0.5`}
            muted
            playsInline
            preload="metadata"
            className="block h-full w-full object-cover grayscale"
          />
        )
      ) : (
        <video
          ref={videoRef}
          key={`play-${directMediaUrl}`}
          src={directMediaUrl}
          poster={directThumbUrl || undefined}
          autoPlay
          muted={isMuted}
          playsInline
          preload="auto"
          loop={loopSingle}
          onLoadStart={() => setPhase('loading')}
          onWaiting={() => setPhase('loading')}
          onCanPlay={() => {
            const el = videoRef.current;
            if (el && !el.paused) setPhase('playing');
          }}
          onPlaying={() => setPhase('playing')}
          onPause={() => {
            setPhase((prev) => (prev === 'playing' ? 'paused' : prev));
          }}
          onError={() => {
            setHasError(true);
            setPhase('idle');
          }}
          onEnded={() => {
            if (!loopSingle) {
              setPhase('idle');
              onEnded();
            }
          }}
          onClick={() => handleTogglePause()}
          className={`block h-full w-full cursor-pointer object-cover ${
            phase === 'playing' ? '' : 'grayscale'
          }`}
        />
      )}

      {/* Idle Simple Line Play Icon (no fill, no background box, no border frame) */}
      {phase === 'idle' && (
        <button
          type="button"
          onClick={handleStartPlay}
          aria-label={`Putar ${vid.title}`}
          className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/25 transition-colors duration-300 hover:bg-black/15"
        >
          <span className="ml-1 text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] transition-transform duration-300 group-hover:scale-110">
            <PlayLineIcon size={36} />
          </span>
          {hasError && (
            <span className="sr-only">Coba putar ulang</span>
          )}
        </button>
      )}

      {/* Loading / Buffering Minimalist Line Spinner */}
      {phase === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
          <span
            className="drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
            style={{ color: palette.accent }}
          >
            <SpinnerLineIcon size={30} />
          </span>
        </div>
      )}

      {/* Paused Simple Line Play Icon */}
      {phase === 'paused' && (
        <button
          type="button"
          onClick={handleTogglePause}
          aria-label={`Lanjutkan ${vid.title}`}
          className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/25 transition-colors hover:bg-black/15"
        >
          <span className="ml-1 text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] transition-transform duration-200 hover:scale-110">
            <PlayLineIcon size={36} />
          </span>
        </button>
      )}

      {/* Simple Minimalist Industrial Line Controls (no background, no border frame) */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-3">
        {phase === 'playing' && (
          <button
            type="button"
            onClick={handleTogglePause}
            aria-label="Jeda video"
            title="Jeda video"
            className="cursor-pointer text-white/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] transition-transform hover:scale-110 hover:text-white"
          >
            <PauseLineIcon size={18} />
          </button>
        )}

        {phase !== 'idle' && (
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Nyalakan suara' : 'Bisukan suara'}
            title={
              isMuted
                ? 'Suara mati — klik untuk nyalakan'
                : 'Suara menyala — klik untuk bisukan'
            }
            className="cursor-pointer drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] transition-transform hover:scale-110"
            style={{
              color: !isMuted ? palette.accent : 'rgba(255,255,255,0.8)',
            }}
          >
            {isMuted ? (
              <VolumeOffLineIcon size={18} />
            ) : (
              <VolumeOnLineIcon size={18} />
            )}
          </button>
        )}

        {canSkip && (
          <button
            type="button"
            onClick={handleSkipClick}
            aria-label="Video selanjutnya"
            title="Video selanjutnya"
            className="cursor-pointer text-white/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] transition-transform hover:scale-110 hover:text-white"
          >
            <SkipLineIcon size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
