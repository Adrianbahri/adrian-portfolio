'use client';

import { invalidateSiteSettingsCache } from '@/hooks/useSiteSettings';

export async function purgeSystemCache(tables: string[]) {
  if (tables.includes('site_settings')) invalidateSiteSettingsCache();
  try {
    const response = await fetch('/api/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tags: tables }),
    });
    if (!response.ok) console.error('Content cache refresh failed:', response.status);
  } catch {
    console.error('Content cache refresh unavailable.');
  }
}
