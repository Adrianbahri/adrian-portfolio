import React from 'react';

function Bone({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-white/[0.06] ${className}`}
    />
  );
}

/**
 * Identical skeleton for / and /dev (Dev Portfolio View)
 */
export function DevHomeSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading developer portfolio"
      className="min-h-screen w-full bg-[#0a0a0a] text-[#ededed]"
    >
      {/* Top Bar */}
      <div className="mx-auto flex h-14 max-w-[1140px] items-center justify-between border-b border-white/[0.06] px-6">
        <div className="flex items-center gap-4">
          <Bone className="h-4 w-24 rounded-sm" />
          <Bone className="h-3.5 w-16 rounded-sm" />
        </div>
        <div className="flex items-center gap-3">
          <Bone className="h-3.5 w-14 rounded-sm" />
          <Bone className="h-3.5 w-14 rounded-sm" />
          <Bone className="h-3.5 w-14 rounded-sm" />
          <Bone className="h-7 w-20 rounded-full" />
        </div>
      </div>

      <div className="mx-auto max-w-[1140px] space-y-16 px-6 py-14">
        {/* Hero Intro */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="space-y-4 md:col-span-8">
            <Bone className="h-3 w-36 rounded-sm" />
            <Bone className="h-10 w-3/4 rounded-sm" />
            <Bone className="h-10 w-1/2 rounded-sm" />
            <div className="space-y-2 pt-2">
              <Bone className="h-3.5 w-full max-w-xl rounded-sm" />
              <Bone className="h-3.5 w-4/5 max-w-xl rounded-sm" />
            </div>
            <div className="flex gap-3 pt-3">
              <Bone className="h-9 w-28 rounded-full" />
              <Bone className="h-9 w-28 rounded-full" />
            </div>
          </div>
          <div className="md:col-span-4">
            <Bone className="aspect-[4/3] w-full rounded-[12px]" />
          </div>
        </div>

        {/* Featured Work 2-Col Grid */}
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <Bone className="h-3.5 w-32 rounded-sm" />
            <Bone className="h-3.5 w-20 rounded-sm" />
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="space-y-3 rounded-[12px] border border-white/[0.06] bg-white/[0.02] p-4"
              >
                <Bone className="aspect-[16/10] w-full rounded-[8px]" />
                <Bone className="h-4 w-2/3 rounded-sm" />
                <Bone className="h-3 w-full rounded-sm" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Identical skeleton for /rightbrain (Creative Side Archive)
 */
export function RightBrainSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading Right Brain archive"
      className="min-h-screen w-full bg-[#090909] text-[#ededed]"
    >
      {/* Fixed 52px Editorial Topbar */}
      <div className="flex h-[52px] w-full items-center justify-between border-b border-white/[0.06] px-5 sm:px-8">
        <div className="flex items-center gap-4">
          <Bone className="h-3 w-12" />
          <Bone className="h-3 w-24" />
          <Bone className="h-3 w-12" />
        </div>
        <div className="hidden items-center gap-5 sm:flex">
          <Bone className="h-3 w-12" />
          <Bone className="h-3 w-14" />
          <Bone className="h-3 w-10" />
          <Bone className="h-3 w-14" />
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] space-y-24 px-5 py-14 sm:px-10">
        {/* Row 1: Photo Story Asymmetric Editorial Layout */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Bone className="aspect-[16/10] w-full" />
          </div>
          <div className="space-y-4 lg:col-span-4 lg:col-start-9">
            <Bone className="h-3 w-24" />
            <Bone className="h-6 w-3/4" />
            <Bone className="h-3.5 w-full" />
            <Bone className="h-3.5 w-5/6" />
            <div className="flex gap-2 pt-3">
              <Bone className="h-12 w-16" />
              <Bone className="h-12 w-16" />
              <Bone className="h-12 w-16" />
            </div>
          </div>
        </div>

        {/* Row 4: Identitas Unhas Dual 9:16 Vertical Video Screens + Queue */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="flex flex-col items-center gap-5 lg:col-span-7">
            <div className="flex items-center gap-6">
              <Bone className="h-3.5 w-14" />
              <Bone className="h-3.5 w-14" />
              <Bone className="h-3.5 w-20" />
            </div>
            <div className="flex w-full items-center justify-center gap-[10px]">
              <Bone className="aspect-[9/16] w-1/2 sm:h-[62vh] sm:max-h-[580px] sm:w-auto" />
              <Bone className="aspect-[9/16] w-1/2 sm:h-[62vh] sm:max-h-[580px] sm:w-auto" />
            </div>
          </div>
          <div className="space-y-4 lg:col-span-4 lg:col-start-9">
            <Bone className="h-5 w-40" />
            <Bone className="h-3.5 w-full" />
            <Bone className="h-3.5 w-5/6" />
            <Bone className="h-3.5 w-2/3" />
            <div className="space-y-2.5 pt-8">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center gap-2.5">
                  {i < 2 && <Bone className="h-4 w-6" />}
                  <Bone className="h-3.5 w-32" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Identical skeleton for /rightbrain/design (4:5 Editorial Design Grid)
 */
export function RightBrainDesignSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading design gallery"
      className="min-h-screen w-full bg-[#090909] px-5 py-10 sm:px-10"
    >
      <div className="mx-auto max-w-[1440px] space-y-10">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-5">
          <Bone className="h-4 w-36" />
          <Bone className="h-3.5 w-24" />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-2.5">
              <Bone className="aspect-[4/5] w-full" />
              <Bone className="h-3.5 w-3/4" />
              <Bone className="h-2.5 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Identical skeleton for /rightbrain/about
 */
export function RightBrainAboutSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading creative about page"
      className="min-h-screen w-full bg-[#090909] px-5 py-12 sm:px-10"
    >
      <div className="mx-auto max-w-[1200px] space-y-12">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <Bone className="h-3.5 w-28" />
          <Bone className="h-3.5 w-20" />
        </div>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Bone className="aspect-[3/4] w-full" />
          </div>
          <div className="space-y-5 md:col-span-7">
            <Bone className="h-7 w-2/3" />
            <div className="space-y-2.5">
              <Bone className="h-3.5 w-full" />
              <Bone className="h-3.5 w-full" />
              <Bone className="h-3.5 w-5/6" />
              <Bone className="h-3.5 w-3/4" />
            </div>
            <div className="grid grid-cols-2 gap-4 pt-6">
              <Bone className="h-20 w-full" />
              <Bone className="h-20 w-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Identical skeleton for /projects
 */
export function ProjectsListSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading projects"
      className="min-h-screen w-full bg-[#0a0a0a] px-6 py-20"
    >
      <div className="mx-auto max-w-[1140px] space-y-10">
        <div className="space-y-3">
          <Bone className="h-3 w-28 rounded-sm" />
          <Bone className="h-9 w-64 rounded-sm" />
        </div>
        <div className="flex gap-2">
          {[0, 1, 2, 3].map((i) => (
            <Bone key={i} className="h-8 w-20 rounded-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-4">
              <Bone className="aspect-[16/10] w-full rounded-sm" />
              <Bone className="h-4 w-3/4 rounded-sm" />
              <Bone className="h-3 w-full rounded-sm" />
              <Bone className="h-3 w-2/3 rounded-sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Identical skeleton for /projects/[projectSlug]
 */
export function ProjectDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading project details"
      className="min-h-screen w-full bg-[#0a0a0a] px-6 py-10"
    >
      <div className="mx-auto max-w-[960px] space-y-8">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <Bone className="h-7 w-20 rounded-full" />
          <Bone className="h-3.5 w-32 rounded-sm" />
        </div>
        <div className="space-y-3">
          <Bone className="h-8 w-2/3 rounded-sm" />
          <Bone className="h-4 w-full max-w-xl rounded-sm" />
        </div>
        <Bone className="aspect-[16/9] w-full rounded-[10px]" />
        <div className="space-y-3 pt-2">
          <Bone className="h-3.5 w-full rounded-sm" />
          <Bone className="h-3.5 w-11/12 rounded-sm" />
          <Bone className="h-3.5 w-4/5 rounded-sm" />
        </div>
      </div>
    </div>
  );
}

/**
 * Identical skeleton for /blog
 */
export function BlogListSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading articles"
      className="min-h-screen w-full bg-[#0a0a0a] px-6 py-24"
    >
      <div className="mx-auto max-w-[1140px] space-y-10">
        <div className="space-y-3">
          <Bone className="h-3 w-24 rounded-sm" />
          <Bone className="h-10 w-72 rounded-sm" />
        </div>
        <Bone className="h-12 w-full max-w-md rounded-sm" />
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-4">
              <Bone className="aspect-[16/10] w-full rounded-sm" />
              <Bone className="h-3 w-28 rounded-sm" />
              <Bone className="h-5 w-4/5 rounded-sm" />
              <Bone className="h-3.5 w-full rounded-sm" />
              <Bone className="h-3.5 w-2/3 rounded-sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Identical skeleton for /blog/[postSlug] & /rightbrain/writing/[slug]
 */
export function ArticleDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading article"
      className="min-h-screen w-full bg-[#090909] px-6 py-10"
    >
      <div className="mx-auto max-w-[780px] space-y-8">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <Bone className="h-7 w-20 rounded-full" />
          <Bone className="h-3 w-28" />
        </div>
        <div className="space-y-3">
          <Bone className="h-3 w-36" />
          <Bone className="h-9 w-full" />
          <Bone className="h-9 w-3/4" />
        </div>
        <Bone className="aspect-[16/9] w-full" />
        <div className="space-y-3 pt-2">
          <Bone className="h-3.5 w-full" />
          <Bone className="h-3.5 w-full" />
          <Bone className="h-3.5 w-11/12" />
          <Bone className="h-3.5 w-4/5" />
          <Bone className="h-3.5 w-full" />
          <Bone className="h-3.5 w-2/3" />
        </div>
      </div>
    </div>
  );
}

/**
 * Identical skeleton for /about & /contact
 */
export function SimplePageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="min-h-screen w-full bg-[#0a0a0a] px-6 py-24"
    >
      <div className="mx-auto max-w-[960px] space-y-10">
        <div className="space-y-3">
          <Bone className="h-3 w-24 rounded-sm" />
          <Bone className="h-10 w-64 rounded-sm" />
          <Bone className="h-4 w-full max-w-lg rounded-sm" />
        </div>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <Bone className="h-56 w-full rounded-[10px]" />
          <Bone className="h-56 w-full rounded-[10px]" />
        </div>
      </div>
    </div>
  );
}
