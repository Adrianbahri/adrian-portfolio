'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  FolderKanban,
  ScrollText,
  Briefcase,
  RefreshCw,
  LogOut,
  Globe,
  User,
  Users,
  Image as ImageIcon,
  Inbox,
  Trophy,
  Palette,
  BookOpen,
  TrendingUp,
  Code2,
  Menu,
  X,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';

type AdminMode = 'dev' | 'creative';

interface AdminNavLink {
  name: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean }>;
  exact?: boolean;
  matchPath?: string;
}

const CREATIVE_ROUTES = [
  '/setting/designs',
  '/setting/magazines',
  '/setting/videos',
  '/setting/gallery',
  '/setting/growth',
  '/setting/creative',
];

function isCreativePath(pathname: string) {
  return CREATIVE_ROUTES.some((p) => pathname.startsWith(p));
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="dark h-screen bg-[#0e0e0f] flex items-center justify-center font-mono text-xs uppercase tracking-widest text-[#a1a1aa]">
          Loading Dri4n Studio...
        </div>
      }
    >
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}

function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [mode, setMode] = useState<AdminMode>(() =>
    isCreativePath(pathname) ? 'creative' : 'dev'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const inferred: AdminMode = isCreativePath(pathname) ? 'creative' : 'dev';
    setMode(inferred);
    try {
      localStorage.setItem('dri4n-admin-mode', inferred);
    } catch {
      // ignore storage errors
    }
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        mobileMenuTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    requestAnimationFrame(() => mobileMenuTriggerRef.current?.focus());
  };

  const switchMode = (nextMode: AdminMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    try {
      localStorage.setItem('dri4n-admin-mode', nextMode);
    } catch {
      // ignore
    }
    if (nextMode === 'creative') {
      router.push('/setting/growth');
    } else {
      router.push('/setting');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/login';
  };

  const devLinks: AdminNavLink[] = [
    { name: 'Overview & Bio', href: '/setting', icon: User, exact: true },
    {
      name: 'Projects',
      href: '/setting/projects?type=developer',
      matchPath: '/setting/projects',
      icon: FolderKanban,
    },
    { name: 'Articles', href: '/setting/articles', icon: ScrollText },
    { name: 'Experience', href: '/setting/experience', icon: Briefcase },
    { name: 'Achievements', href: '/setting/achievements', icon: Trophy },
    { name: 'Activities & Org', href: '/setting/activities', icon: Users },
    { name: 'Inbox Messages', href: '/setting/messages', icon: Inbox },
  ];

  const creativeLinks: AdminNavLink[] = [
    { name: 'Photography', href: '/setting/gallery', icon: ImageIcon },
    { name: 'Creative Showcase', href: '/setting/growth', icon: TrendingUp },
    { name: 'Print & Infografis', href: '/setting/magazines', icon: BookOpen },
    { name: 'About (/rightbrain/about)', href: '/setting/creative', icon: User },
  ];

  const activeLinks = mode === 'creative' ? creativeLinks : devLinks;

  const currentFullUrl = `${pathname}${
    searchParams.toString() ? '?' + searchParams.toString() : ''
  }`;

  const currentNavLabel =
    [...devLinks, ...creativeLinks].find((link) =>
      link.exact
        ? pathname === link.href
        : link.matchPath
        ? pathname.startsWith(link.matchPath)
        : pathname.startsWith(link.href)
    )?.name || (pathname.startsWith('/setting/sync') ? 'Sync & Cache' : 'Studio');

  const renderSidebarInner = (isMobileDrawer = false) => {
    const isCompact = !isMobileDrawer && sidebarCollapsed;

    return (
      <>
        {/* Brand + Mode Switcher */}
        <div
          className={cn(
            'border-b border-[#27272a] space-y-3',
            isCompact ? 'p-2.5' : 'p-4'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/setting"
              className={cn(
                'flex items-center gap-2.5 min-w-0 rounded-[6px] py-0.5',
                isCompact && 'mx-auto'
              )}
              title="Dri4n Studio"
              aria-label="Dri4n Studio"
            >
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-[5px] bg-[#ff5a3d] text-[#0e0e0f] flex items-center justify-center font-mono font-bold text-xs shrink-0"
              >
                D
              </span>
              {!isCompact && (
                <span className="flex flex-col min-w-0">
                  <span className="text-[13px] font-semibold tracking-tight text-[#f1eee9] truncate">
                    Dri4n Studio
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#a1a1aa] truncate">
                    {mode === 'creative' ? 'dri4n.com/rightbrain' : 'dri4n.com'}
                  </span>
                </span>
              )}
            </Link>

            {isMobileDrawer && (
              <button
                type="button"
                onClick={closeMobileMenu}
                className="lg:hidden flex h-11 w-11 items-center justify-center rounded-[6px] text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1c1c1f] transition-colors cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* 2-Mode Segmented Workspace Switcher (DEV vs CREATIVE) */}
          {isCompact ? (
            <button
              type="button"
              onClick={() => switchMode(mode === 'dev' ? 'creative' : 'dev')}
              title={
                mode === 'dev'
                  ? 'Switch to Creative mode'
                  : 'Switch to Dev mode'
              }
              aria-label={
                mode === 'dev'
                  ? 'Switch to Creative mode'
                  : 'Switch to Dev mode'
              }
              className="w-full flex h-10 items-center justify-center rounded-[6px] bg-[#1c1c1f] border border-[#2e2e32] text-[#ff5a3d] hover:border-[#ff5a3d]/60 transition-colors cursor-pointer"
            >
              {mode === 'dev' ? (
                <Code2 size={15} aria-hidden="true" />
              ) : (
                <Palette size={15} aria-hidden="true" />
              )}
            </button>
          ) : (
            <div
              role="tablist"
              aria-label="Admin workspace mode"
              className="grid grid-cols-2 gap-1 p-1 rounded-[6px] bg-[#0e0e0f] border border-[#27272a]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'dev'}
                onClick={() => switchMode('dev')}
                className={cn(
                  'flex min-h-[34px] items-center justify-center gap-1.5 py-1.5 px-2 rounded-[4px] font-mono text-[10.5px] uppercase tracking-[0.08em] transition-colors cursor-pointer',
                  mode === 'dev'
                    ? 'bg-[#ff5a3d] text-[#0e0e0f] font-semibold'
                    : 'text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1c1c1f]'
                )}
              >
                <Code2 size={12} aria-hidden="true" />
                <span>DEV</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'creative'}
                onClick={() => switchMode('creative')}
                className={cn(
                  'flex min-h-[34px] items-center justify-center gap-1.5 py-1.5 px-2 rounded-[4px] font-mono text-[10.5px] uppercase tracking-[0.08em] transition-colors cursor-pointer',
                  mode === 'creative'
                    ? 'bg-[#ff5a3d] text-[#0e0e0f] font-semibold'
                    : 'text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1c1c1f]'
                )}
              >
                <Palette size={12} aria-hidden="true" />
                <span>CREATIVE</span>
              </button>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Admin sections"
          className={cn(
            'flex-1 py-3 space-y-1 overflow-y-auto custom-scrollbar',
            isCompact ? 'px-2' : 'px-3'
          )}
        >
          {!isCompact && (
            <p className="px-2.5 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#71717a]">
              {mode === 'creative' ? 'Creative Archive' : 'Developer CMS'}
            </p>
          )}

          {activeLinks.map((link) => {
            const Icon = link.icon;
            const isActive = link.exact
              ? pathname === link.href
              : link.matchPath
              ? pathname.startsWith(link.matchPath)
              : pathname.startsWith(link.href) || currentFullUrl === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'page' : undefined}
                aria-label={isCompact ? link.name : undefined}
                title={isCompact ? link.name : undefined}
                className={cn(
                  'relative flex items-center gap-2.5 rounded-[6px] text-[13px] transition-colors min-h-[44px] lg:min-h-[38px]',
                  isCompact ? 'justify-center px-2' : 'px-3',
                  isActive
                    ? 'bg-[#1c1c1f] text-[#f1eee9] font-medium'
                    : 'text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1a1a1d]'
                )}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#ff5a3d]"
                  />
                )}
                <Icon
                  size={15}
                  aria-hidden={true}
                  className={cn(
                    'shrink-0',
                    isActive ? 'text-[#ff5a3d]' : 'text-[#71717a]'
                  )}
                />
                {!isCompact && <span className="truncate">{link.name}</span>}
              </Link>
            );
          })}

          {/* System Group */}
          <div className="pt-4 mt-4 border-t border-[#27272a] space-y-1">
            {!isCompact && (
              <p className="px-2.5 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#71717a]">
                System
              </p>
            )}
            <Link
              href="/setting/sync"
              aria-current={pathname.startsWith('/setting/sync') ? 'page' : undefined}
              aria-label={isCompact ? 'Sync & Cache' : undefined}
              title={isCompact ? 'Sync & Cache' : undefined}
              className={cn(
                'relative flex items-center gap-2.5 rounded-[6px] text-[13px] transition-colors min-h-[44px] lg:min-h-[38px]',
                isCompact ? 'justify-center px-2' : 'px-3',
                pathname.startsWith('/setting/sync')
                  ? 'bg-[#1c1c1f] text-[#f1eee9] font-medium'
                  : 'text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1a1a1d]'
              )}
            >
              {pathname.startsWith('/setting/sync') && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#ff5a3d]"
                />
              )}
              <RefreshCw
                size={15}
                aria-hidden="true"
                className={cn(
                  'shrink-0',
                  pathname.startsWith('/setting/sync')
                    ? 'text-[#ff5a3d]'
                    : 'text-[#71717a]'
                )}
              />
              {!isCompact && <span>Sync &amp; Cache</span>}
            </Link>
          </div>
        </nav>

        {/* Bottom Footer Actions */}
        <div
          className={cn(
            'border-t border-[#27272a] space-y-1',
            isCompact ? 'p-2' : 'p-3'
          )}
        >
          <Link
            href={mode === 'creative' ? '/rightbrain' : '/'}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={
              isCompact
                ? mode === 'creative'
                  ? 'Open dri4n.com/rightbrain'
                  : 'Open dri4n.com'
                : undefined
            }
            title={
              mode === 'creative' ? 'Open dri4n.com/rightbrain' : 'Open dri4n.com'
            }
            className={cn(
              'flex items-center rounded-[6px] text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1a1a1d] text-[12.5px] transition-colors min-h-[44px] lg:min-h-[38px]',
              isCompact ? 'justify-center px-2' : 'justify-between gap-2 px-3'
            )}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Globe size={15} aria-hidden="true" className="shrink-0" />
              {!isCompact && (
                <span className="truncate">
                  {mode === 'creative' ? 'Open dri4n.com/rightbrain' : 'Open dri4n.com'}
                </span>
              )}
            </span>
            {!isCompact && (
              <ExternalLink size={12} aria-hidden="true" className="shrink-0 opacity-70" />
            )}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            aria-label={isCompact ? 'Sign out' : undefined}
            title={isCompact ? 'Sign out' : undefined}
            className={cn(
              'w-full flex items-center gap-2.5 rounded-[6px] text-[#a1a1aa] hover:text-[#fca5a5] hover:bg-[#2a1215] text-[12.5px] transition-colors cursor-pointer min-h-[44px] lg:min-h-[38px]',
              isCompact ? 'justify-center px-2' : 'px-3'
            )}
          >
            <LogOut size={15} aria-hidden="true" className="shrink-0" />
            {!isCompact && <span>Sign out</span>}
          </button>
        </div>
      </>
    );
  };

  return (
    <div className="dark flex h-screen bg-[#0e0e0f] text-[#f1eee9] overflow-hidden font-sans selection:bg-[#ff5a3d]/30 selection:text-[#f1eee9]">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Studio sidebar"
        className={cn(
          'hidden lg:flex flex-shrink-0 bg-[#151517] border-r border-[#27272a] flex-col transition-[width] duration-200',
          sidebarCollapsed ? 'w-16' : 'w-64'
        )}
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-black/75"
          onClick={closeMobileMenu}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Studio navigation"
            className="w-72 max-w-[85vw] bg-[#151517] border-r border-[#27272a] flex flex-col h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarInner(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#0e0e0f]">
        <header className="h-14 border-b border-[#27272a] flex items-center px-4 sm:px-6 bg-[#151517] justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={mobileMenuTriggerRef}
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden flex h-11 w-11 -ml-1 items-center justify-center rounded-[6px] border border-[#27272a] text-[#d4d4d8] hover:text-[#f1eee9] hover:bg-[#1c1c1f] transition-colors cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-expanded={!sidebarCollapsed}
              aria-label={
                sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
              }
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#27272a] text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1c1c1f] transition-colors cursor-pointer"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen size={15} aria-hidden="true" />
              ) : (
                <PanelLeftClose size={15} aria-hidden="true" />
              )}
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] border border-[#ff5a3d]/35 bg-[#ff5a3d]/12 text-[#ff7a5c] font-mono text-[10px] uppercase tracking-[0.1em] shrink-0">
                {mode === 'creative' ? 'CREATIVE' : 'DEV'}
              </span>
              <span className="text-sm font-medium text-[#f1eee9] truncate">
                {currentNavLabel}
              </span>
              <span className="hidden md:inline font-mono text-[11px] text-[#71717a] truncate">
                {pathname}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href={mode === 'creative' ? '/rightbrain' : '/'}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-[#27272a] bg-[#0e0e0f] font-mono text-[11px] text-[#a1a1aa] hover:text-[#f1eee9] hover:border-[#3f3f46] transition-colors"
            >
              <span>{mode === 'creative' ? 'dri4n.com/rightbrain' : 'dri4n.com'}</span>
              <ExternalLink size={11} aria-hidden="true" />
            </Link>
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 overflow-y-auto custom-scrollbar flex flex-col p-4 sm:p-6"
        >
          <div className="max-w-5xl mx-auto w-full flex-1 flex flex-col min-h-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
