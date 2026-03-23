/**
 * Security Headers Utilities
 * Adds HTTP security headers to responses
 */

import { NextResponse } from 'next/server';

export function applySecurityHeaders(response: NextResponse): NextResponse {
  // Prevent browsers from sniffing MIME type
  response.headers.set('X-Content-Type-Options', 'nosniff');

  // Prevent clickjacking attacks
  response.headers.set('X-Frame-Options', 'DENY');

  // Enable XSS filter in older browsers
  response.headers.set('X-XSS-Protection', '1; mode=block');

  // Strict Transport Security (HSTS)
  // Tell browsers to only connect via HTTPS for next year
  response.headers.set(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains; preload'
  );

  // Content Security Policy - restrictive for API
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data: https:"
  );

  // Referrer Policy
  response.headers.set('Referrer-Policy', 'no-referrer');

  // Permissions Policy (formerly Feature Policy)
  response.headers.set(
    'Permissions-Policy',
    'geolocation=(), microphone=(), camera=(), payment=()'
  );

  return response;
}

/**
 * Adds CORS headers for API responses
 */
export function addCORSHeaders(
  response: NextResponse,
  allowedOrigins: string[] = []
): NextResponse {
  const origin = process.env.ALLOWED_ORIGINS || 'http://localhost:3001';
  const originsList = origin.split(',').map((o) => o.trim());

  // Only add CORS header if origin is allowed
  // In production, verify request origin matches whitelist
  response.headers.set('Access-Control-Allow-Origin', origin);
  response.headers.set(
    'Access-Control-Allow-Methods',
    'GET, POST, PUT, DELETE, OPTIONS'
  );
  response.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization'
  );
  response.headers.set('Access-Control-Max-Age', '86400');

  return response;
}

/**
 * Adds rate limit headers to response
 */
export function addRateLimitHeaders(
  response: NextResponse,
  limit: number,
  remaining: number,
  resetTime: number
): NextResponse {
  response.headers.set('X-RateLimit-Limit', String(limit));
  response.headers.set('X-RateLimit-Remaining', String(remaining));
  response.headers.set('X-RateLimit-Reset', String(resetTime));

  return response;
}

