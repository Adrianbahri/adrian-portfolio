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

  return createBrowserClient(url, anonKey);
};

// Keep a static instance for backward compatibility where needed
export const supabase = createClient();

/**
 * Uploads a File/Blob to the portfolio-assets storage bucket using FormData
 * (required by the api.dri4n.com storage endpoint) and returns the proxy URL.
 */
export async function uploadPortfolioAsset(
  filePath: string,
  file: File | Blob
): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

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
  const url = `${baseUrl}/rest/v1/${table}?${query}`;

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
      ...(opts?.noStore ? { cache: 'no-store' as const } : { next: { revalidate: 60 } }),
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
