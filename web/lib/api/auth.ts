/**
 * API Authentication Middleware & Validation
 * Provides utilities for securing API routes with authentication, rate limiting, and input validation
 */

import { NextRequest, NextResponse } from 'next/server';

export interface AuthContext {
  userId: string | null;
  isAuthenticated: boolean;
}

// ============= VALIDATION UTILITIES =============

/**
 * Validates email format
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+\$/;
  return emailRegex.test(email);
}

/**
 * Sanitizes string input to prevent XSS
 */
export function sanitizeString(input: string, maxLength: number = 500): string {
  if (!input || typeof input !== 'string') return '';

  let sanitized = input.substring(0, maxLength).trim();

  sanitized = sanitized
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
    .replace(/<on\w+\s*=/gi, '')
    .replace(/javascript:/gi, '');

  sanitized = sanitized
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');

  return sanitized;
}

/**
 * Validates numeric range
 */
export function validateNumberRange(
  value: number | undefined,
  min: number,
  max: number
): boolean {
  return value !== undefined && value >= min && value <= max;
}

/**
 * Validates array of strings
 */
export function validateStringArray(
  input: unknown,
  maxLength: number = 10,
  itemMaxLength: number = 50
): string[] {
  if (!Array.isArray(input)) return [];

  return input
    .filter((item) => typeof item === 'string')
    .slice(0, maxLength)
    .map((item) => sanitizeString(item, itemMaxLength));
}

// ============= RATE LIMITING =============

/**
 * Rate limiting implementation using in-memory store
 * In production, use Redis for distributed rate limiting
 */
class RateLimiter {
  private store: Map<string, { count: number; resetTime: number }> = new Map();
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor(windowMs: number = 60000, maxRequests: number = 100) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  isLimited(key: string): boolean {
    const now = Date.now();
    const record = this.store.get(key);

    if (!record || now > record.resetTime) {
      this.store.set(key, { count: 1, resetTime: now + this.windowMs });
      return false;
    }

    if (record.count >= this.maxRequests) {
      return true;
    }

    record.count++;
    return false;
  }

  reset(key: string): void {
    this.store.delete(key);
  }
}

const globalLimiter = new RateLimiter(60000, 100); // 100 requests per minute
const searchLimiter = new RateLimiter(60000, 200); // Higher limit for search

/**
 * Apply rate limiting to request
 */
export function checkRateLimit(
  request: NextRequest,
  limitName: 'default' | 'search' = 'default'
): { limited: boolean; response?: NextResponse } {
  const ip =
    request.headers.get('x-forwarded-for') ||
    request.headers.get('x-real-ip') ||
    'unknown';

  const limiter = limitName === 'search' ? searchLimiter : globalLimiter;

  if (limiter.isLimited(ip)) {
    return {
      limited: true,
      response: NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      ),
    };
  }

  return { limited: false };
}

/**
 * Wrapper for authenticated API routes
 */
export async function withAuth(
  handler: (request: NextRequest, context: AuthContext) => Promise<NextResponse>
) {
  return async (request: NextRequest) => {
    const context: AuthContext = {
      userId: null,
      isAuthenticated: false,
    };

    try {
      return await handler(request, context);
    } catch (error) {
      console.error('API Error:', error);
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  };
}

// ============= PHASE 2.2 ENHANCED VALIDATION (NEW FUNCTIONS) =============

/**
 * User validation interface
 */
export interface UserValidation {
  isValid: boolean;
  errors: string[];
  sanitized?: {
    email?: string;
    name?: string;
    userId?: string;
  };
}

/**
 * Validates user email with strict format checking
 * @param email - Email to validate
 * @returns Boolean indicating if email is valid
 */
export function validateUserEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;

  // RFC 5322 simplified email regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+\$/;

  return (
    emailRegex.test(email) &&
    email.length <= 254 &&
    email.split('@')[0].length <= 64
  );
}

/**
 * Validates user name format
 * @param name - Name to validate
 * @param minLength - Minimum name length
 * @param maxLength - Maximum name length
 * @returns Boolean indicating if name is valid
 */
export function validateUserName(
  name: string,
  minLength: number = 1,
  maxLength: number = 100
): boolean {
  if (!name || typeof name !== 'string') return false;

  const trimmed = name.trim();
  return trimmed.length >= minLength && trimmed.length <= maxLength;
}

/**
 * Validates user ID format
 * @param userId - User ID to validate
 * @returns Boolean indicating if user ID is valid
 */
export function validateUserId(userId: string): boolean {
  if (!userId || typeof userId !== 'string') return false;

  // Validate that userId is alphanumeric with hyphens or underscores
  return /^[a-zA-Z0-9\-_]+\$/.test(userId);
}

/**
 * Comprehensive user validation
 * @param user - User object to validate
 * @returns Validation result with errors and sanitized data
 */
export interface UserObject {
  email?: string;
  name?: string;
  userId?: string;
}

