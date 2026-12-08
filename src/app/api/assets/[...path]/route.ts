import { NextResponse } from 'next/server';

export async function GET(
  request: Request,
  context: { params: any }
) {
  try {
    // Safely await params to support Next.js 15/16 and older versions
    const params = await context.params;
    const pathArray = params.path;

    if (!pathArray || pathArray.length === 0) {
      return new Response('Not Found', { status: 404 });
    }

    const fullPath = pathArray.join('/');
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    if (!supabaseUrl) {
      return new Response('Supabase URL not configured', { status: 500 });
    }

    // Construct the direct public CDN URL of the Supabase object
    const publicUrl = `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/portfolio-assets/${fullPath}`;

    // Stream directly from storage (avoid Next.js 2MB data-cache limit on large GIFs/videos)
    const response = await fetch(publicUrl, {
      method: 'GET',
      headers: {
        Accept: 'image/*,video/*,application/*',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      return new Response('Asset Not Found', { status: 404 });
    }

    // Retrieve headers
    const contentType =
      response.headers.get('Content-Type') || 'application/octet-stream';
    const contentLength = response.headers.get('Content-Length');

    // Return the streamed body with high-performance CDN & browser caching
    const headers = new Headers();
    headers.set('Content-Type', contentType);
    if (contentLength) headers.set('Content-Length', contentLength);
    headers.set(
      'Cache-Control',
      'public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=86400, immutable'
    );

    return new Response(response.body, {
      status: 200,
      headers,
    });
  } catch (error: any) {
    console.error('Asset Proxy Error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
