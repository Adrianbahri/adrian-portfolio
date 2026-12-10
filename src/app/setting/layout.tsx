import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerClient } from '@supabase/ssr';
import StudioLayout from './StudioLayout';

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) redirect('/login');

  const jar = await cookies();
  const client = createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      // The proxy refreshes cookies before this server component renders.
      setAll() {},
    },
  });
  const { data } = await client.auth.getClaims();
  if (data?.claims.app_metadata?.portfolio_admin !== true) redirect('/login');
  return <StudioLayout>{children}</StudioLayout>;
}
