import { publicSettingKeys } from './public-settings';
import { createBrowserClient } from '@supabase/ssr';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

export const createClient = () => {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://api.dri4n.com'
  ).trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();

  // Use stateless @supabase/supabase-js client on Server Components / Route Handlers
  // (createBrowserClient relies on browser cookies/storage and breaks SSR fetches on Vercel)
  if (typeof window === 'undefined') {
    return createSupabaseClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  return createBrowserClient(url, anonKey, { auth: { flowType: 'pkce', detectSessionInUrl: false } });
};

// Keep a static instance for backward compatibility where needed
export const supabase = createClient();

/**
 * Uploads a File/Blob to the portfolio-assets storage bucket using FormData
 * (required by the api.dri4n.com storage endpoint) and returns the proxy URL.
 * Supports optional upload progress callback (0-100) via XMLHttpRequest.
 */
export async function uploadPortfolioAsset(
  filePath: string,
  file: File | Blob,
  onProgress?: (percent: number) => void
): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  if (onProgress && typeof window !== 'undefined' && typeof XMLHttpRequest !== 'undefined') {
    const baseUrl = (
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://api.dri4n.com'
    )
      .trim()
      .replace(/\/$/, '');
    const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token || anonKey;
    const encodedPath = filePath
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    const uploadUrl = `${baseUrl}/storage/v1/object/portfolio-assets/${encodedPath}`;

    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', uploadUrl, true);
      if (anonKey) xhr.setRequestHeader('apikey', anonKey);
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('x-upsert', 'true');

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          const pct = Math.min(99, Math.max(0, Math.round((ev.loaded / ev.total) * 100)));
          onProgress(pct);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100);
          resolve();
        } else {
          let msg = `HTTP ${xhr.status}`;
          try {
            const parsed = JSON.parse(xhr.responseText);
            if (parsed?.error || parsed?.message) {
              msg = parsed.error || parsed.message;
            }
          } catch {
            // keep HTTP status message
          }
          reject(new Error(msg));
        }
      };

      xhr.onerror = () => reject(new Error('Network error saat upload'));
      xhr.send(formData);
    });

    return `/api/assets/${filePath}`;
  }

  const { error } = await supabase.storage
    .from('portfolio-assets')
    .upload(filePath, formData, { upsert: true });

  if (error) throw error;
  return `/api/assets/${filePath}`;
}

/**
 * Direct lightweight REST fetch for Server Components, Sitemap, and Route Handlers.
 * Avoids browser-only cookie/auth headers and PostgREST custom Accept headers.
 */
export async function fetchPublicTable<T = any>(
  table: string,
  query = 'select=*',
  opts?: { noStore?: boolean }
): Promise<T[]> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://api.dri4n.com'
  )
    .trim()
    .replace(/\/$/, '');
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const filter = table === 'site_settings' ? `&key=in.(${publicSettingKeys.join(',')})` : '';
  const url = `${baseUrl}/rest/v1/${table}?${query}${filter}`;

  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (anonKey) {
      headers.apikey = anonKey;
      headers.Authorization = `Bearer ${anonKey}`;
    }
    const res = await fetch(url, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(8000),
      ...(opts?.noStore
        ? { cache: 'no-store' as const }
        : { next: { revalidate: 60, tags: ['portfolio-data', `table:${table}`] } }),
    });
    if (!res.ok) {
      console.error(`[fetchPublicTable] ${table} failed: HTTP ${res.status}`);
      return [];
    }
    const json = await res.json();
    return Array.isArray(json) ? (json as T[]) : [];
  } catch (err) {
    console.error(`[fetchPublicTable] ${table} error:`, err);
    return [];
  }
}
