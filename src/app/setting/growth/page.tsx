'use client';

import { useState, useEffect } from 'react';
import { supabase, uploadPortfolioAsset } from '@/lib/supabase';
import { purgeSystemCache } from '@/lib/revalidate-content';
import {
  DEFAULT_MEDIA_SHOWCASE,
  DEFAULT_ORG_BRANDING,
  isVideoMediaUrl,
  parseMediaShowcase,
  parseOrgBranding,
  type MediaPlatformKey,
  type MediaShowcaseConfig,
  type OrgBrandingConfig,
  type OrgBrandingKey,
} from '@/lib/mediaShowcase';
import {
  Plus,
  Trash2,
  Save,
  Loader2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import MediaLibraryModal from '@/components/Admin/MediaLibraryModal';
import MediaCropPreview from '@/components/Admin/MediaCropPreview';
import { IdentitasAdminEditor } from '@/components/Admin/IdentitasAdminEditor';
import { PrintAdminEditor } from '@/components/Admin/PrintAdminEditor';

interface SocialGrowthItem {
  id: string;
  account: string;
  handle: string;
  platform: string;
  role: string;
  period: string;
  focus: string;
  highlights: string[];
}

const DEFAULT_SOCIAL_GROWTH: SocialGrowthItem[] = [
  {
    id: 'sg-identitas',
    account: 'PK Identitas Unhas',
    handle: '@identitasunhas',
    platform: 'INSTAGRAM · CAMPUS MEDIA',
    role: 'DATA, EDITORIAL & VISUAL SYSTEMS',
    period: '2025 — NOW',
    focus:
      'Data journalism carousels, editorial infographics (SNBP, Pilrek Unhas), print magazine layout, and automated publishing workflows for Universitas Hasanuddin’s official student press.',
    highlights: [
      'Data-driven infographic series & high-share campus coverage',
      'Consistent editorial visual language across print & social feeds',
      'Structured content pipeline & digital workflow modernization',
    ],
  },
  {
    id: 'sg-sulawesipos',
    account: 'SulawesiPos.com',
    handle: 'Jawa Pos Group Network',
    platform: 'INSTAGRAM · TIKTOK · DIGITAL',
    role: 'MEDIA PRODUCTION & CONTENT',
    period: 'JAN 2026 — NOW',
    focus:
      'Daily digital content production, fast-turnaround news visual packaging, and short-form video editing under PT Tiran Multimedia Nusantara (Jawa Pos Group).',
    highlights: [
      'High-frequency daily visual publishing & breaking-news templates',
      'Short-form vertical reels & documentary storytelling',
      'Cross-platform audience retention & visual consistency',
    ],
  },
  {
    id: 'sg-kedai',
    account: 'Kedai Ayah UQ',
    handle: 'F&B Brand Campaign',
    platform: 'INSTAGRAM · PROMOTIONAL',
    role: 'GRAPHIC DESIGNER & SOCIAL VISUALS',
    period: 'JUN — SEP 2025',
    focus:
      'Campaign direction, promotional social feeds, seasonal menu visuals, and cohesive café marketing collateral tailored for local Makassar audiences.',
    highlights: [
      'End-to-end promotional feed & story visual templates',
      'Product-focused campaign graphics & seasonal promos',
      'Unified brand palette & typography for F&B identity',
    ],
  },
];

export default function AdminSocialGrowthPage() {
  const [items, setItems] = useState<SocialGrowthItem[]>(DEFAULT_SOCIAL_GROWTH);
  const [showcase, setShowcase] = useState<MediaShowcaseConfig>(
    DEFAULT_MEDIA_SHOWCASE
  );
  const [orgBranding, setOrgBranding] = useState<OrgBrandingConfig>(
    DEFAULT_ORG_BRANDING
  );
  const [activeTab, setActiveTab] = useState<MediaPlatformKey>('tiktok');
  const [activeOrgTab, setActiveOrgTab] = useState<OrgBrandingKey>('arjuna');
  const [uploadingShots, setUploadingShots] = useState(false);
  const [uploadingOrgMedia, setUploadingOrgMedia] = useState(false);
  const [uploadingDesignPreviews, setUploadingDesignPreviews] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [libraryTarget, setLibraryTarget] = useState<
    'media-prod' | 'org-branding' | 'org-design-preview'
  >('media-prod');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase
          .from('site_settings')
          .select('key, value')
          .in('key', [
            'social_growth',
            'media_production_showcase',
            'org_branding_showcase',
          ]);

        const growthRow = data?.find((r) => r.key === 'social_growth');
        if (growthRow?.value) {
          const parsed = JSON.parse(growthRow.value);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setItems(parsed);
          }
        }

        const showcaseRow = data?.find(
          (r) => r.key === 'media_production_showcase'
        );
        if (showcaseRow?.value) {
          setShowcase(parseMediaShowcase(showcaseRow.value));
        }

        const orgRow = data?.find((r) => r.key === 'org_branding_showcase');
        if (orgRow?.value) {
          setOrgBranding(parseOrgBranding(orgRow.value));
        }
      } catch {
        // Keep defaults
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const updatePlatform = (
    key: MediaPlatformKey,
    patch: Partial<MediaShowcaseConfig['platforms'][MediaPlatformKey]>
  ) => {
    setShowcase((prev) => ({
      ...prev,
      platforms: {
        ...prev.platforms,
        [key]: {
          ...prev.platforms[key],
          ...patch,
        },
      },
    }));
  };

  const handleUploadPlatformMedia = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingShots(true);
    try {
      // Auto-detect tall scrolling screenshots (height > 2.2x width)
      let isTallScreenshot = false;
      if (file.type.startsWith('image/')) {
        isTallScreenshot = await new Promise<boolean>((resolve) => {
          const objectUrl = URL.createObjectURL(file);
          const img = new window.Image();
          img.onload = () => {
            const tall =
              img.naturalWidth > 0 &&
              img.naturalHeight / img.naturalWidth > 2.2;
            URL.revokeObjectURL(objectUrl);
            resolve(tall);
          };
          img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(false);
          };
          img.src = objectUrl;
        });
      }

      const ext = (file.name.split('.').pop() || 'png').toLowerCase();
      const filePath = `growth/${activeTab}-${Date.now()}.${ext}`;
      const proxyUrl = await uploadPortfolioAsset(filePath, file);
      updatePlatform(activeTab, {
        mediaUrl: proxyUrl,
        ...(isTallScreenshot ? { mediaScrollable: true } : {}),
      });
    } catch (err: any) {
      alert('Gagal upload media: ' + err.message);
    } finally {
      setUploadingShots(false);
      e.target.value = '';
    }
  };

  const updateOrgAccount = (
    key: OrgBrandingKey,
    patch: Partial<OrgBrandingConfig['accounts'][OrgBrandingKey]>
  ) => {
    setOrgBranding((prev) => ({
      ...prev,
      accounts: {
        ...prev.accounts,
        [key]: {
          ...prev.accounts[key],
          ...patch,
        },
      },
    }));
  };

  const handleUploadOrgMedia = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingOrgMedia(true);
    try {
      let isTallScreenshot = false;
      if (file.type.startsWith('image/')) {
        isTallScreenshot = await new Promise<boolean>((resolve) => {
          const objectUrl = URL.createObjectURL(file);
          const img = new window.Image();
          img.onload = () => {
            const tall =
              img.naturalWidth > 0 &&
              img.naturalHeight / img.naturalWidth > 2.2;
            URL.revokeObjectURL(objectUrl);
            resolve(tall);
          };
          img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(false);
          };
          img.src = objectUrl;
        });
      }

      const ext = (file.name.split('.').pop() || 'png').toLowerCase();
      const filePath = `growth/org-${activeOrgTab}-${Date.now()}.${ext}`;
      const proxyUrl = await uploadPortfolioAsset(filePath, file);
      updateOrgAccount(activeOrgTab, {
        mediaUrl: proxyUrl,
        ...(isTallScreenshot ? { mediaScrollable: true } : {}),
      });
    } catch (err: any) {
      alert('Gagal upload media branding: ' + err.message);
    } finally {
      setUploadingOrgMedia(false);
      e.target.value = '';
    }
  };

  const handleUploadOrgDesignPreviews = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingDesignPreviews(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const ext = (file.name.split('.').pop() || 'png').toLowerCase();
        const filePath = `growth/org-design-${activeOrgTab}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 6)}.${ext}`;
        const proxyUrl = await uploadPortfolioAsset(filePath, file);
        uploadedUrls.push(proxyUrl);
      }
      const existing = orgBranding.accounts[activeOrgTab].designPreviews || [];
      updateOrgAccount(activeOrgTab, {
        designPreviews: [...existing, ...uploadedUrls],
      });
    } catch (err: any) {
      alert('Gagal upload preview desain: ' + err.message);
    } finally {
      setUploadingDesignPreviews(false);
      e.target.value = '';
    }
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `sg-${Date.now()}`,
        account: '',
        handle: '',
        platform: 'INSTAGRAM',
        role: 'SOCIAL MEDIA & CREATIVE',
        period: '2026',
        focus: '',
        highlights: [''],
      },
    ]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateField = (
    id: string,
    field: keyof Omit<SocialGrowthItem, 'id' | 'highlights'>,
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const updateHighlights = (id: string, rawText: string) => {
    const lines = rawText.split('\n');
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, highlights: lines } : item
      )
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const cleaned = items
        .filter((it) => it.account.trim() !== '')
        .map((it) => ({
          ...it,
          highlights: it.highlights.map((h) => h.trim()).filter(Boolean),
        }));

      const { error } = await supabase
        .from('site_settings')
        .upsert(
          [
            { key: 'social_growth', value: JSON.stringify(cleaned) },
            {
              key: 'media_production_showcase',
              value: JSON.stringify(showcase),
            },
            {
              key: 'org_branding_showcase',
              value: JSON.stringify(orgBranding),
            },
          ],
          { onConflict: 'key' }
        );

      if (error) throw error;
      await purgeSystemCache(['site_settings']);
      setItems(cleaned);
      setStatusMsg({
        type: 'success',
        text: 'Social Media Growth saved & synced to dri4n.com/art#growth!',
      });
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err?.message || 'Failed to save changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[#737373] font-mono text-xs uppercase tracking-widest">
        <Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading Social Media Growth...
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#262626] pb-4">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#f59e0b]">
            <TrendingUp size={13} />
            <span>Creative Mode · dri4n.com/art#growth</span>
          </div>
          <h1 className="mt-1 text-xl font-semibold text-[#f1eee9]">
            Social Media Growth Manager
          </h1>
          <p className="text-xs text-[#8a8a8a] mt-0.5">
            Kelola daftar akun sosial media &amp; media editorial yang Anda pegang.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[7px] border border-[#2e2e2e] bg-[#1c1c1c] hover:bg-[#252525] text-xs font-medium text-[#ededed] transition-colors"
          >
            <Plus size={14} />
            <span>Add Account</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[7px] bg-[#f59e0b] hover:bg-[#d97706] text-[#121212] text-xs font-semibold transition-colors disabled:opacity-60"
          >
            {saving ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`px-4 py-2.5 rounded-[7px] border text-xs font-mono ${
            statusMsg.type === 'success'
              ? 'bg-[#34d399]/10 border-[#34d399]/30 text-[#34d399]'
              : 'bg-[#ff5a3d]/10 border-[#ff5a3d]/30 text-[#ff5a3d]'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Quick Jump Bar for All /art Creative Rows */}
      <nav
        aria-label="Jump to Creative Mode sections"
        className="flex flex-wrap items-center gap-2 rounded-[8px] border border-[#262626] bg-[#141414] p-2.5 font-mono text-[11px] uppercase tracking-wider"
      >
        <span className="px-2 text-[#737373]">Lompat ke:</span>
        <a
          href="#admin-baris-2"
          className="rounded border border-[#2e2e2e] bg-[#1c1c1c] px-2.5 py-1 text-[#ededed] hover:border-[#f59e0b]"
        >
          Baris 2 · SulawesiPos
        </a>
        <a
          href="#admin-baris-3"
          className="rounded border border-[#2e2e2e] bg-[#1c1c1c] px-2.5 py-1 text-[#ededed] hover:border-[#f59e0b]"
        >
          Baris 3 · Arjuna &amp; KKNT
        </a>
        <a
          href="#admin-baris-4"
          className="rounded border border-[#2e2e2e] bg-[#1c1c1c] px-2.5 py-1 text-[#ededed] hover:border-[#f59e0b]"
        >
          Baris 4 · Identitas Unhas
        </a>
        <a
          href="#admin-baris-5"
          className="rounded border border-[#2e2e2e] bg-[#1c1c1c] px-2.5 py-1 text-[#ededed] hover:border-[#f59e0b]"
        >
          Baris 5 · Print &amp; Objects
        </a>
      </nav>

      {/* Baris 2 Showcase Editor (/art#media-production — YouTube & TikTok) */}
      {(() => {
        const active = showcase.platforms[activeTab];
        return (
          <section
            id="admin-baris-2"
            className="scroll-mt-6 rounded-[10px] border border-[#2a2a2a] bg-[#161616] p-5 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262626] pb-3.5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f59e0b]">
                  Creative Mode · Baris 2 (/art#media-production)
                </p>
                <h2 className="mt-0.5 text-[15px] font-semibold text-[#f1eee9]">
                  Media Production Showcase (SulawesiPos.com)
                </h2>
              </div>

              <div className="inline-flex rounded border border-[#2e2e2e] bg-[#111111] p-0.5">
                {(['tiktok', 'youtube'] as MediaPlatformKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`cursor-pointer rounded px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                      activeTab === key
                        ? 'bg-[#f59e0b] text-[#111111] font-semibold'
                        : 'text-[#8a8a8a] hover:text-[#ededed]'
                    }`}
                  >
                    {showcase.platforms[key].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                  Judul Utama
                </label>
                <input
                  type="text"
                  value={active.title}
                  onChange={(e) =>
                    updatePlatform(activeTab, { title: e.target.value })
                  }
                  className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 text-xs text-[#ededed] focus:border-[#f59e0b] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                  Sub Judul / Peran
                </label>
                <input
                  type="text"
                  value={active.subtitle}
                  onChange={(e) =>
                    updatePlatform(activeTab, { subtitle: e.target.value })
                  }
                  className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 text-xs text-[#ededed] focus:border-[#f59e0b] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                  Handle / Jaringan
                </label>
                <input
                  type="text"
                  value={active.handle}
                  onChange={(e) =>
                    updatePlatform(activeTab, { handle: e.target.value })
                  }
                  className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 text-xs text-[#ededed] focus:border-[#f59e0b] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                Deskripsi ({active.label})
              </label>
              <textarea
                rows={3}
                value={active.description}
                onChange={(e) =>
                  updatePlatform(activeTab, { description: e.target.value })
                }
                className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 text-xs leading-relaxed text-[#ededed] focus:border-[#f59e0b] focus:outline-none"
              />
            </div>

            {/* Engagement Metrics (Flexible count, 3-column grid) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                  Data Metrik ({active.metrics.length} item — {active.label})
                </p>
                <button
                  type="button"
                  onClick={() =>
                    updatePlatform(activeTab, {
                      metrics: [
                        ...active.metrics,
                        { label: 'New Metric', value: '0', note: '' },
                      ],
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#2e2e2e] bg-[#1a1a1a] px-2 py-1 text-[10.5px] text-[#ededed] hover:bg-[#252525]"
                >
                  <Plus size={11} />
                  <span>Tambah Data</span>
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {active.metrics.map((m, idx) => (
                  <div
                    key={idx}
                    className="space-y-1.5 rounded border border-[#262626] bg-[#121212] p-3"
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={m.value}
                        onChange={(e) => {
                          const next = [...active.metrics];
                          next[idx] = { ...next[idx], value: e.target.value };
                          updatePlatform(activeTab, { metrics: next });
                        }}
                        placeholder="134.8M"
                        className="min-w-0 flex-1 rounded border border-[#262626] bg-[#0e0e0e] px-2 py-1 text-sm font-semibold text-[#ededed]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updatePlatform(activeTab, {
                            metrics: active.metrics.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label="Hapus metrik"
                        className="cursor-pointer rounded p-1 text-[#737373] hover:bg-red-500/20 hover:text-red-400"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={m.label}
                      onChange={(e) => {
                        const next = [...active.metrics];
                        next[idx] = { ...next[idx], label: e.target.value };
                        updatePlatform(activeTab, { metrics: next });
                      }}
                      placeholder="Label (e.g. Video Views)"
                      className="w-full rounded border border-[#262626] bg-[#0e0e0e] px-2 py-1 text-[11px] text-[#a3a3a3]"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Single Image or Video + Custom Link Tujuan */}
            <div className="space-y-4 rounded border border-[#262626] bg-[#121212] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#ededed]">
                    Media Channel ({active.label}) — 1 Gambar atau Video + Link
                    Tujuan
                  </p>
                  <p className="text-[11px] text-[#737373]">
                    Upload 1 gambar atau video (.mp4 / .webm / .mov) yang tampil
                    di kotak kanan `/art`, lalu atur link tujuan saat diklik.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#262626] px-3 py-1.5 text-xs font-medium text-[#ededed] hover:bg-[#333333]">
                    {uploadingShots ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Upload size={13} />
                    )}
                    <span>
                      {uploadingShots
                        ? 'Uploading...'
                        : 'Upload Gambar / Video'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      disabled={uploadingShots}
                      onChange={handleUploadPlatformMedia}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setLibraryTarget('media-prod');
                      setIsLibraryOpen(true);
                    }}
                    className="cursor-pointer rounded border border-[#2e2e2e] bg-[#1a1a1a] px-3 py-1.5 text-xs font-medium text-[#ededed] hover:bg-[#252525]"
                  >
                    Pilih dari Library
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-[220px_1fr]">
                {active.mediaScrollable && active.mediaUrl ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#f59e0b]">
                      <span>Preview Scroll HP</span>
                      <span>Scroll ↓</span>
                    </div>
                    <div className="h-[360px] w-[200px] overflow-hidden rounded-[20px] border border-[#2e2e2e] bg-black p-1">
                      <div className="h-full w-full overflow-y-auto overscroll-contain rounded-[15px] bg-black">
                        <img
                          src={active.mediaUrl}
                          alt={`${active.label} long screenshot preview`}
                          className="block h-auto w-full"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <MediaCropPreview
                    mediaUrl={active.mediaUrl}
                    label={active.label}
                    crop={active.mediaCrop}
                    onChange={(nextCrop) =>
                      updatePlatform(activeTab, { mediaCrop: nextCrop })
                    }
                  />
                )}

                <div className="space-y-3">
                  {/* Long Scrolling Screenshot Mode Toggle */}
                  <div className="flex items-center justify-between gap-3 rounded border border-[#262626] bg-[#0e0e0e] px-3 py-2.5">
                    <div>
                      <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#ededed]">
                        Mode Screenshot Panjang (Scrollable)
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#737373]">
                        Aktifkan untuk SS panjang agar pengunjung bisa scroll
                        ke bawah di dalam layar HP. Otomatis aktif saat upload
                        gambar ekstra panjang.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(active.mediaScrollable)}
                      onClick={() =>
                        updatePlatform(activeTab, {
                          mediaScrollable: !active.mediaScrollable,
                        })
                      }
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                        active.mediaScrollable ? 'bg-[#f59e0b]' : 'bg-[#2a2a2a]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          active.mediaScrollable
                            ? 'translate-x-[18px]'
                            : 'translate-x-[3px]'
                        }`}
                      />
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                      Link Tujuan Saat Kotak Diklik ({active.label})
                    </label>
                    <input
                      type="url"
                      value={active.channelUrl || ''}
                      onChange={(e) =>
                        updatePlatform(activeTab, {
                          channelUrl: e.target.value,
                        })
                      }
                      placeholder="https://www.tiktok.com/@sulawesipos.com"
                      className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 text-xs text-[#ededed] focus:border-[#f59e0b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                      URL Media (Gambar / Video)
                    </label>
                    <input
                      type="text"
                      value={active.mediaUrl || ''}
                      onChange={(e) =>
                        updatePlatform(activeTab, {
                          mediaUrl: e.target.value,
                        })
                      }
                      placeholder="/api/assets/growth/... atau https://..."
                      className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 font-mono text-[11px] text-[#a3a3a3] focus:border-[#f59e0b] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Baris 3 Showcase Editor (/art#brand-identity — Instagram Branding Organisasi) */}
      {(() => {
        const activeOrg = orgBranding.accounts[activeOrgTab];
        return (
          <section
            id="admin-baris-3"
            className="scroll-mt-6 rounded-[10px] border border-[#2a2a2a] bg-[#161616] p-5 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262626] pb-3.5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f59e0b]">
                  Creative Mode · Baris 3 (/art#brand-identity)
                </p>
                <h2 className="mt-0.5 text-[15px] font-semibold text-[#f1eee9]">
                  Organization Instagram Branding ({activeOrg.handle})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded border border-[#2e2e2e] bg-[#111111] p-0.5">
                  {(['arjuna', 'kknt'] as OrgBrandingKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveOrgTab(key)}
                      className={`cursor-pointer rounded px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                        activeOrgTab === key
                          ? 'bg-[#f59e0b] text-[#111111] font-semibold'
                          : 'text-[#8a8a8a] hover:text-[#ededed]'
                      }`}
                    >
                      {orgBranding.accounts[key].tabLabel}
                    </button>
                  ))}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#262626] px-3 py-1.5 text-xs font-medium text-[#ededed] hover:bg-[#333333]">
                  {uploadingOrgMedia ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Upload size={13} />
                  )}
                  <span>
                    {uploadingOrgMedia
                      ? 'Uploading...'
                      : 'Upload Gambar / Video'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    disabled={uploadingOrgMedia}
                    onChange={handleUploadOrgMedia}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setLibraryTarget('org-branding');
                    setIsLibraryOpen(true);
                  }}
                  className="cursor-pointer rounded border border-[#2e2e2e] bg-[#1a1a1a] px-3 py-1.5 text-xs font-medium text-[#ededed] hover:bg-[#252525]"
                >
                  Pilih dari Library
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
                  <span>{saving ? 'Menyimpan...' : 'Simpan Baris 3'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-[220px_1fr]">
              {activeOrg.mediaScrollable && activeOrg.mediaUrl ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#f59e0b]">
                    <span>Preview Scroll IG</span>
                    <span>Scroll ↓</span>
                  </div>
                  <div className="h-[360px] w-[200px] overflow-hidden border border-[#2e2e2e] bg-black">
                    <div className="h-full w-full overflow-y-auto overscroll-contain bg-black">
                      <img
                        src={activeOrg.mediaUrl}
                        alt={`${activeOrg.handle} long screenshot preview`}
                        className="block h-auto w-full"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <MediaCropPreview
                  mediaUrl={activeOrg.mediaUrl}
                  label={activeOrg.handle}
                  crop={activeOrg.mediaCrop}
                  onChange={(nextCrop) =>
                    updateOrgAccount(activeOrgTab, { mediaCrop: nextCrop })
                  }
                />
              )}

              <div className="space-y-3">
                {/* Long Scrolling Screenshot Mode Toggle for Arjuna UH / KKNT Assamaturu */}
                <div className="flex items-center justify-between gap-3 rounded border border-[#262626] bg-[#0e0e0e] px-3 py-2.5">
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#ededed]">
                      Mode Screenshot Panjang (Scrollable)
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#737373]">
                      Aktifkan untuk SS panjang IG agar bisa di-scroll di dalam
                      kanvas 3D (dan otomatis buka Instagram di paling bawah).
                      Otomatis aktif saat upload gambar panjang.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(activeOrg.mediaScrollable)}
                    onClick={() =>
                      updateOrgAccount(activeOrgTab, {
                        mediaScrollable: !activeOrg.mediaScrollable,
                      })
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      activeOrg.mediaScrollable
                        ? 'bg-[#f59e0b]'
                        : 'bg-[#2a2a2a]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        activeOrg.mediaScrollable
                          ? 'translate-x-[18px]'
                          : 'translate-x-[3px]'
                      }`}
                    />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                      Nama Tab (Atas Foto)
                    </label>
                    <input
                      type="text"
                      value={activeOrg.tabLabel}
                      onChange={(e) =>
                        updateOrgAccount(activeOrgTab, {
                          tabLabel: e.target.value,
                        })
                      }
                      placeholder="Arjuna UH"
                      className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 text-xs text-[#ededed] focus:border-[#f59e0b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                      Nama / Handle Kiri
                    </label>
                    <input
                      type="text"
                      value={activeOrg.handle}
                      onChange={(e) =>
                        updateOrgAccount(activeOrgTab, {
                          handle: e.target.value,
                        })
                      }
                      placeholder="arjuna.uh"
                      className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 text-xs text-[#ededed] focus:border-[#f59e0b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                      Link Tujuan Saat Foto Diklik
                    </label>
                    <input
                      type="url"
                      value={activeOrg.instagramUrl}
                      onChange={(e) =>
                        updateOrgAccount(activeOrgTab, {
                          instagramUrl: e.target.value,
                        })
                      }
                      placeholder="https://www.instagram.com/arjuna.uh"
                      className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 text-xs text-[#ededed] focus:border-[#f59e0b] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                    URL Foto / Video ({activeOrg.tabLabel})
                  </label>
                  <input
                    type="text"
                    value={activeOrg.mediaUrl || ''}
                    onChange={(e) =>
                      updateOrgAccount(activeOrgTab, {
                        mediaUrl: e.target.value,
                      })
                    }
                    placeholder="/api/assets/growth/... atau https://..."
                    className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 font-mono text-[11px] text-[#a3a3a3] focus:border-[#f59e0b] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                    Deskripsi Kiri Atas ({activeOrg.tabLabel})
                  </label>
                  <textarea
                    rows={3}
                    value={activeOrg.leftDescription}
                    onChange={(e) =>
                      updateOrgAccount(activeOrgTab, {
                        leftDescription: e.target.value,
                      })
                    }
                    className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 text-xs leading-relaxed text-[#ededed] focus:border-[#f59e0b] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                    Deskripsi Kanan Bawah ({activeOrg.tabLabel})
                  </label>
                  <textarea
                    rows={2}
                    value={
                      activeOrg.rightStatement ?? orgBranding.rightStatement
                    }
                    onChange={(e) =>
                      updateOrgAccount(activeOrgTab, {
                        rightStatement: e.target.value,
                      })
                    }
                    className="w-full rounded border border-[#2a2a2a] bg-[#101010] px-3 py-2 text-xs leading-relaxed text-[#ededed] focus:border-[#f59e0b] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Design Previews Looping Marquee Uploader (Min. 8 Gambar) */}
            {(() => {
              const previews = activeOrg.designPreviews || [];
              const hasMin = previews.length >= 8;
              return (
                <div className="space-y-4 rounded-[8px] border border-[#262626] bg-[#121212] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#ededed]">
                          Preview Hasil Desain Loop ({activeOrg.tabLabel})
                        </p>
                        <span
                          className={`rounded-[4px] px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            hasMin
                              ? 'bg-[#0f2419] text-[#86efac] border border-[#14532d]'
                              : 'bg-[#2a1a12] text-[#fdba74] border border-[#7c2d12]'
                          }`}
                        >
                          {previews.length} / 8 minimal
                        </span>
                      </div>
                      <p className="text-[11px] text-[#8a8a8a]">
                        Upload minimal 8 hasil desain (bisa pilih banyak sekaligus). Separuh berjalan loop dari kiri ke tengah, separuh lagi dari kanan ke tengah.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#ff5a3d] px-3 py-1.5 text-xs font-semibold text-[#0e0e0f] hover:bg-[#ff7056] transition-colors">
                        {uploadingDesignPreviews ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Upload size={13} />
                        )}
                        <span>
                          {uploadingDesignPreviews
                            ? 'Uploading...'
                            : 'Upload Desain (Multi)'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={uploadingDesignPreviews}
                          onChange={handleUploadOrgDesignPreviews}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setLibraryTarget('org-design-preview');
                          setIsLibraryOpen(true);
                        }}
                        className="cursor-pointer rounded-[6px] border border-[#2e2e2e] bg-[#1a1a1a] px-3 py-1.5 text-xs font-medium text-[#ededed] hover:bg-[#252525] transition-colors"
                      >
                        Tambah dari Library
                      </button>
                    </div>
                  </div>

                  {previews.length === 0 ? (
                    <div className="rounded-[6px] border border-dashed border-[#2e2e32] bg-[#0e0e0f] py-8 px-4 text-center">
                      <p className="text-xs font-medium text-[#d4d4d8]">
                        Belum ada preview desain untuk {activeOrg.tabLabel}
                      </p>
                      <p className="mt-1 text-[11px] text-[#8a8a8a]">
                        Upload minimal 8 gambar agar strip marquee kiri dan kanan berjalan penuh secara loop.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5">
                      {previews.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="group relative aspect-[4/5] overflow-hidden rounded-[4px] border border-[#27272a] bg-[#0e0e0f]"
                        >
                          <img
                            src={url}
                            alt={`Desain ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <span className="pointer-events-none absolute left-1 top-1 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[9px] text-[#e4e4e7]">
                            #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateOrgAccount(activeOrgTab, {
                                designPreviews: previews.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            aria-label={`Hapus desain ${idx + 1}`}
                            className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded bg-black/80 text-[#fca5a5] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#dc2626] hover:text-white transition-all cursor-pointer"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </section>
        );
      })()}

      {/* Baris 4 Showcase Editor (/art#identitas-unhas — Videos / Design 4:5 / Documenter) */}
      <div id="admin-baris-4" className="scroll-mt-6">
        <IdentitasAdminEditor />
      </div>

      {/* Baris 5 Showcase Editor (/art#print-works — Magazine / Infographic / Product) */}
      <div id="admin-baris-5" className="scroll-mt-6">
        <PrintAdminEditor />
      </div>

      <div className="space-y-4">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="rounded-[10px] border border-[#262626] bg-[#171717] p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#242424] pb-3">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#f59e0b]">
                Account #{String(idx + 1).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="inline-flex items-center gap-1 text-xs text-[#8a8a8a] hover:text-[#ff5a3d] transition-colors"
              >
                <Trash2 size={13} />
                <span>Remove</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#737373] mb-1">
                  Account / Brand Name
                </label>
                <input
                  type="text"
                  value={item.account}
                  onChange={(e) => updateField(item.id, 'account', e.target.value)}
                  placeholder="PK Identitas Unhas"
                  className="w-full rounded-[6px] border border-[#2a2a2a] bg-[#121212] px-3 py-2 text-xs text-white focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#737373] mb-1">
                  Handle / Network
                </label>
                <input
                  type="text"
                  value={item.handle}
                  onChange={(e) => updateField(item.id, 'handle', e.target.value)}
                  placeholder="@identitasunhas"
                  className="w-full rounded-[6px] border border-[#2a2a2a] bg-[#121212] px-3 py-2 text-xs text-white focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#737373] mb-1">
                  Period
                </label>
                <input
                  type="text"
                  value={item.period}
                  onChange={(e) => updateField(item.id, 'period', e.target.value)}
                  placeholder="2025 — NOW"
                  className="w-full rounded-[6px] border border-[#2a2a2a] bg-[#121212] px-3 py-2 text-xs text-white focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#737373] mb-1">
                  Platform(s)
                </label>
                <input
                  type="text"
                  value={item.platform}
                  onChange={(e) => updateField(item.id, 'platform', e.target.value)}
                  placeholder="INSTAGRAM · TIKTOK"
                  className="w-full rounded-[6px] border border-[#2a2a2a] bg-[#121212] px-3 py-2 text-xs text-white focus:border-[#f59e0b] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#737373] mb-1">
                  Role / Scope
                </label>
                <input
                  type="text"
                  value={item.role}
                  onChange={(e) => updateField(item.id, 'role', e.target.value)}
                  placeholder="DATA, EDITORIAL & VISUAL SYSTEMS"
                  className="w-full rounded-[6px] border border-[#2a2a2a] bg-[#121212] px-3 py-2 text-xs text-white focus:border-[#f59e0b] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#737373] mb-1">
                Focus &amp; Strategy Description
              </label>
              <textarea
                rows={2}
                value={item.focus}
                onChange={(e) => updateField(item.id, 'focus', e.target.value)}
                placeholder="Describe content strategy, reach, and growth workflow..."
                className="w-full rounded-[6px] border border-[#2a2a2a] bg-[#121212] px-3 py-2 text-xs text-white focus:border-[#f59e0b] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#737373] mb-1">
                Key Impact / Growth Highlights (1 point per line)
              </label>
              <textarea
                rows={3}
                value={item.highlights.join('\n')}
                onChange={(e) => updateHighlights(item.id, e.target.value)}
                placeholder="Data-driven infographic series&#10;Consistent visual language"
                className="w-full rounded-[6px] border border-[#2a2a2a] bg-[#121212] px-3 py-2 text-xs text-white font-mono focus:border-[#f59e0b] focus:outline-none"
              />
            </div>
          </div>
        ))}
      </div>

      <MediaLibraryModal
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        onSelect={(url) => {
          if (libraryTarget === 'org-branding') {
            updateOrgAccount(activeOrgTab, { mediaUrl: url });
          } else if (libraryTarget === 'org-design-preview') {
            const existing =
              orgBranding.accounts[activeOrgTab].designPreviews || [];
            updateOrgAccount(activeOrgTab, {
              designPreviews: [...existing, url],
            });
          } else {
            updatePlatform(activeTab, { mediaUrl: url });
          }
          setIsLibraryOpen(false);
        }}
        title={
          libraryTarget === 'org-branding'
            ? `Pilih Media untuk ${orgBranding.accounts[activeOrgTab].handle}`
            : libraryTarget === 'org-design-preview'
            ? `Tambah Preview Desain untuk ${orgBranding.accounts[activeOrgTab].tabLabel}`
            : `Pilih Media untuk ${showcase.platforms[activeTab].label}`
        }
      />
    </div>
  );
}
