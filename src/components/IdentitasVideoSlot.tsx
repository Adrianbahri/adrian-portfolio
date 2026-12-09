'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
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
  loopSingle: boolean;
  onEnded: () => void;
}

type PlayPhase = 'idle' | 'loading' | 'playing' | 'paused';

export function IdentitasVideoSlot({
  vid,
  palette,
  loopSingle,
  onEnded,
}: IdentitasVideoSlotProps) {
  const [phase, setPhase] = useState<PlayPhase>('idle');
  const [muted, setMuted] = useState(false);
  const [hasError, setHasError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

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

  const handleStartPlay = () => {
    setHasError(false);
    setPhase('loading');
    // Trigger play on next frame once active <video> is mounted/ready
    requestAnimationFrame(() => {
      const el = videoRef.current;
      if (!el) return;
      el.muted = muted;
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Fallback to muted playback if browser blocks audio
          el.muted = true;
          setMuted(true);
          el.play().catch(() => {
            setPhase('idle');
          });
        });
      }
    });
  };

  const handleTogglePause = () => {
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
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  // Static image fallback (not video and not YouTube)
  if (!isDirectVideo && !ytEmbed) {
    return (
      <div
        className="relative aspect-[9/16] w-1/2 overflow-hidden rounded-none sm:h-[66vh] sm:max-h-[620px] sm:w-auto"
        style={{ backgroundColor: palette.surface }}
      >
        {vid.mediaUrl ? (
          <img
            src={vid.mediaUrl}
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
      vid.thumbnailUrl ||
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
                className="block h-full w-full object-cover grayscale transition-all duration-500 group-hover:scale-[1.02]"
              />
            ) : null}
            <div className="absolute inset-0 bg-black/35 transition-colors duration-300 group-hover:bg-black/20" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5">
              <span
                className="flex h-12 w-12 items-center justify-center border transition-all duration-300 group-hover:scale-105"
                style={{
                  borderColor: 'rgba(255,255,255,0.35)',
                  backgroundColor: 'rgba(10,10,10,0.68)',
                  color: palette.ink,
                }}
              >
                <Play size={18} className="ml-0.5 fill-current" />
              </span>
              <span
                className="font-mono text-[10px] uppercase tracking-[0.14em]"
                style={{ color: 'rgba(255,255,255,0.85)' }}
              >
                PLAY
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
      </div>
    );
  }

  // Direct MP4 / WebM / MOV mode:
  // Idle = grayscale thumbnail/first-frame + themed Play button (no heavy download yet)
  // Loading = downloading/buffering spinner overlay
  // Playing = full color video with click-to-pause & mute toggle
  const isColor = phase === 'playing';
  const showActiveVideo = phase !== 'idle';

  return (
    <div
      className="group relative aspect-[9/16] w-1/2 overflow-hidden rounded-none sm:h-[66vh] sm:max-h-[620px] sm:w-auto"
      style={{ backgroundColor: palette.surface }}
    >
      {/* Thumbnail / Idle Preview Layer (grayscale until playing) */}
      {!showActiveVideo ? (
        vid.thumbnailUrl ? (
          <img
            src={vid.thumbnailUrl}
            alt={vid.title}
            className="block h-full w-full object-cover grayscale transition-all duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <video
            key={`preview-${vid.mediaUrl}`}
            src={`${vid.mediaUrl}#t=0.5`}
            muted
            playsInline
            preload="metadata"
            className="block h-full w-full object-cover grayscale transition-all duration-500 group-hover:scale-[1.02]"
          />
        )
      ) : (
        <video
          ref={videoRef}
          key={`play-${vid.mediaUrl}`}
          src={vid.mediaUrl}
          poster={vid.thumbnailUrl || undefined}
          autoPlay
          muted={muted}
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
          onClick={handleTogglePause}
          className={`block h-full w-full cursor-pointer object-cover transition-[filter] duration-700 ease-out ${
            isColor ? 'grayscale-0' : 'grayscale'
          }`}
        />
      )}

      {/* Idle Play Button Overlay */}
      {phase === 'idle' && (
        <button
          type="button"
          onClick={handleStartPlay}
          aria-label={`Putar ${vid.title}`}
          className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-2.5 bg-black/35 transition-colors duration-300 hover:bg-black/20"
        >
          <span
            className="flex h-12 w-12 items-center justify-center border transition-all duration-300 group-hover:scale-105"
            style={{
              borderColor: 'rgba(255,255,255,0.35)',
              backgroundColor: 'rgba(10,10,10,0.72)',
              color: palette.ink,
            }}
          >
            <Play size={18} className="ml-0.5 fill-current" />
          </span>
          <span
            className="font-mono text-[10px] uppercase tracking-[0.14em]"
            style={{ color: 'rgba(255,255,255,0.88)' }}
          >
            {hasError ? 'RETRY PLAY' : 'PLAY VIDEO'}
          </span>
        </button>
      )}

      {/* Loading / Downloading Overlay */}
      {phase === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/50 backdrop-blur-[2px]">
          <span
            className="flex h-12 w-12 items-center justify-center border"
            style={{
              borderColor: palette.accent,
              backgroundColor: 'rgba(10,10,10,0.8)',
              color: palette.accent,
            }}
          >
            <Loader2 size={18} className="animate-spin" />
          </span>
          <span
            className="font-mono text-[10px] uppercase tracking-[0.14em]"
            style={{ color: palette.ink }}
          >
            LOADING...
          </span>
        </div>
      )}

      {/* Paused Overlay */}
      {phase === 'paused' && (
        <button
          type="button"
          onClick={handleTogglePause}
          aria-label={`Lanjutkan ${vid.title}`}
          className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-2 bg-black/35 transition-colors hover:bg-black/20"
        >
          <span
            className="flex h-12 w-12 items-center justify-center border"
            style={{
              borderColor: 'rgba(255,255,255,0.35)',
              backgroundColor: 'rgba(10,10,10,0.72)',
              color: palette.ink,
            }}
          >
            <Play size={18} className="ml-0.5 fill-current" />
          </span>
          <span
            className="font-mono text-[10px] uppercase tracking-[0.14em]"
            style={{ color: 'rgba(255,255,255,0.85)' }}
          >
            PAUSED
          </span>
        </button>
      )}

      {/* Minimal Bottom-Right Controls while Playing */}
      {phase === 'playing' && (
        <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <button
            type="button"
            onClick={handleTogglePause}
            aria-label="Jeda video"
            className="flex h-7 w-7 cursor-pointer items-center justify-center border bg-black/70 text-white transition-colors hover:bg-black/90"
            style={{ borderColor: 'rgba(255,255,255,0.2)' }}
          >
            <Pause size={12} />
          </button>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            className="flex h-7 w-7 cursor-pointer items-center justify-center border bg-black/70 text-white transition-colors hover:bg-black/90"
            style={{ borderColor: 'rgba(255,255,255,0.2)' }}
          >
            {muted ? <VolumeX size={12} /> : <Volume2 size={12} />}
          </button>
        </div>
      )}
    </div>
  );
}
