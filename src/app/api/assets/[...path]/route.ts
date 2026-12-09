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

function resolveContentType(upstreamType: string | null, filePath: string): string {
  const clean = upstreamType?.split(';')[0]?.trim().toLowerCase() || '';
  if (
    clean &&
    clean !== 'application/octet-stream' &&
    clean !== 'binary/octet-stream' &&
    clean !== 'multipart/form-data'
  ) {
    return upstreamType!;
  }
  const ext = filePath.split('.').pop()?.toLowerCase() || '';
  return MIME_BY_EXT[ext] || upstreamType || 'application/octet-stream';
}

async function proxyAsset(
  request: Request,
  context: { params: any },
  method: 'GET' | 'HEAD'
) {
  try {
    // Safely await params to support Next.js 15/16 and older versions
    const params = await context.params;
    const pathArray = params.path;

    if (!pathArray || pathArray.length === 0) {
      return new Response('Not Found', { status: 404 });
    }

    const fullPath = pathArray.join('/');
    const supabaseUrl = (
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://api.dri4n.com'
    ).trim();

    // Construct the direct public CDN URL of the storage object
    const publicUrl = `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/portfolio-assets/${fullPath}`;

    // Redirect large binary assets (video & PDF) directly to the public storage CDN (api.dri4n.com + Cloudflare).
    // This avoids Vercel serverless payload/WAF issues on large files and enables native HTTP 206 Range streaming.
    const ext = fullPath.split('.').pop()?.toLowerCase() || '';
    if (['mp4', 'm4v', 'webm', 'mov', 'pdf'].includes(ext)) {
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
    const contentType = resolveContentType(
      response.headers.get('Content-Type'),
      fullPath
    );
    const contentLength = response.headers.get('Content-Length');
    const contentRange = response.headers.get('Content-Range');
    const acceptRanges = response.headers.get('Accept-Ranges') || 'bytes';
    const etag = response.headers.get('ETag');
    const lastModified = response.headers.get('Last-Modified');

    const headers = new Headers();
    headers.set('Content-Type', contentType);
    headers.set('Accept-Ranges', acceptRanges);
    if (contentLength) headers.set('Content-Length', contentLength);
    if (contentRange) headers.set('Content-Range', contentRange);
    if (etag) headers.set('ETag', etag);
    if (lastModified) headers.set('Last-Modified', lastModified);
    headers.set(
      'Cache-Control',
      'public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=86400, immutable'
    );

    return new Response(method === 'HEAD' ? null : response.body, {
      status: response.status,
      headers,
    });
  } catch (error: any) {
    console.error('Asset Proxy Error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}

export async function GET(request: Request, context: { params: any }) {
  return proxyAsset(request, context, 'GET');
}

export async function HEAD(request: Request, context: { params: any }) {
  return proxyAsset(request, context, 'HEAD');
}
