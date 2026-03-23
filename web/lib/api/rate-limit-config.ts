/**
 * Rate Limiting Configuration
 * Defines different rate limit tiers for various endpoints
 */

export const RATE_LIMIT_CONFIG = {
  // Public endpoints: 200 requests per minute per IP
  PUBLIC: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 200,
    name: 'public',
  },

  // Search endpoints: 100 requests per minute per IP
  SEARCH: {
    windowMs: 60 * 1000,
    maxRequests: 100,
    name: 'search',
  },

  // Authentication endpoints: 10 attempts per minute per IP
  AUTH: {
    windowMs: 60 * 1000,
    maxRequests: 10,
    name: 'auth',
  },

  // Email endpoints: 5 requests per minute per user
  EMAIL: {
    windowMs: 60 * 1000,
    maxRequests: 5,
    name: 'email',
  },

  // Form submissions: 3 requests per 10 minutes per user
  FORM: {
    windowMs: 10 * 60 * 1000, // 10 minutes
    maxRequests: 3,
    name: 'form',
  },
} as const;

export type RateLimitTier = keyof typeof RATE_LIMIT_CONFIG;

/**
 * Gets rate limit config for endpoint
 */
export function getRateLimitConfig(tier: RateLimitTier) {
  return RATE_LIMIT_CONFIG[tier] || RATE_LIMIT_CONFIG.PUBLIC;
}
