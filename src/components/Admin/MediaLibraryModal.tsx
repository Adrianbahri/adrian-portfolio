'use client';

import { useState, useEffect } from 'react';
import { X, Image as ImageIcon, Plus, Loader2, Check, Trash2, Film } from 'lucide-react';
import { supabase, uploadPortfolioAsset } from '@/lib/supabase';

const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'm4v']);
const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'avif']);

function isVideoAsset(url: string): boolean {
  const ext = url.split('?')[0].split('.').pop()?.toLowerCase() || '';
  return VIDEO_EXTS.has(ext);
}

type MediaFilter = 'all' | 'image' | 'video';

interface MediaLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
  title?: string;
  defaultFilter?: MediaFilter;
}

export default function MediaLibraryModal({
  isOpen,
  onClose,
  onSelect,
  title = 'Select from Media Library',
  defaultFilter = 'all',
}: MediaLibraryModalProps) {
  const [photos, setPhotos] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [filter, setFilter] = useState<MediaFilter>(defaultFilter);

  useEffect(() => {
    if (isOpen) {
      setFilter(defaultFilter);
      fetchPhotos();
      setSelectedUrl(null);
    }
  }, [isOpen, defaultFilter]);

  const fetchPhotos = async () => {
    setLoading(true);
    try {
      // 1. Fetch root items from the portfolio-assets bucket
      const { data: rootItems, error: rootError } = await supabase.storage
        .from('portfolio-assets')
        .list('', { limit: 150 });

      if (rootError) throw rootError;

      const items = rootItems || [];

      // Separate root files and subfolders
      const rootFiles = items.filter(item => item.metadata !== null && item.name !== '.emptyFolderPlaceholder');
      const folders = items.filter(item => item.metadata === null);

      // 2. Fetch contents of each folder in parallel
      const folderPromises = folders.map(async (folder) => {
        try {
          const { data: folderItems, error: folderError } = await supabase.storage
            .from('portfolio-assets')
            .list(folder.name, { limit: 150 });

          if (folderError) return [];

          return (folderItems || [])
            .filter(item => item.metadata !== null && item.name !== '.emptyFolderPlaceholder')
            .map(item => ({
              id: item.id,
              name: item.name,
              created_at: item.created_at || item.updated_at,
              image_url: `/api/assets/${folder.name}/${item.name}`
            }));
        } catch (e) {
          console.error(`Error listing folder ${folder.name}:`, e);
          return [];
        }
      });

      const nestedItemsArray = await Promise.all(folderPromises);

      // 3. Map root files to correct image_url proxy paths
      const mappedRootFiles = rootFiles.map(item => ({
        id: item.id,
        name: item.name,
        created_at: item.created_at || item.updated_at,
        image_url: `/api/assets/${item.name}`
      }));

      // 4. Merge all items and sort by date descending (newest first)
      const allAssets = [
        ...mappedRootFiles,
        ...nestedItemsArray.flat()
      ];

      allAssets.sort((a, b) => {
        const dateA = new Date(a.created_at || 0).getTime();
        const dateB = new Date(b.created_at || 0).getTime();
        return dateB - dateA;
      });

      // Filter image, video, and PDF types to display in the selector grid
      const mediaAssets = allAssets.filter(asset => {
        const ext = asset.name.split('.').pop()?.toLowerCase() || '';
        return IMAGE_EXTS.has(ext) || VIDEO_EXTS.has(ext) || ext === 'pdf';
      });

      setPhotos(mediaAssets);
    } catch (err) {
      console.error('Error fetching global storage assets:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadProgress(0);
    try {
      const fileList = Array.from(files);
      const uploadedPhotos: Array<{ image_url: string }> = [];
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const fileExt = (file.name.split('.').pop() || 'jpg').toLowerCase();
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
        const filePath = `gallery/${fileName}`;

        const cleanProxyUrl = await uploadPortfolioAsset(filePath, file, (pct) => {
          const overall = Math.round(((i + pct / 100) / fileList.length) * 100);
          setUploadProgress(overall);
        });
        uploadedPhotos.push({ image_url: cleanProxyUrl });
      }

      await fetchPhotos();
      
      // Auto-select the first newly uploaded asset
      if (uploadedPhotos.length > 0 && uploadedPhotos[0]?.image_url) {
        setSelectedUrl(uploadedPhotos[0].image_url);
      }
    } catch (err: any) {
      alert('Upload failed: ' + err.message);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  const handleConfirmSelect = () => {
    if (selectedUrl) {
      onSelect(selectedUrl);
      onClose();
    }
  };

  const handleDelete = async (e: React.MouseEvent, imageUrl: string) => {
    e.stopPropagation();
    if (!confirm('Hapus aset ini secara permanen dari Supabase Storage?')) return;

    try {
      const storagePath = imageUrl.replace(/^\/api\/assets\//, '');
      const { error } = await supabase.storage.from('portfolio-assets').remove([storagePath]);
      if (error) throw error;

      await supabase.from('gallery').delete().eq('image_url', imageUrl);
      
      if (selectedUrl === imageUrl) {
        setSelectedUrl(null);
      }
      
      fetchPhotos();
    } catch (err: any) {
      alert('Gagal menghapus file: ' + err.message);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredPhotos = photos.filter((photo) => {
    if (filter === 'video') return isVideoAsset(photo.image_url);
    if (filter === 'image') return !isVideoAsset(photo.image_url);
    return true;
  });

  const videoCount = photos.filter((p) => isVideoAsset(p.image_url)).length;
  const imageCount = photos.length - videoCount;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/80"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-library-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl h-[82vh] flex flex-col bg-[#151517] border border-[#27272a] rounded-[8px] overflow-hidden text-[#f1eee9]"
      >
        {/* Header */}
        <header className="px-5 sm:px-6 py-4 border-b border-[#27272a] flex items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <h3
              id="media-library-title"
              className="text-base font-semibold text-[#f1eee9] truncate"
            >
              {title}
            </h3>
            <p className="text-xs text-[#a1a1aa]">
              Select an asset from Supabase Storage or upload a new file.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media library"
            className="flex h-10 w-10 items-center justify-center rounded-[6px] text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1c1c1f] transition-colors cursor-pointer shrink-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 custom-scrollbar">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-mono text-[#a1a1aa] uppercase tracking-wider">
                {filteredPhotos.length} assets in storage
              </p>
              <div className="inline-flex rounded-[6px] border border-[#27272a] bg-[#0e0e0f] p-0.5">
                {(
                  [
                    { key: 'all', label: `All (${photos.length})` },
                    { key: 'image', label: `Images (${imageCount})` },
                    { key: 'video', label: `Videos (${videoCount})` },
                  ] as Array<{ key: MediaFilter; label: string }>
                ).map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`cursor-pointer rounded-[4px] px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider transition-colors ${
                      filter === key
                        ? 'bg-[#27272a] text-[#f1eee9] font-semibold'
                        : 'text-[#a1a1aa] hover:text-[#f1eee9]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="cursor-pointer min-h-[40px] bg-[#ff5a3d] text-[#0e0e0f] px-4 py-2 rounded-[6px] text-xs font-semibold hover:bg-[#ff7056] transition-colors inline-flex items-center gap-2">
              {isUploading ? (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              ) : (
                <Plus size={14} aria-hidden="true" />
              )}
              <span className="tabular-nums">
                {isUploading ? `Uploading ${uploadProgress}%` : 'Upload asset'}
              </span>
              <input
                type="file"
                className="hidden"
                accept="image/*,video/*,application/pdf"
                onChange={handleUpload}
                disabled={isUploading}
              />
            </label>
          </div>

          {/* Grid */}
          {loading && photos.length === 0 ? (
            <div className="h-[40vh] flex items-center justify-center text-[#a1a1aa] text-sm gap-2.5">
              <Loader2 size={18} className="animate-spin text-[#ff5a3d]" aria-hidden="true" />
              <span>Loading storage assets...</span>
            </div>
          ) : filteredPhotos.length === 0 ? (
            <div className="h-[40vh] flex flex-col items-center justify-center border border-dashed border-[#27272a] rounded-[8px] text-[#a1a1aa] gap-2 p-6 text-center">
              <ImageIcon size={28} aria-hidden="true" className="text-[#71717a]" />
              <p className="text-sm font-medium text-[#f1eee9]">
                {filter === 'video' ? 'No videos found' : 'Media library is empty'}
              </p>
              <p className="text-xs text-[#a1a1aa]">
                Upload an image or video using the button above to get started.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {filteredPhotos.map((photo) => {
                const isSelected = selectedUrl === photo.image_url;
                const fileName = photo.image_url.split('/').pop() || 'Asset';
                const isVideo = isVideoAsset(photo.image_url);
                return (
                  <div
                    key={photo.id}
                    className={`group relative aspect-square bg-[#0e0e0f] border rounded-[6px] overflow-hidden transition-colors ${
                      isSelected
                        ? 'border-[#ff5a3d] ring-2 ring-[#ff5a3d]/35'
                        : 'border-[#27272a] hover:border-[#52525b]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedUrl(photo.image_url)}
                      aria-label={`Select ${fileName}`}
                      aria-pressed={isSelected}
                      className="w-full h-full block text-left cursor-pointer"
                    >
                      {photo.image_url.toLowerCase().endsWith('.pdf') ? (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-[#1c1c1f] text-[#f87171] gap-2">
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            aria-hidden="true"
                            className="w-8 h-8"
                          >
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="16" y1="13" x2="8" y2="13" />
                            <line x1="16" y1="17" x2="8" y2="17" />
                            <polyline points="10 9 9 9 8 9" />
                          </svg>
                          <span className="text-[10px] font-mono uppercase tracking-wider">
                            PDF
                          </span>
                        </div>
                      ) : isVideo ? (
                        <div className="relative w-full h-full bg-[#09090b]">
                          <video
                            src={`${photo.image_url}#t=0.1`}
                            muted
                            playsInline
                            loop
                            preload="metadata"
                            onMouseEnter={(e) => {
                              e.currentTarget.play().catch(() => {});
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.pause();
                            }}
                            className="w-full h-full object-cover"
                          />
                          {!isSelected && (
                            <span className="pointer-events-none absolute top-2 right-2 inline-flex items-center gap-1 rounded-[4px] bg-black/75 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#f59e0b]">
                              <Film size={10} aria-hidden="true" />
                              VID
                            </span>
                          )}
                        </div>
                      ) : (
                        <img
                          src={photo.image_url}
                          alt={fileName}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </button>

                    {isSelected && (
                      <div
                        aria-hidden="true"
                        className="absolute top-2 right-2 w-6 h-6 rounded-[4px] bg-[#ff5a3d] text-[#0e0e0f] flex items-center justify-center pointer-events-none"
                      >
                        <Check size={14} strokeWidth={3} />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, photo.image_url)}
                      className="absolute top-2 left-2 flex h-7 w-7 items-center justify-center bg-[#0e0e0f]/85 border border-[#27272a] text-[#fca5a5] rounded-[4px] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#dc2626] hover:text-white hover:border-[#dc2626] transition-all cursor-pointer"
                      aria-label={`Delete ${fileName}`}
                      title="Delete file"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>

                    <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/75 px-2 py-1 text-[10px] font-mono text-[#e4e4e7] truncate">
                      {fileName}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="px-5 sm:px-6 py-4 border-t border-[#27272a] bg-[#0e0e0f] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 rounded-[6px] bg-[#1c1c1f] border border-[#2e2e32] text-xs font-medium text-[#d4d4d8] hover:text-[#f1eee9] hover:bg-[#27272a] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmSelect}
            disabled={!selectedUrl}
            className="min-h-[42px] px-5 py-2 rounded-[6px] bg-[#ff5a3d] text-[#0e0e0f] text-xs font-semibold hover:bg-[#ff7056] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Select asset
          </button>
        </footer>
      </div>
    </div>
  );
}