export function validateUser(user: UserObject): UserValidation {
  const errors: string[] = [];
  const sanitized: NonNullable<UserValidation['sanitized']> = {};

  // Validate email if provided
  if (user.email) {
    if (!validateUserEmail(user.email)) {
      errors.push('Invalid email format');
    } else {
      sanitized.email = user.email.toLowerCase().trim();
    }
  } else {
    errors.push('Email is required');
  }

  // Validate name if provided
  if (user.name) {
    if (!validateUserName(user.name)) {
      errors.push('Name must be between 1 and 100 characters');
    } else {
      sanitized.name = sanitizeString(user.name, 100);
    }
  }

  // Validate userId if provided
  if (user.userId) {
    if (!validateUserId(user.userId)) {
      errors.push('Invalid user ID format');
    } else {
      sanitized.userId = user.userId;
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitized: Object.keys(sanitized).length > 0 ? sanitized : undefined,
  };
}

/**
 * Batch validates multiple email addresses
 * @param emails - Array of emails to validate
 * @returns Array of validation results
 */
export function validateEmailBatch(emails: string[]): boolean[] {
  if (!Array.isArray(emails)) return [];

  return emails.map((email) => validateUserEmail(email));
}

/**
 * Sanitizes and validates email list
 * @param emailList - Comma or semicolon-separated email list
 * @returns Sanitized email array and any errors
 */
export interface EmailListValidation {
  valid: boolean;
  emails: string[];
  errors: string[];
}

export function validateEmailList(
  emailList: string,
  maxEmails: number = 100
): EmailListValidation {
  const errors: string[] = [];
  const emails: string[] = [];

  if (!emailList || typeof emailList !== 'string') {
    return {
      valid: false,
      emails: [],
      errors: ['Email list must be a non-empty string'],
    };
  }

  // Split by comma or semicolon
  const emailArray = emailList
    .split(/[,;]/)
    .map((e) => e.trim())
    .filter((e) => e.length > 0);

  if (emailArray.length > maxEmails) {
    errors.push('Too many emails (max ' + maxEmails + ')');
  }

  for (const email of emailArray) {
    if (validateUserEmail(email)) {
      emails.push(email.toLowerCase());
    } else {
      errors.push('Invalid email: ' + email);
    }
  }

  return {
    valid: errors.length === 0 && emails.length > 0,
    emails,
    errors,
  };
}

/**
 * Validates authentication token format
 * @param token - Token to validate
 * @returns Boolean indicating if token format is valid
 */
export function validateTokenFormat(token: string): boolean {
  if (!token || typeof token !== 'string') return false;

  // Basic JWT format check: xxx.yyy.zzz
  const parts = token.split('.');
  return parts.length === 3 && parts.every((part) => part.length > 0);
}

/**
 * Validates API key format
 * @param apiKey - API key to validate
 * @param minLength - Minimum key length
 * @returns Boolean indicating if API key is valid
 */
export function validateApiKey(apiKey: string, minLength: number = 32): boolean {
  if (!apiKey || typeof apiKey !== 'string') return false;

  // API keys should be alphanumeric only
  return (
    apiKey.length >= minLength &&
    /^[a-zA-Z0-9]+\$/.test(apiKey)
  );
}

/**
 * Extended auth context with additional fields
 */
export interface ExtendedAuthContext extends AuthContext {
  email?: string;
  name?: string;
  role?: 'user' | 'tutor' | 'admin';
  isEmailVerified?: boolean;
}

/**
 * Validates if user has required role
 * @param context - Auth context
 * @param requiredRole - Required role
 * @returns Boolean indicating if user has required role
 */
export function hasRequiredRole(
  context: ExtendedAuthContext,
  requiredRole: 'user' | 'tutor' | 'admin'
): boolean {
  if (!context.isAuthenticated || !context.userId) {
    return false;
  }

  if (!context.role) {
    return false;
  }

  // Role hierarchy: admin > tutor > user
  const roleHierarchy: Record<string, number> = {
    'user': 1,
    'tutor': 2,
    'admin': 3,
  };

  return roleHierarchy[context.role] >= roleHierarchy[requiredRole];
}

/**
 * Validates authentication request payload
 */
export interface AuthPayloadValidation {
  valid: boolean;
  errors: string[];
  sanitized?: {
    email: string;
    password?: string;
  };
}

export function validateAuthPayload(
  email: unknown,
  password: unknown
): AuthPayloadValidation {
  const errors: string[] = [];
  const sanitized: AuthPayloadValidation['sanitized'] = undefined;

  // Validate email
  if (typeof email !== 'string') {
    errors.push('Email must be a string');
  } else if (!validateUserEmail(email)) {
    errors.push('Invalid email format');
  }

  // Validate password
  if (typeof password !== 'string') {
    errors.push('Password must be a string');
  } else if (password.length < 8) {
    errors.push('Password must be at least 8 characters');
  } else if (password.length > 128) {
    errors.push('Password exceeds maximum length of 128 characters');
  }

  // If all valid, return sanitized
  if (errors.length === 0 && typeof email === 'string' && typeof password === 'string') {
    return {
      valid: true,
      errors: [],
      sanitized: {
        email: email.toLowerCase().trim(),
        password: password,
      },
    };
  }

  return {
    valid: false,
    errors,
  };
}

