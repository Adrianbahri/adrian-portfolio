'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, X } from 'lucide-react';
import { navigateWithCirclePortal } from '@/lib/portalTransition';
import { supabase } from '@/lib/supabase';

export interface CreativeArticleDetail {
  id: string;
  slug: string;
  title: string;
  description?: string;
  content: string;
  coverImage?: string;
  role: 'written' | 'edited';
  date: string;
}

export default function ArtWritingReader({
  initialArticle,
  slug,
}: {
  initialArticle: CreativeArticleDetail | null;
  slug: string;
}) {
  const router = useRouter();
  const theme = 'dark' as const;
  const [article, setArticle] = useState<CreativeArticleDetail | null>(
    initialArticle
  );
  const [loading, setLoading] = useState(!initialArticle);

  useEffect(() => {
    if (initialArticle) {
      setArticle(initialArticle);
      setLoading(false);
      return;
    }

    let mounted = true;
    const decodedSlug = decodeURIComponent(slug || '').trim();

    (async () => {
      try {
        let rows: any[] | null = null;
        const { data: exactData } = await supabase
          .from('articles')
          .select('*')
          .eq('slug', decodedSlug);
        if (exactData && exactData.length > 0) {
          rows = exactData;
        } else {
          const { data: allData } = await supabase
            .from('articles')
            .select('*')
            .order('created_at', { ascending: false });
          rows = allData;
        }

        const match = (rows || []).find(
          (r: any) =>
            String(r.slug || '').trim() === decodedSlug ||
            String(r.id || '').trim() === decodedSlug
        );

        if (mounted && match) {
          const tagsText = Array.isArray(match.tags)
            ? match.tags.join(' ')
            : String(match.tags || '');
          const roleHaystack =
            `${match.category || ''} ${tagsText} ${match.author || ''}`.toLowerCase();
          const isEdited =
            roleHaystack.includes('edited') ||
            roleHaystack.includes('editor') ||
            roleHaystack.includes('sunting');

          setArticle({
            id: String(match.id),
            slug: String(match.slug || match.id),
            title: String(match.title || 'Untitled'),
            description: match.description
              ? String(match.description)
              : undefined,
            content: String(match.content || match.description || ''),
            coverImage: String(
              match.img || match.cover_image || match.image_url || ''
            ).trim(),
            role: isEdited ? 'edited' : 'written',
            date: match.date
              ? String(match.date)
              : match.created_at
              ? new Date(match.created_at).toLocaleDateString('en-US', {
                  month: 'long',
                  year: 'numeric',
                })
              : 'November, 2026',
          });
        }
      } catch (err) {
        console.error('Client article load error:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [initialArticle, slug]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        router.push('/rightbrain#writing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [router]);

  const isDark = true;
  const palette = isDark
    ? {
        bg: '#0B0B0B',
        surface: '#141414',
        border: '#272727',
        ink: '#F2EFE9',
        inkSoft: '#C6C2B9',
        inkMuted: '#8F8B83',
        accent: '#EA6A12',
      }
    : {
        bg: '#F2EFE9',
        surface: '#E6E2D9',
        border: '#D0CBBF',
        ink: '#141413',
        inkSoft: '#35332F',
        inkMuted: '#5A564E',
        accent: '#D95B08',
      };

  const isHtmlContent = /<\/?[a-z][\s\S]*>/i.test(article?.content || '');
  const plainParagraphs = !isHtmlContent
    ? (article?.content || article?.description || '')
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  return (
    <div
      data-dev-theme={theme}
      className="art-swiss-scope min-h-screen w-full overflow-x-clip transition-colors duration-300 selection:bg-[#EA6A12] selection:text-[#0B0B0B]"
      style={{
        backgroundColor: palette.bg,
        color: palette.ink,
      }}
    >
      {/* Ultra-Thin Swiss Midpoint Utility Bar (28px, WRITING active) */}
      <header
        className="fixed inset-x-0 top-0 z-50 w-full"
        style={{ backgroundColor: palette.bg }}
      >
        <div className="grid h-[28px] w-full grid-cols-2 items-center px-2.5 sm:px-3 font-sans text-[11px] font-medium uppercase tracking-[-0.2px] text-[#FFFFFF]">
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
                className="text-[#FFFFFF] hover:underline hover:underline-offset-[2px]"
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
                className="text-[#FFFFFF] underline underline-offset-[2px]"
              >
                WRITING
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Floating Top-Right 30x30px Square Close Button -> Back to /art#writing */}
      <Link
        href="/rightbrain#writing"
        aria-label="Close article and return to writing list"
        className="fixed right-2.5 top-[38px] z-40 flex h-[30px] w-[30px] items-center justify-center rounded-none transition-opacity hover:opacity-80"
        style={{
          backgroundColor: palette.surface,
          border: `1px solid ${palette.border}`,
          color: palette.inkMuted,
        }}
      >
        <X size={14} aria-hidden="true" />
      </Link>

      {/* 2-Column Swiss Journal Reader (Left: Square Cover + Right-Aligned Title | Right: Clean Prose) */}
      <main
        id="main-content"
        className="w-full px-5 pb-28 pt-24 sm:px-8 sm:pt-32 lg:px-10"
      >
        {loading ? (
          <div className="grid w-full grid-cols-1 gap-10 md:grid-cols-2 md:gap-0 animate-pulse">
            <div className="flex flex-col md:items-end md:pr-[84px] lg:pr-[111px]">
              <div className="mb-6 aspect-[3/4] w-full max-w-[300px] bg-white/10" />
              <div className="h-4 w-48 bg-white/10" />
            </div>
            <div className="max-w-[500px] space-y-4">
              <div className="h-4 w-full bg-white/10" />
              <div className="h-4 w-5/6 bg-white/10" />
              <div className="h-4 w-full bg-white/5" />
              <div className="h-4 w-4/5 bg-white/5" />
            </div>
          </div>
        ) : !article ? (
          <div className="mx-auto max-w-[540px] py-16 space-y-4">
            <p
              className="font-mono text-[11px] uppercase tracking-[0.12em]"
              style={{ color: palette.inkMuted }}
            >
              404 / ARTICLE NOT FOUND
            </p>
            <h1
              className="font-sans text-[24px] font-normal tracking-[-0.02em]"
              style={{ color: palette.ink }}
            >
              Tulisan tidak ditemukan.
            </h1>
            <Link
              href="/rightbrain#writing"
              className="inline-block font-sans text-[12px] uppercase tracking-[0.08em] underline underline-offset-[4px]"
              style={{ color: palette.accent }}
            >
              ← Kembali ke Writing Archive
            </Link>
          </div>
        ) : (
        <div className="grid w-full grid-cols-1 gap-10 md:grid-cols-2 md:gap-0">
          {/* Left Sticky Column: Square Sharp Cover Above Uppercase Right-Aligned Title */}
          <aside className="flex flex-col md:sticky md:top-[112px] md:self-start md:items-end md:pr-[84px] md:text-right lg:pr-[111px]">
            {article.coverImage && (
              <div
                className="mb-6 aspect-[3/4] w-full max-w-[300px] overflow-hidden rounded-none"
                style={{ backgroundColor: palette.surface }}
              >
                <img
                  src={article.coverImage}
                  alt={article.title}
                  className="block h-full w-full object-cover"
                />
              </div>
            )}

            <h1
              className="max-w-[300px] font-sans text-[14px] font-normal uppercase leading-[1.45] tracking-[-0.01em]"
              style={{ color: palette.ink }}
            >
              {article.title}
            </h1>

            <p
              className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.06em]"
              style={{ color: palette.inkMuted }}
            >
              {article.role === 'edited' ? 'EDITED BY ADRIAN' : 'BY ADRIAN'} ·{' '}
              {article.date}
            </p>
          </aside>

          {/* Right Column: Clean Swiss Editorial Reading Column */}
          <article
            className="max-w-[500px] font-sans text-[14px] leading-[1.68] tracking-[-0.01em]"
            style={{ color: palette.inkSoft }}
          >
            {isHtmlContent ? (
              <div
                className="space-y-5 [&_a]:underline [&_a]:underline-offset-2 [&_blockquote]:border-l [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:pt-3 [&_h2]:text-[15px] [&_h2]:font-medium [&_h2]:uppercase [&_h3]:pt-2 [&_h3]:text-[14px] [&_h3]:font-medium [&_img]:my-6 [&_img]:w-full [&_img]:rounded-none [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-5 [&_ul]:list-disc [&_ul]:pl-5"
                dangerouslySetInnerHTML={{ __html: article.content }}
              />
            ) : (
              <div className="space-y-5">
                {plainParagraphs.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            )}
          </article>
        </div>
        )}
      </main>
    </div>
  );
}
