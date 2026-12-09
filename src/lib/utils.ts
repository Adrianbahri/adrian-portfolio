import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { invalidateSiteSettingsCache } from "@/hooks/useSiteSettings";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Triggers on-demand Next.js cache revalidation for the entire portal
 * and clears the browser's in-memory settings cache.
 */
export async function purgeSystemCache(tags: string[]) {
  invalidateSiteSettingsCache();
  try {
    const res = await fetch('/api/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tags }),
    });
    if (res.ok) {
      console.log('⚡ [System Cache] Revalidated and purged successfully!');
    } else {
      console.error('⚠️ [System Cache] Revalidation response not OK');
    }
  } catch (err) {
    console.error('❌ [System Cache] Failed to trigger revalidation:', err);
  }
}
