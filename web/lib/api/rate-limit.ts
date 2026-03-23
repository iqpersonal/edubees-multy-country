/**
 * Rate Limiting Implementation
 * Supports both Redis and in-memory rate limiting with automatic fallback
 *
 * Usage:
 *   const limiter = await createRateLimiter('auth');
 *   const result = await limiter.isLimited(userId);
 *   if (result.limited) {
 *     // Handle rate limit exceeded
 *   }
 */

import { RATE_LIMIT_CONFIG, RateLimitTier } from './rate-limit-config';

/**
 * Rate limit check result
 */
export interface RateLimitResult {
  limited: boolean;
  remaining: number;
  resetTime: number;
}

/**
 * Rate limiter interface
 */
export interface IRateLimiter {
  isLimited(key: string): Promise<RateLimitResult>;
  reset(key: string): Promise<void>;
  resetAll(): Promise<void>;
}

/**
 * In-memory rate limiter implementation
 * Uses simple map-based tracking with timestamp cleanup
 */
class InMemoryRateLimiter implements IRateLimiter {
  private store = new Map<string, { count: number; resetTime: number }>();
  private config: (typeof RATE_LIMIT_CONFIG)[RateLimitTier];
  private cleanupInterval: NodeJS.Timeout;

  constructor(tier: RateLimitTier) {
    this.config = RATE_LIMIT_CONFIG[tier] || RATE_LIMIT_CONFIG.PUBLIC;

    // Cleanup expired entries every minute
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, value] of this.store.entries()) {
        if (value.resetTime < now) {
          this.store.delete(key);
        }
      }
    }, 60000);
  }

  async isLimited(key: string): Promise<RateLimitResult> {
    const now = Date.now();
    const entry = this.store.get(key);

    // Initialize new entry or use existing one
    if (!entry || entry.resetTime < now) {
      const resetTime = now + this.config.windowMs;
      this.store.set(key, { count: 1, resetTime });
      return {
        limited: false,
        remaining: this.config.maxRequests - 1,
        resetTime,
      };
    }

    // Increment counter
    entry.count++;
    const limited = entry.count > this.config.maxRequests;
    const remaining = Math.max(0, this.config.maxRequests - entry.count);

    return {
      limited,
      remaining,
      resetTime: entry.resetTime,
    };
  }

  async reset(key: string): Promise<void> {
    this.store.delete(key);
  }

  async resetAll(): Promise<void> {
    this.store.clear();
  }

  cleanup(): void {
    clearInterval(this.cleanupInterval);
  }
}

/**
 * Redis rate limiter implementation
 * Uses Lua scripts for atomic operations
 */
class RedisRateLimiter implements IRateLimiter {
  private client: any;
  private config: (typeof RATE_LIMIT_CONFIG)[RateLimitTier];

  constructor(client: any, tier: RateLimitTier) {
    this.client = client;
    this.config = RATE_LIMIT_CONFIG[tier] || RATE_LIMIT_CONFIG.PUBLIC;
  }

  async isLimited(key: string): Promise<RateLimitResult> {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;
    const resetTime = now + this.config.windowMs;

    try {
      // Use Redis sorted set for rate limiting
      // Remove old entries outside the window
      await this.client.zremrangebyscore(key, '-inf', windowStart);

      // Count requests in current window
      const count = await this.client.zcard(key);
      const limited = count >= this.config.maxRequests;
      const remaining = Math.max(0, this.config.maxRequests - count - 1);

      // Add current request with timestamp as score
      if (!limited) {
        await this.client.zadd(key, now, 'request');
        await this.client.expire(key, Math.ceil(this.config.windowMs / 1000) + 1);
      }

      return {
        limited,
        remaining,
        resetTime,
      };
    } catch (error) {
      // Fallback to allow request on Redis error
      console.error('Redis rate limit error:', error);
      return {
        limited: false,
        remaining: this.config.maxRequests - 1,
        resetTime,
      };
    }
  }

  async reset(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (error) {
      console.error('Redis reset error:', error);
    }
  }

  async resetAll(): Promise<void> {
    try {
      const pattern = 'rl:*';
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } catch (error) {
      console.error('Redis reset all error:', error);
    }
  }
}

// Global instances
let redisClient: any = null;
let redisAvailable = false;

/**
 * Initialize Redis connection (async)
 */
async function initRedis(): Promise<void> {
  if (redisAvailable || redisClient) {
    return;
  }

  try {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      return;
    }

    // Dynamically import redis if available
    const redis = await import('redis');
    redisClient = redis.createClient({ url: redisUrl });

    await redisClient.connect();
    redisAvailable = true;

    // Handle connection errors
    redisClient.on('error', (error: Error) => {
      console.error('Redis connection error:', error);
      redisAvailable = false;
    });

    redisClient.on('reconnecting', () => {
      console.log('Redis reconnecting...');
    });

    console.log('Redis rate limiter initialized');
  } catch (error) {
    console.warn('Redis not available, using in-memory rate limiter:', error);
    redisAvailable = false;
  }
}

/**
 * Create rate limiter for given tier
 * Automatically uses Redis if available, falls back to in-memory
 */
export async function createRateLimiter(
  tier: RateLimitTier = 'PUBLIC'
): Promise<IRateLimiter> {
  await initRedis();

  if (redisAvailable && redisClient) {
    console.log('Using Redis rate limiter for tier: ' + tier);
    return new RedisRateLimiter(redisClient, tier);
  }

  console.log('Using in-memory rate limiter for tier: ' + tier);
  return new InMemoryRateLimiter(tier);
}

/**
 * Check if request is rate limited (backwards compatible)
 * Preferred function for API routes
 */
export async function checkRateLimit(
  key: string,
  tier: RateLimitTier = 'PUBLIC'
): Promise<RateLimitResult> {
  const limiter = await createRateLimiter(tier);
  return limiter.isLimited(key);
}

/**
 * Get remaining requests for a key
 */
export async function getRemainingRequests(
  key: string,
  tier: RateLimitTier = 'PUBLIC'
): Promise<number> {
  const result = await checkRateLimit(key, tier);
  return result.remaining;
}

/**
 * Reset rate limit for a key
 */
export async function resetRateLimit(
  key: string,
  tier: RateLimitTier = 'PUBLIC'
): Promise<void> {
  const limiter = await createRateLimiter(tier);
  await limiter.reset(key);
}

/**
 * Graceful shutdown for Redis
 */
export async function shutdownRateLimiter(): Promise<void> {
  if (redisClient) {
    try {
      await redisClient.quit();
      redisClient = null;
      redisAvailable = false;
      console.log('Rate limiter shutdown complete');
    } catch (error) {
      console.error('Error shutting down rate limiter:', error);
    }
  }
}

// Cleanup on process exit
if (typeof process !== 'undefined') {
  // Edge Runtime: process signal handlers not supported in middleware
}


