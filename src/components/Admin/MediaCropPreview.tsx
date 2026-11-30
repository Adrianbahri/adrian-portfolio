'use client';

import { useRef, useState } from 'react';
import { Move, RotateCcw } from 'lucide-react';
import {
  DEFAULT_MEDIA_CROP,
  getMediaCropStyle,
  isVideoMediaUrl,
  MediaCropConfig,
  normalizeMediaCrop,
} from '@/lib/mediaShowcase';

interface MediaCropPreviewProps {
  mediaUrl: string;
  label: string;
  crop?: MediaCropConfig;
  onChange: (nextCrop: MediaCropConfig) => void;
}

export default function MediaCropPreview({
  mediaUrl,
  label,
  crop,
  onChange,
}: MediaCropPreviewProps) {
  const current = normalizeMediaCrop(crop);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startX: number;
    startY: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!mediaUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: current.x,
      startY: current.y,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragStartRef.current.clientX) / rect.width) * 100;
    const dy = ((e.clientY - dragStartRef.current.clientY) / rect.height) * 100;

    // Dragging downward reveals more of the top (decreases y%), dragging upward reveals bottom (increases y%)
    const nextX = Math.round(
      Math.min(100, Math.max(0, dragStartRef.current.startX - dx))
    );
    const nextY = Math.round(
      Math.min(100, Math.max(0, dragStartRef.current.startY - dy))
    );

    onChange({
      ...current,
      x: nextX,
      y: nextY,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStartRef.current = null;
      setDragging(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Live 3:4 Crop Preview Frame (Exact 1:1 ratio with /art) */}
      <div
        ref={frameRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title={mediaUrl ? 'Geser (drag) untuk atur posisi crop' : undefined}
        className={`relative aspect-[3/4] w-full overflow-hidden rounded-[6px] border bg-[#0e0e0f] select-none touch-none ${
          dragging
            ? 'border-[#ff5a3d] cursor-grabbing'
            : mediaUrl
            ? 'border-[#2e2e32] hover:border-[#52525b] cursor-grab'
            : 'border-[#27272a]'
        }`}
      >
        {mediaUrl ? (
          isVideoMediaUrl(mediaUrl) ? (
            <video
              src={mediaUrl}
              autoPlay
              loop
              muted
              playsInline
              draggable={false}
              style={getMediaCropStyle(current)}
              className="pointer-events-none absolute inset-0 block h-full w-full object-cover"
            />
          ) : (
            <img
              src={mediaUrl}
              alt={`${label} crop preview`}
              draggable={false}
              style={getMediaCropStyle(current)}
              className="pointer-events-none absolute inset-0 block h-full w-full object-cover"
            />
          )
        ) : (
          <div className="absolute inset-0 flex items-center justify-center font-mono text-[10px] text-[#71717a]">
            No Media
          </div>
        )}

        {/* Rule-of-thirds crop guide overlay */}
        {mediaUrl && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity ${
              dragging ? 'opacity-80' : 'opacity-30'
            }`}
          >
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/40" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-white/40" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/40" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-white/40" />
          </div>
        )}

        {/* Admin-only frame ratio indicator */}
        {mediaUrl && (
          <div className="pointer-events-none absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1 rounded-[4px] bg-black/75 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-[#e4e4e7]">
            <span className="inline-flex items-center gap-1">
              <Move size={9} aria-hidden="true" className="text-[#ff5a3d]" />
              <span>3:4 Crop</span>
            </span>
            <span>
              {current.x}%, {current.y}% · {current.zoom.toFixed(2)}x
            </span>
          </div>
        )}
      </div>

      {/* Crop Controls (Admin Only) */}
      <div className="space-y-2.5 rounded-[6px] border border-[#27272a] bg-[#0e0e0f] p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#a1a1aa]">
            Crop &amp; Posisi
          </span>
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_MEDIA_CROP })}
            className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 font-mono text-[10px] text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f1eee9] transition-colors cursor-pointer"
            title="Reset crop ke default"
          >
            <RotateCcw size={10} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        {/* Quick Vertical Presets */}
        <div className="grid grid-cols-3 gap-1">
          {[
            { name: 'Atas', y: 0 },
            { name: 'Tengah', y: 50 },
            { name: 'Bawah', y: 100 },
          ].map((preset) => {
            const active = current.y === preset.y && current.x === 50;
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => onChange({ ...current, x: 50, y: preset.y })}
                className={`rounded-[4px] py-1 font-mono text-[10px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ff5a3d] text-[#0e0e0f] font-semibold'
                    : 'bg-[#1c1c1f] text-[#a1a1aa] hover:text-[#f1eee9]'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        {/* Sliders */}
        <div className="space-y-2 pt-0.5">
          <label className="block space-y-1">
            <span className="flex items-center justify-between font-mono text-[10px] text-[#a1a1aa]">
              <span>Vertikal (Y)</span>
              <span className="text-[#f1eee9]">{current.y}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={current.y}
              onChange={(e) =>
                onChange({ ...current, y: Number(e.target.value) })
              }
              className="w-full accent-[#ff5a3d] cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <span className="flex items-center justify-between font-mono text-[10px] text-[#a1a1aa]">
              <span>Horizontal (X)</span>
              <span className="text-[#f1eee9]">{current.x}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={current.x}
              onChange={(e) =>
                onChange({ ...current, x: Number(e.target.value) })
              }
              className="w-full accent-[#ff5a3d] cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <span className="flex items-center justify-between font-mono text-[10px] text-[#a1a1aa]">
              <span>Zoom</span>
              <span className="text-[#f1eee9]">{current.zoom.toFixed(2)}x</span>
            </span>
            <input
              type="range"
              min={1}
              max={2}
              step={0.05}
              value={current.zoom}
              onChange={(e) =>
                onChange({ ...current, zoom: Number(e.target.value) })
              }
              className="w-full accent-[#ff5a3d] cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
