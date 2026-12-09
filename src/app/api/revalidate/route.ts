import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { verifyAdminRequest } from '@/lib/admin-request';

const tables = new Set(['site_settings', 'projects', 'articles', 'gallery', 'experiences',
  'organizations', 'volunteers', 'magazines', 'creative_categories', 'design_themes',
  'achievements', 'video_works']);

export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const access = await verifyAdminRequest(request);
  if (!access.admin) {
    return access.finish(NextResponse.json({ error: 'Administrator access required' }, {
      status: access.authenticated ? 403 : 401,
    }));
  }
  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.tags) || !body.tags.length || body.tags.length > tables.size ||
      !body.tags.every((tag: unknown) => typeof tag === 'string' && tables.has(tag))) {
    return access.finish(NextResponse.json({ error: 'Unknown content type' }, { status: 400 }));
  }
  for (const table of new Set(body.tags)) revalidateTag(`table:${table}`, { expire: 0 });
  return access.finish(NextResponse.json({ revalidated: true }));
}
