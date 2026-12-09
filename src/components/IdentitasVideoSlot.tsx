'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getYouTubeId,
  toYouTubeEmbedUrl,
  type IdentitasVideoItem,
} from '@/lib/identitasShowcase';
import { isVideoMediaUrl } from '@/lib/mediaShowcase';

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
              <Play
                size={34}
                strokeWidth={1.75}
                className="ml-1 fill-white/90 text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] transition-transform duration-300 group-hover:scale-110"
              />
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
            <SkipForward size={18} strokeWidth={2} />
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

      {/* Idle Simple Play Icon (no background box, no border frame) */}
      {phase === 'idle' && (
        <button
          type="button"
          onClick={handleStartPlay}
          aria-label={`Putar ${vid.title}`}
          className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/25 transition-colors duration-300 hover:bg-black/15"
        >
          <Play
            size={36}
            strokeWidth={1.75}
            className="ml-1 fill-white/90 text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] transition-transform duration-300 group-hover:scale-110"
          />
          {hasError && (
            <span className="sr-only">Coba putar ulang</span>
          )}
        </button>
      )}

      {/* Loading / Buffering Simple Spinner (no box/frame) */}
      {phase === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
          <Loader2
            size={30}
            strokeWidth={2}
            className="animate-spin drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
            style={{ color: palette.accent }}
          />
        </div>
      )}

      {/* Paused Simple Play Icon (no box/frame) */}
      {phase === 'paused' && (
        <button
          type="button"
          onClick={handleTogglePause}
          aria-label={`Lanjutkan ${vid.title}`}
          className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/25 transition-colors hover:bg-black/15"
        >
          <Play
            size={36}
            strokeWidth={1.75}
            className="ml-1 fill-white/90 text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] transition-transform duration-200 hover:scale-110"
          />
        </button>
      )}

      {/* Simple Minimalist Bottom-Right Controls (no background, no border frame) */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-3">
        {phase === 'playing' && (
          <button
            type="button"
            onClick={handleTogglePause}
            aria-label="Jeda video"
            title="Jeda video"
            className="cursor-pointer text-white/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] transition-transform hover:scale-110 hover:text-white"
          >
            <Pause size={18} strokeWidth={2} />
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
              <VolumeX size={18} strokeWidth={2} />
            ) : (
              <Volume2 size={18} strokeWidth={2} />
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
            <SkipForward size={18} strokeWidth={2} />
          </button>
        )}
      </div>
    </div>
  );
}
