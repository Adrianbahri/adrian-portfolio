import { publicSettingKeys } from '@/lib/public-settings';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

const SETTINGS_TTL_MS = 60_000; // 60s client-side SWR window

let cachedSettings: Record<string, string> | null = null;
let cachedAt = 0;
let inflightPromise: Promise<Record<string, string>> | null = null;

export function invalidateSiteSettingsCache() {
  cachedSettings = null;
  cachedAt = 0;
  inflightPromise = null;
}

export function useSiteSettings(initialSettings?: Record<string, string>) {
  const hasInitial = Boolean(
    initialSettings && Object.keys(initialSettings).length > 0
  );

  // Seed client cache immediately from fresh SSR initialSettings so sibling components
  // and subsequent navigations avoid redundant API calls.
  if (hasInitial && initialSettings && (!cachedSettings || Date.now() - cachedAt > SETTINGS_TTL_MS)) {
    cachedSettings = { ...(cachedSettings || {}), ...initialSettings };
    cachedAt = Date.now();
  }

  // Always initialize from SSR initialSettings so first client render matches server HTML (zero hydration mismatch)
  const [settings, setSettings] = useState<Record<string, string>>(
    hasInitial ? initialSettings! : cachedSettings || {}
  );
  const [loading, setLoading] = useState(
    !hasInitial && (!cachedSettings || Object.keys(cachedSettings).length === 0)
  );

  useEffect(() => {
    let active = true;

    const now = Date.now();
    const isFresh =
      Boolean(cachedSettings && Object.keys(cachedSettings).length > 0) &&
      now - cachedAt < SETTINGS_TTL_MS;

    if (cachedSettings && Object.keys(cachedSettings).length > 0) {
      setSettings((prev) => ({ ...prev, ...cachedSettings }));
      setLoading(false);
    }

    // Skip redundant client network fetch when SSR or in-memory cache is still fresh
    if (hasInitial || isFresh) {
      return () => {
        active = false;
      };
    }

    async function load() {
      try {
        if (!inflightPromise) {
          inflightPromise = Promise.resolve(
            supabase.from('site_settings').select('key, value').in('key', publicSettingKeys)
          )
            .then(({ data, error }) => {
              if (error) throw error;
              const map: Record<string, string> = {};
              if (Array.isArray(data)) {
                for (const item of data) {
                  if (item?.key) map[item.key] = item.value;
                }
              }
              cachedSettings = map;
              cachedAt = Date.now();
              return map;
            })
            .finally(() => {
              inflightPromise = null;
            });
        }

        const map = await inflightPromise;
        if (active && Object.keys(map).length > 0) {
          setSettings((prev) => ({ ...prev, ...map }));
        }
      } catch (err: unknown) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? (err as { code?: string }).code
            : undefined;
        if (code !== 'PGRST116') {
          console.warn('Site settings not found or RLS restricted. Using defaults.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [hasInitial]);

  return { settings, loading };
}
