'use client';

import { useState, useEffect } from 'react';
import { supabase, uploadPortfolioAsset } from '@/lib/supabase';
import { purgeSystemCache } from '@/lib/revalidate-content';
import {
  DEFAULT_PRINT_SHOWCASE,
  PRINT_CATEGORY_LABELS,
  parsePrintShowcase,
  type PrintShowcaseConfig,
  type PrintWorkCategory,
  type PrintWorkItem,
} from '@/lib/printShowcase';
import {
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import MediaLibraryModal from '@/components/Admin/MediaLibraryModal';

type PrintLibraryTarget =
  | { kind: 'cover'; idx: number }
  | { kind: 'spread'; idx: number }
  | { kind: 'pdf'; idx: number }
  | null;

export function PrintAdminEditor() {
  const [config, setConfig] = useState<PrintShowcaseConfig>(
    DEFAULT_PRINT_SHOWCASE
  );
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [libraryTarget, setLibraryTarget] = useState<PrintLibraryTarget>(null);
  const [previewItem, setPreviewItem] = useState<PrintWorkItem | null>(null);
  const [previewSlideIdx, setPreviewSlideIdx] = useState<number>(0);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase
          .from('site_settings')
          .select('value')
          .eq('key', 'print_works_showcase')
          .maybeSingle();
        if (data?.value) {
          setConfig(parsePrintShowcase(data.value));
        }
      } catch {
        // Keep defaults
      }
    })();
  }, []);

  const uploadFile = async (
    file: File,
    prefix: string,
    onProgress?: (percent: number) => void
  ): Promise<string> => {
    const ext = (file.name.split('.').pop() || 'png').toLowerCase();
    const filePath = `growth/${prefix}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}.${ext}`;
    return uploadPortfolioAsset(filePath, file, onProgress);
  };

  const handleLibrarySelect = (url: string) => {
    if (!libraryTarget) return;
    setConfig((prev) => {
      const next = [...prev.items];
      const current = next[libraryTarget.idx];
      if (!current) return prev;
      if (libraryTarget.kind === 'cover') {
        next[libraryTarget.idx] = { ...current, image: url };
      } else if (libraryTarget.kind === 'spread') {
        next[libraryTarget.idx] = {
          ...current,
          extraImages: [...(current.extraImages || []), url],
        };
      } else if (libraryTarget.kind === 'pdf') {
        next[libraryTarget.idx] = { ...current, pdfUrl: url };
      }
      return { ...prev, items: next };
    });
    setLibraryTarget(null);
  };

  const openPreview = (item: PrintWorkItem, slideIdx = 0) => {
    setPreviewSlideIdx(slideIdx);
    setPreviewItem(item);
  };

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const { error } = await supabase.from('site_settings').upsert(
        [{ key: 'print_works_showcase', value: JSON.stringify(config) }],
        { onConflict: 'key' }
      );
      if (error) throw error;
      await purgeSystemCache(['site_settings']);
      setNotice('Print & Objects (Baris 5) berhasil disimpan ke /art!');
    } catch (err: any) {
      alert('Gagal menyimpan: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const previewSlides = previewItem
    ? [previewItem.image, ...(previewItem.extraImages || [])].filter(Boolean)
    : [];

  return (
    <section className="rounded-[10px] border border-[#2a2a2a] bg-[#161616] p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262626] pb-3.5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f59e0b]">
            Creative Mode · Baris 5 (/art#print-works)
          </p>
          <h2 className="mt-0.5 text-[15px] font-semibold text-[#f1eee9]">
            Print &amp; Objects (Magazine · Infographic · Product Design)
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setConfig((prev) => ({
                ...prev,
                items: [
                  ...prev.items,
                  {
                    id: `print-${Date.now()}`,
                    title: 'Karya Cetak Baru',
                    category: 'magazine',
                    spec: 'A4 · PRINT',
                    year: '2026',
                    narrative: '',
                    image: '',
                    extraImages: [],
                  },
                ],
              }))
            }
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#2e2e2e] bg-[#1a1a1a] px-3 py-1.5 text-xs text-[#ededed] hover:bg-[#252525]"
          >
            <Plus size={12} />
            <span>Tambah Karya Cetak</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#f59e0b] px-3.5 py-1.5 text-xs font-semibold text-[#111111] hover:bg-[#fbbf24] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Save size={13} />
            )}
            <span>{saving ? 'Menyimpan...' : 'Simpan Baris 5'}</span>
          </button>
        </div>
      </div>

      {notice && (
        <p className="rounded border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 font-mono text-xs text-emerald-300">
          {notice}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {config.items.map((item, idx) => {
          const isUploadingThisCard =
            uploadingKey === item.id ||
            uploadingKey === `${item.id}-pdf` ||
            uploadingKey === `${item.id}-extra`;
          return (
          <div
            key={item.id}
            className="flex flex-col gap-3 rounded border border-[#262626] bg-[#121212] p-3.5"
          >
            <div className="flex gap-3">
              {/* Sampul (Cover) Preview + Upload + Library */}
              <div className="flex w-[108px] shrink-0 flex-col gap-1.5">
                <span className="font-mono text-[9.5px] uppercase tracking-wider text-[#8a8a8a]">
                  Sampul
                </span>
                <button
                  type="button"
                  onClick={() => openPreview(item, 0)}
                  title="Klik untuk preview sampul & detail"
                  className="group relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded border border-[#262626] bg-[#0e0e0e]"
                >
                  {item.image ? (
                    <>
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[#f1eee9] opacity-0 transition-opacity group-hover:opacity-100">
                        <Eye size={14} />
                      </span>
                    </>
                  ) : (
                    <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-[9.5px] text-[#52525b]">
                      <ImageIcon size={16} />
                      <span>Belum ada</span>
                    </span>
                  )}
                </button>
                <label className="inline-flex cursor-pointer items-center justify-center gap-1 rounded bg-[#262626] py-1 text-[10.5px] text-[#ededed] hover:bg-[#333]">
                  {uploadingKey === item.id ? (
                    <Loader2 size={11} className="animate-spin text-[#f59e0b]" />
                  ) : (
                    <Upload size={11} />
                  )}
                  <span className="tabular-nums">
                    {uploadingKey === item.id ? `${uploadProgress}%` : 'Sampul'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingKey === item.id}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingKey(item.id);
                      setUploadProgress(0);
                      try {
                        const url = await uploadFile(file, 'print-cover', (pct) =>
                          setUploadProgress(pct)
                        );
                        const next = [...config.items];
                        next[idx] = { ...next[idx], image: url };
                        setConfig((prev) => ({ ...prev, items: next }));
                      } catch (err: any) {
                        alert('Upload gagal: ' + err.message);
                      } finally {
                        setUploadingKey(null);
                        setUploadProgress(0);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setLibraryTarget({ kind: 'cover', idx })}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 rounded border border-[#f59e0b]/40 bg-[#f59e0b]/10 py-1 text-[10.5px] text-[#fbbf24] hover:bg-[#f59e0b]/20"
                >
                  <ImageIcon size={10} />
                  <span>Library</span>
                </button>
              </div>

              {/* Metadata Fields */}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => {
                      const next = [...config.items];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setConfig((prev) => ({ ...prev, items: next }));
                    }}
                    placeholder="Judul karya cetak..."
                    className="min-w-0 flex-1 rounded border border-[#262626] bg-[#0e0e0e] px-2 py-1 text-xs text-[#ededed]"
                  />
                  <button
                    type="button"
                    onClick={() => openPreview(item, 0)}
                    aria-label="Preview karya cetak"
                    title="Preview Sampul, Spread & PDF"
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#2e2e2e] bg-[#1a1a1a] px-2 py-1 text-[10.5px] text-[#d4d4d8] hover:border-[#f59e0b]/50 hover:text-[#fbbf24]"
                  >
                    <Eye size={11} />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        items: prev.items.filter((_, i) => i !== idx),
                      }))
                    }
                    aria-label="Hapus karya cetak"
                    className="cursor-pointer rounded p-1 text-red-400 hover:bg-red-500/20"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <select
                    value={item.category}
                    onChange={(e) => {
                      const next = [...config.items];
                      next[idx] = {
                        ...next[idx],
                        category: e.target.value as PrintWorkCategory,
                      };
                      setConfig((prev) => ({ ...prev, items: next }));
                    }}
                    className="rounded border border-[#262626] bg-[#0e0e0e] px-2 py-1 text-[11px] text-[#ededed]"
                  >
                    {(['magazine', 'infographic', 'product'] as const).map(
                      (cat) => (
                        <option key={cat} value={cat}>
                          {PRINT_CATEGORY_LABELS[cat]}
                        </option>
                      )
                    )}
                  </select>
                  <input
                    type="text"
                    value={item.spec}
                    onChange={(e) => {
                      const next = [...config.items];
                      next[idx] = { ...next[idx], spec: e.target.value };
                      setConfig((prev) => ({ ...prev, items: next }));
                    }}
                    placeholder="A4 · 48 PP"
                    className="rounded border border-[#262626] bg-[#0e0e0e] px-2 py-1 font-mono text-[10.5px] uppercase text-[#a3a3a3]"
                  />
                  <input
                    type="text"
                    value={item.year}
                    onChange={(e) => {
                      const next = [...config.items];
                      next[idx] = { ...next[idx], year: e.target.value };
                      setConfig((prev) => ({ ...prev, items: next }));
                    }}
                    placeholder="2026"
                    className="rounded border border-[#262626] bg-[#0e0e0e] px-2 py-1 font-mono text-[10.5px] text-[#a3a3a3]"
                  />
                </div>

                <textarea
                  rows={2}
                  value={item.narrative}
                  onChange={(e) => {
                    const next = [...config.items];
                    next[idx] = { ...next[idx], narrative: e.target.value };
                    setConfig((prev) => ({ ...prev, items: next }));
                  }}
                  placeholder="Narasi / cerita di balik karya cetak..."
                  className="w-full rounded border border-[#262626] bg-[#0e0e0e] px-2 py-1 text-[11px] text-[#c0c0c0]"
                />

                {/* Optional Magazine PDF URL + Upload + Library */}
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={item.pdfUrl || ''}
                    onChange={(e) => {
                      const next = [...config.items];
                      next[idx] = { ...next[idx], pdfUrl: e.target.value };
                      setConfig((prev) => ({ ...prev, items: next }));
                    }}
                    placeholder="PDF URL (opsional, untuk buka di PDF Reader)..."
                    className="min-w-0 flex-1 rounded border border-[#262626] bg-[#0e0e0e] px-2 py-1 font-mono text-[10.5px] text-[#a3a3a3]"
                  />
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded bg-[#262626] px-2 py-1 text-[10.5px] text-[#ededed] hover:bg-[#333]">
                    {uploadingKey === `${item.id}-pdf` ? (
                      <Loader2 size={10} className="animate-spin text-[#f59e0b]" />
                    ) : (
                      <Upload size={10} />
                    )}
                    <span className="tabular-nums">
                      {uploadingKey === `${item.id}-pdf` ? `${uploadProgress}%` : 'PDF'}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      disabled={uploadingKey === `${item.id}-pdf`}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingKey(`${item.id}-pdf`);
                        setUploadProgress(0);
                        try {
                          const url = await uploadFile(file, 'print-pdf', (pct) =>
                            setUploadProgress(pct)
                          );
                          const next = [...config.items];
                          next[idx] = { ...next[idx], pdfUrl: url };
                          setConfig((prev) => ({ ...prev, items: next }));
                        } catch (err: any) {
                          alert('Upload PDF gagal: ' + err.message);
                        } finally {
                          setUploadingKey(null);
                          setUploadProgress(0);
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setLibraryTarget({ kind: 'pdf', idx })}
                    title="Pilih PDF dari Media Library"
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-2 py-1 text-[10.5px] text-[#fbbf24] hover:bg-[#f59e0b]/20"
                  >
                    <FileText size={10} />
                  </button>
                </div>

                {/* Multi-Spread Upload */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-mono text-[10px] uppercase text-[#737373]">
                      {1 + (item.extraImages?.length || 0)} Gambar Detail
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setLibraryTarget({ kind: 'spread', idx })}
                        className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-2 py-0.5 text-[10.5px] text-[#fbbf24] hover:bg-[#f59e0b]/20"
                      >
                        <ImageIcon size={10} />
                        <span>Library</span>
                      </button>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#262626] px-2 py-0.5 text-[10.5px] text-[#ededed] hover:bg-[#333]">
                        {uploadingKey === `${item.id}-extra` ? (
                          <Loader2 size={10} className="animate-spin text-[#f59e0b]" />
                        ) : (
                          <Plus size={10} />
                        )}
                        <span className="tabular-nums">
                          {uploadingKey === `${item.id}-extra`
                            ? `${uploadProgress}%`
                            : 'Upload Spread'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          disabled={uploadingKey === `${item.id}-extra`}
                          onChange={async (e) => {
                            const files = e.target.files;
                            if (!files || files.length === 0) return;
                            setUploadingKey(`${item.id}-extra`);
                            setUploadProgress(0);
                            try {
                              const fileList = Array.from(files);
                              const urls: string[] = [];
                              for (let i = 0; i < fileList.length; i++) {
                                const url = await uploadFile(
                                  fileList[i],
                                  'print-spread',
                                  (pct) => {
                                    const overall = Math.round(
                                      ((i + pct / 100) / fileList.length) * 100
                                    );
                                    setUploadProgress(overall);
                                  }
                                );
                                urls.push(url);
                              }
                              const next = [...config.items];
                              next[idx] = {
                                ...next[idx],
                                extraImages: [
                                  ...(next[idx].extraImages || []),
                                  ...urls,
                                ],
                              };
                              setConfig((prev) => ({ ...prev, items: next }));
                            } catch (err: any) {
                              alert('Upload spread gagal: ' + err.message);
                            } finally {
                              setUploadingKey(null);
                              setUploadProgress(0);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {item.extraImages && item.extraImages.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.extraImages.map((sUrl, sIdx) => (
                        <div
                          key={`${sUrl}-${sIdx}`}
                          className="group relative h-11 w-14 overflow-hidden rounded border border-[#262626] bg-[#0e0e0e]"
                        >
                          <button
                            type="button"
                            onClick={() => openPreview(item, sIdx + 1)}
                            className="h-full w-full cursor-pointer"
                            title={`Preview Spread ${sIdx + 2}`}
                          >
                            <img
                              src={sUrl}
                              alt={`Spread ${sIdx + 2}`}
                              className="h-full w-full object-cover"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...config.items];
                              next[idx] = {
                                ...next[idx],
                                extraImages: (next[idx].extraImages || []).filter(
                                  (_, i) => i !== sIdx
                                ),
                              };
                              setConfig((prev) => ({ ...prev, items: next }));
                            }}
                            aria-label="Hapus spread"
                            className="absolute right-0.5 top-0.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded bg-black/80 text-red-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-600 hover:text-white"
                          >
                            <Trash2 size={9} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {isUploadingThisCard && (
              <div className="flex items-center gap-2.5 pt-0.5">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#262626]">
                  <div
                    className="h-full rounded-full bg-[#f59e0b] transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <span className="font-mono text-[10.5px] tabular-nums text-[#fbbf24]">
                  Uploading {uploadProgress}%
                </span>
              </div>
            )}
          </div>
          );
        })}
      </div>

      {/* Live Preview Modal (Sampul, Spread Gallery, & PDF) */}
      {previewItem && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 sm:p-6"
          onClick={() => setPreviewItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-[10px] border border-[#2a2a2a] bg-[#141416] text-[#f1eee9]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#262626] px-5 py-3.5">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#f59e0b]">
                  {PRINT_CATEGORY_LABELS[previewItem.category]} · {previewItem.spec} · {previewItem.year}
                </p>
                <h3 className="truncate text-sm font-semibold text-[#f1eee9]">
                  {previewItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Tutup preview"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded text-[#a1a1aa] hover:bg-[#222] hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* Main Sampul / Spread Preview */}
              <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded border border-[#262626] bg-[#0b0b0c]">
                {previewSlides[previewSlideIdx] ? (
                  <img
                    src={previewSlides[previewSlideIdx]}
                    alt={previewItem.title}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <p className="text-xs text-[#71717a]">Belum ada sampul / gambar</p>
                )}
                {previewSlides.length > 0 && (
                  <span className="absolute left-2.5 top-2.5 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#fbbf24]">
                    {previewSlideIdx === 0
                      ? 'Sampul'
                      : `Spread ${previewSlideIdx + 1}`}{' '}
                    ({previewSlideIdx + 1}/{previewSlides.length})
                  </span>
                )}
              </div>

              {/* Thumbnail Strip (Sampul + Spreads) */}
              {previewSlides.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {previewSlides.map((url, sIdx) => (
                    <button
                      key={`${url}-${sIdx}`}
                      type="button"
                      onClick={() => setPreviewSlideIdx(sIdx)}
                      className={`relative h-14 w-20 cursor-pointer overflow-hidden rounded border transition-colors ${
                        previewSlideIdx === sIdx
                          ? 'border-[#f59e0b] ring-2 ring-[#f59e0b]/40'
                          : 'border-[#262626] opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={url}
                        alt={sIdx === 0 ? 'Sampul' : `Spread ${sIdx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-center font-mono text-[8.5px] uppercase text-[#e4e4e7]">
                        {sIdx === 0 ? 'Sampul' : `#${sIdx + 1}`}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {previewItem.narrative && (
                <p className="whitespace-pre-line text-xs leading-relaxed text-[#a1a1aa]">
                  {previewItem.narrative}
                </p>
              )}

              {previewItem.pdfUrl && (
                <div className="flex items-center justify-between gap-3 rounded border border-[#262626] bg-[#0e0e10] px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2 text-xs text-[#e4e4e7]">
                    <FileText size={14} className="shrink-0 text-[#f59e0b]" />
                    <span className="truncate font-mono text-[11px] text-[#a1a1aa]">
                      {previewItem.pdfUrl}
                    </span>
                  </div>
                  <a
                    href={previewItem.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded bg-[#f59e0b] px-3 py-1 text-[11px] font-semibold text-[#111] hover:bg-[#fbbf24]"
                  >
                    Buka PDF ↗
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <MediaLibraryModal
        isOpen={libraryTarget !== null}
        onClose={() => setLibraryTarget(null)}
        onSelect={handleLibrarySelect}
        defaultFilter="image"
        title={
          libraryTarget?.kind === 'cover'
            ? 'Pilih Sampul dari Media Library'
            : libraryTarget?.kind === 'pdf'
            ? 'Pilih PDF dari Media Library'
            : 'Tambah Spread dari Media Library'
        }
      />
    </section>
  );
}
