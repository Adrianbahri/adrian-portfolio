const MIME_BY_EXT: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/x-m4v',
  webm: 'video/webm',
  mov: 'video/quicktime',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  avif: 'image/avif',
  pdf: 'application/pdf',
};

async function proxyAsset(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
  method: 'GET' | 'HEAD'
) {
  try {
    // Safely await params to support Next.js 15/16 and older versions
    const params = await context.params;
    const pathArray = params.path;

    if (!pathArray || pathArray.length === 0) {
      return new Response('Not Found', { status: 404 });
    }

    if (pathArray.some(segment => !segment || segment === '.' || segment === '..' || /[\\/\u0000-\u001f]/.test(segment))) {
      return new Response('Invalid asset path', { status: 400 });
    }
    const fullPath = pathArray.map(encodeURIComponent).join('/');
    const supabaseUrl = (
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://api.dri4n.com'
    ).trim();

    // Construct the direct public CDN URL of the storage object
    const publicUrl = `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/portfolio-assets/${fullPath}`;

    // Redirect large binary assets (video & PDF) directly to the public storage CDN (api.dri4n.com + Cloudflare).
    // This avoids Vercel serverless payload/WAF issues on large files and enables native HTTP 206 Range streaming.
    const ext = fullPath.split('.').pop()?.toLowerCase() || '';
    if (['mp4', 'm4v', 'webm', 'mov', 'pdf'].includes(ext) &&
        new URL(publicUrl).origin !== new URL(request.url).origin) {
      return new Response(null, {
        status: 307,
        headers: {
          Location: publicUrl,
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    const upstreamHeaders: Record<string, string> = {
      Accept: 'image/*,video/*,application/*',
    };
    const rangeHeader = request.headers.get('range');
    if (rangeHeader) {
      upstreamHeaders['Range'] = rangeHeader;
    }

    // Stream directly from storage (avoid Next.js 2MB data-cache limit on large GIFs/videos)
    const response = await fetch(publicUrl, {
      method,
      headers: upstreamHeaders,
      cache: 'no-store',
      redirect: 'error',
    });

    if (response.status === 416) {
      const headers = new Headers();
      const contentRange = response.headers.get('Content-Range');
      if (contentRange) headers.set('Content-Range', contentRange);
      return new Response(null, { status: 416, headers });
    }

    if (!response.ok && response.status !== 206) {
      return new Response('Asset Not Found', { status: 404 });
    }

    // Retrieve & forward media streaming headers (Range / 206 required by Safari & iOS for <video>)
    const expected = Object.hasOwn(MIME_BY_EXT, ext) ? MIME_BY_EXT[ext] : undefined;
    const reported = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
    const generic = !reported || ['application/octet-stream', 'binary/octet-stream', 'multipart/form-data'].includes(reported);
    const contentType = expected && (reported === expected || generic) ? expected : 'application/octet-stream';
    const contentLength = response.headers.get('Content-Length');
    const contentRange = response.headers.get('Content-Range');
    const acceptRanges = response.headers.get('Accept-Ranges') || 'bytes';
    const etag = response.headers.get('ETag');
    const lastModified = response.headers.get('Last-Modified');

    const headers = new Headers();
    headers.set('Content-Type', contentType);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Content-Security-Policy', "sandbox; default-src 'none'; style-src 'unsafe-inline'");
    if (contentType === 'application/octet-stream') headers.set('Content-Disposition', 'attachment');
    headers.set('Accept-Ranges', acceptRanges);
    if (contentLength) headers.set('Content-Length', contentLength);
    if (contentRange) headers.set('Content-Range', contentRange);
    if (etag) headers.set('ETag', etag);
    if (lastModified) headers.set('Last-Modified', lastModified);
    headers.set(
      'Cache-Control',
      'public, max-age=300, must-revalidate'
    );

    return new Response(method === 'HEAD' ? null : response.body, {
      status: response.status,
      headers,
    });
  } catch (error) {
    console.error('Asset Proxy Error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return proxyAsset(request, context, 'GET');
}

export async function HEAD(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return proxyAsset(request, context, 'HEAD');
}
