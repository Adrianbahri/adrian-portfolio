import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

export async function verifyAdminRequest(request: NextRequest) {
  const pending = new NextResponse();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const client = url && key ? createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookies) {
        for (const { name, value, options } of cookies) {
          request.cookies.set(name, value);
          pending.cookies.set(name, value, options);
        }
      },
    },
  }) : null;
  const user = client ? (await client.auth.getUser()).data.user : null;
  return {
    authenticated: Boolean(user),
    admin: user?.app_metadata?.portfolio_admin === true,
    finish(response: NextResponse) {
      for (const cookie of pending.cookies.getAll()) response.cookies.set(cookie);
      response.headers.set('Cache-Control', 'private, no-store');
      return response;
    },
  };
}
