import { NextRequest, NextResponse } from 'next/server';
import { applySecurityHeaders, addRateLimitHeaders } from './lib/api/security-headers';
import { createRateLimiter } from './lib/api/rate-limit';

/**
 * Helper function to get the rate limit key
 * Uses userId if available, otherwise extracts IP from request
 */
function getRateLimitKey(ipOrUserId: string, userId?: string): string {
  if (userId) {
    return `user:${userId}`;
  }
  // Extract IP from request headers - fallback to IP-based limiting
  return `ip:${ipOrUserId}`;
}

/**
 * Extract client IP address from request
 */
function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp;
  }
  return 'unknown';
}

/**
 * Main middleware function for Next.js
 */
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Handle root path redirect to default locale
  if (pathname === '/' || pathname === '') {
    return NextResponse.redirect(new URL('/en', request.url));
  }

  // Create response
  let response = NextResponse.next();

  // Apply security headers
  // Security headers now only applied to API routes in individual route handlers

  // Create rate limiter for the API tier
  const rateLimiter = await createRateLimiter('PUBLIC');

  // Get client IP from headers
  const ip = getClientIp(request);

  // Get rate limit key using IP (can be enhanced to extract userId from auth)
  const key = getRateLimitKey(ip);

  // Check rate limit
  const rateLimitResult = await rateLimiter.isLimited(key);

  // Add rate limit headers
  response = addRateLimitHeaders(
    response,
    100,
    rateLimitResult.remaining,
    rateLimitResult.resetTime
  );

  // Return 429 if rate limited
  if (rateLimitResult.limited) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: response.headers }
    );
  }

  return response;
}

/**
 * Configure middleware to run on specific routes
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)'
  ]
};
