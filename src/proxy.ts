import { verifyAdminRequest } from '@/lib/admin-request'
import { NextResponse, type NextRequest } from 'next/server'
import { isMaintenanceModeForHost, shouldBypassMaintenance } from '@/lib/maintenance'
import { ART_SITE_URL, isArtHost } from '@/lib/sites'

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const host = request.headers.get('host')
  const artSite = isArtHost(host)

  // 1. Maintenance Mode check (supports independent toggles for dri4n.com and art.dri4n.com)
  if (isMaintenanceModeForHost(host) && !shouldBypassMaintenance(pathname)) {
    const maintenanceUrl = new URL('/maintenance', request.url)
    const rewriteResponse = NextResponse.rewrite(maintenanceUrl, {
      status: 503,
    })
    rewriteResponse.headers.set('Retry-After', '3600')
    rewriteResponse.headers.set('Cache-Control', 'no-store, max-age=0')
    return rewriteResponse
  }

  // 2. Consolidate Art / Creative routes onto dri4n.com/rightbrain (redirect legacy art.dri4n.com, /art & /creative)
  if (artSite) {
    return NextResponse.redirect(new URL(ART_SITE_URL))
  }

  if (pathname === '/art' || pathname.startsWith('/art/')) {
    const targetPath = pathname.replace(/^\/art(\/|$)/, '/rightbrain$1')
    const redirectUrl = new URL(targetPath, request.url)
    redirectUrl.search = request.nextUrl.search
    return NextResponse.redirect(redirectUrl, 308)
  }

  if (pathname === '/creative' || pathname.startsWith('/creative/')) {
    return NextResponse.redirect(new URL('/rightbrain', request.url), 308)
  }

  // 3. Only run Supabase auth checks for /setting and /login
  const isProtectedRoute = pathname.startsWith('/setting') || pathname === '/login'
  if (!isProtectedRoute) {
    return NextResponse.next()
  }

  const access = await verifyAdminRequest(request)
  if (pathname.startsWith('/setting') && !access.admin) {
    return access.finish(NextResponse.redirect(new URL('/login', request.url)))
  }
  if (pathname === '/login' && access.admin) {
    return access.finish(NextResponse.redirect(new URL('/setting', request.url)))
  }
  return access.finish(NextResponse.next({ request }))

}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|favicon.png|icon.png|opengraph-image).*)',
  ],
}
