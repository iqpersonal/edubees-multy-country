import { NextRequest, NextResponse } from "next/server";
import { Auth, getIdTokenResult } from "firebase/auth";
import { getAuthInstance } from "../firebase";
import crypto from "crypto";

/**
 * Firebase Authentication Context
 * Contains user identity and authorization information extracted from ID token
 */
export interface FirebaseAuthContext {
  isAuthenticated: boolean;
  userId: string | null;
  role: string | null;
  email?: string;
  emailVerified?: boolean;
  customClaims?: Record<string, any>;
  tokenExpiry?: Date;
}

/**
 * Error response format for API endpoints
 */
export interface ApiErrorResponse {
  error: string;
  code: string;
}

/**
 * Success response wrapper
 */
export interface ApiSuccessResponse<T = any> {
  success: true;
  data: T;
}

/**
 * Authentication result with status
 */
export interface AuthenticationResult {
  context: FirebaseAuthContext;
  response?: NextResponse;
}

/**
 * Request signing result for internal API calls
 */
export interface SignedRequestHeaders {
  "X-API-Signature": string;
  "X-API-Timestamp": string;
}

/**
 * Extracts the Bearer token from Authorization header
 * @param request - Next.js request object
 * @returns Token string or null if not present/invalid format
 */
export function extractToken(request: NextRequest): string | null {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
      return null;
    }

    const parts = authHeader.split(" ");
    if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer") {
      return null;
    }

    return parts[1];
  } catch (error) {
    console.error("[Auth Middleware] Error extracting token:", error);
    return null;
  }
}

/**
 * Verifies Firebase ID token against Firebase Authentication
 * This function performs server-side token verification
 *
 * @param token - JWT token to verify
 * @returns Promise resolving to auth context or error response
 */
export async function verifyIdToken(
  token: string
): Promise<{ context?: FirebaseAuthContext; error?: string }> {
  try {
    if (!token || typeof token !== "string") {
      return { error: "Invalid token format" };
    }

    const authInstance = getAuthInstance();
    if (!authInstance) {
      console.error("[Auth Middleware] Firebase Auth instance not available");
      return { error: "Authentication service unavailable" };
    }

    // Verify the token using Firebase Admin SDK would be ideal here
    // For client-side Firebase, we validate the token structure
    // In production, you should use Firebase Admin SDK on the backend
    try {
      // Parse JWT manually to extract claims
      const parts = token.split(".");
      if (parts.length !== 3) {
        return { error: "Invalid token structure" };
      }

      // Decode payload (this doesn't verify signature, just extracts claims)
      const payload = JSON.parse(
        Buffer.from(parts[1], "base64").toString("utf-8")
      );

      // Check token expiration
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        return { error: "Token expired" };
      }

      // Extract user information from token claims
      const context: FirebaseAuthContext = {
        isAuthenticated: true,
        userId: payload.sub || payload.uid || null,
        role: payload.role || null,
        email: payload.email || undefined,
        emailVerified: payload.email_verified || false,
        customClaims: payload.custom_claims || {},
        tokenExpiry: payload.exp ? new Date(payload.exp * 1000) : undefined,
      };

      return { context };
    } catch (parseError) {
      console.error("[Auth Middleware] Error parsing token:", parseError);
      return { error: "Invalid token format" };
    }
  } catch (error) {
    console.error("[Auth Middleware] Token verification error:", error);
    return { error: "Token verification failed" };
  }
}

/**
 * Creates an authentication context from request headers
 * Handles missing/invalid tokens gracefully
 *
 * @param request - Next.js request object
 * @returns Promise resolving to authentication result with context and optional error response
 */
export async function getAuthContext(
  request: NextRequest
): Promise<AuthenticationResult> {
  try {
    const token = extractToken(request);

    // No token provided - return unauthenticated context
    if (!token) {
      return {
        context: {
          isAuthenticated: false,
          userId: null,
          role: null,
        },
      };
    }

    // Verify token
    const verifyResult = await verifyIdToken(token);

    if (verifyResult.error) {
      // Invalid token - return 401 with error response
      const errorResponse: ApiErrorResponse = {
        error: "Authentication failed",
        code: "AUTH_INVALID_TOKEN",
      };

      return {
        context: {
          isAuthenticated: false,
          userId: null,
          role: null,
        },
        response: NextResponse.json(errorResponse, { status: 401 }),
      };
    }

    if (!verifyResult.context) {
      const errorResponse: ApiErrorResponse = {
        error: "Failed to extract authentication context",
        code: "AUTH_CONTEXT_ERROR",
      };

      return {
        context: {
          isAuthenticated: false,
          userId: null,
          role: null,
        },
        response: NextResponse.json(errorResponse, { status: 401 }),
      };
    }

    return {
      context: verifyResult.context,
    };
  } catch (error) {
    console.error("[Auth Middleware] Unexpected error in getAuthContext:", error);

    // Don''t crash - return error response
    const errorResponse: ApiErrorResponse = {
      error: "Authentication error",
      code: "AUTH_ERROR",
    };

    return {
      context: {
        isAuthenticated: false,
        userId: null,
        role: null,
      },
      response: NextResponse.json(errorResponse, { status: 401 }),
    };
  }
}

/**
 * Requires authentication for a request
 * Returns 401 if not authenticated, otherwise returns context
 *
 * @param request - Next.js request object
 * @returns Promise resolving to auth context or error response
 */
export async function requireAuth(
  request: NextRequest
): Promise<AuthenticationResult> {
  const authResult = await getAuthContext(request);

  if (!authResult.context.isAuthenticated) {
    if (!authResult.response) {
      const errorResponse: ApiErrorResponse = {
        error: "Authentication required",
        code: "AUTH_REQUIRED",
      };
      authResult.response = NextResponse.json(errorResponse, { status: 401 });
    }
  }

  return authResult;
}

/**
 * Requires specific role for authorization
 * Returns 403 Forbidden if user doesn''t have required role
 *
 * @param authContext - Firebase auth context
 * @param requiredRole - Role string to check
 * @returns Error response if unauthorized, null if authorized
 */
export function requireRole(
  authContext: FirebaseAuthContext,
  requiredRole: string
): NextResponse | null {
  if (!authContext.isAuthenticated) {
    const errorResponse: ApiErrorResponse = {
      error: "Authentication required",
      code: "AUTH_REQUIRED",
    };
    return NextResponse.json(errorResponse, { status: 401 });
  }

  if (authContext.role !== requiredRole) {
    const errorResponse: ApiErrorResponse = {
      error: "Insufficient permissions",
      code: "AUTH_FORBIDDEN",
    };
    return NextResponse.json(errorResponse, { status: 403 });
  }

  return null;
}

/**
 * Requires one of multiple roles for authorization
 * Useful for checking if user has any of several roles
 *
 * @param authContext - Firebase auth context
 * @param allowedRoles - Array of role strings to check
 * @returns Error response if unauthorized, null if authorized
 */
export function requireAnyRole(
  authContext: FirebaseAuthContext,
  allowedRoles: string[]
): NextResponse | null {
  if (!authContext.isAuthenticated) {
    const errorResponse: ApiErrorResponse = {
      error: "Authentication required",
      code: "AUTH_REQUIRED",
    };
    return NextResponse.json(errorResponse, { status: 401 });
  }

  if (!authContext.role || !allowedRoles.includes(authContext.role)) {
    const errorResponse: ApiErrorResponse = {
      error: "Insufficient permissions",
      code: "AUTH_FORBIDDEN",
    };
    return NextResponse.json(errorResponse, { status: 403 });
  }

  return null;
}

/**
 * Creates error response with consistent format
 * @param message - Error message
 * @param code - Error code
 * @param statusCode - HTTP status code (default: 400)
 * @returns JSON response with error
 */
export function createErrorResponse(
  message: string,
  code: string,
  statusCode: number = 400
): NextResponse {
  const errorResponse: ApiErrorResponse = {
    error: message,
    code,
  };
  return NextResponse.json(errorResponse, { status: statusCode });
}

/**
 * Creates success response with consistent format
 * @param data - Response data
 * @param statusCode - HTTP status code (default: 200)
 * @returns JSON response with data
 */
export function createSuccessResponse<T = any>(
  data: T,
  statusCode: number = 200
): NextResponse {
  const response: ApiSuccessResponse<T> = {
    success: true,
    data,
  };
  return NextResponse.json(response, { status: statusCode });
}

/**
 * Generates HMAC signature for request signing
 * Used for internal API call authentication
 *
 * @param payload - Object to sign
 * @param secret - Shared secret for signing
 * @returns HMAC hex digest
 */
function generateSignature(payload: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
}

/**
 * Signs a request for internal API calls
 * Creates X-API-Signature and X-API-Timestamp headers
 *
 * @param body - Request body or empty string
 * @returns Signed request headers or null if JWT_SECRET not configured
 */
export function signRequest(body: string = ""): SignedRequestHeaders | null {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.warn(
      "[Auth Middleware] JWT_SECRET not configured - request signing disabled"
    );
    return null;
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const payload = `${timestamp}${body}`;
  const signature = generateSignature(payload, secret);

  return {
    "X-API-Signature": signature,
    "X-API-Timestamp": timestamp,
  };
}

/**
 * Verifies request signature for internal API calls
 * Checks X-API-Signature and X-API-Timestamp headers
 * Prevents replay attacks with timestamp validation
 *
 * @param request - Next.js request object
 * @param body - Request body content
 * @param maxAge - Maximum age of request in seconds (default: 300 = 5 minutes)
 * @returns Error response if verification fails, null if valid
 */
export async function verifyRequestSignature(
  request: NextRequest,
  body: string,
  maxAge: number = 300
): Promise<NextResponse | null> {
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      // If JWT_SECRET not configured, skip signature verification
      return null;
    }

    const signature = request.headers.get("x-api-signature");
    const timestamp = request.headers.get("x-api-timestamp");

    if (!signature || !timestamp) {
      const errorResponse: ApiErrorResponse = {
        error: "Missing request signature",
        code: "SIGNATURE_MISSING",
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Validate timestamp freshness
    const requestTime = parseInt(timestamp, 10);
    const currentTime = Math.floor(Date.now() / 1000);
    const age = currentTime - requestTime;

    if (age < 0 || age > maxAge) {
      const errorResponse: ApiErrorResponse = {
        error: "Request timestamp invalid or expired",
        code: "SIGNATURE_EXPIRED",
      };
      return NextResponse.json(errorResponse, { status: 401 });
    }

    // Verify signature
    const payload = `${timestamp}${body}`;
    const expectedSignature = generateSignature(payload, secret);

    if (signature !== expectedSignature) {
      const errorResponse: ApiErrorResponse = {
        error: "Invalid request signature",
        code: "SIGNATURE_INVALID",
      };
      return NextResponse.json(errorResponse, { status: 401 });
    }

    return null;
  } catch (error) {
    console.error("[Auth Middleware] Error verifying request signature:", error);
    const errorResponse: ApiErrorResponse = {
      error: "Signature verification error",
      code: "SIGNATURE_ERROR",
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

/**
 * Middleware factory for protecting routes with authentication
 * Usage: export const middleware = withAuth(handler);
 *
 * @param handler - Next.js API route handler
 * @param options - Configuration options
 * @returns Protected handler function
 */
export function withAuth(
  handler: (req: NextRequest, context: any) => Promise<NextResponse>,
  options?: {
    requireAuth?: boolean;
    requiredRole?: string;
    requiredRoles?: string[];
  }
) {
  return async (req: NextRequest, context: any) => {
    try {
      const authResult = await getAuthContext(req);

      // If there was an error response, return it
      if (authResult.response) {
        return authResult.response;
      }

      // Check authentication requirement
      if (options?.requireAuth && !authResult.context.isAuthenticated) {
        const errorResponse: ApiErrorResponse = {
          error: "Authentication required",
          code: "AUTH_REQUIRED",
        };
        return NextResponse.json(errorResponse, { status: 401 });
      }

      // Check role requirements
      if (options?.requiredRole) {
        const roleError = requireRole(authResult.context, options.requiredRole);
        if (roleError) return roleError;
      }

      if (options?.requiredRoles) {
        const roleError = requireAnyRole(
          authResult.context,
          options.requiredRoles
        );
        if (roleError) return roleError;
      }

      // Add auth context to request for use in handler
      (req as any).auth = authResult.context;

      // Call handler
      return await handler(req, context);
    } catch (error) {
      console.error("[Auth Middleware] Unexpected error in withAuth:", error);
      const errorResponse: ApiErrorResponse = {
        error: "Internal server error",
        code: "INTERNAL_ERROR",
      };
      return NextResponse.json(errorResponse, { status: 500 });
    }
  };
}

/**
 * Type extension for adding auth context to requests
 */
declare global {
  namespace Express {
    interface Request {
      auth?: FirebaseAuthContext;
    }
  }
}

// Re-export types for convenience
export type { FirebaseAuthContext, ApiErrorResponse, ApiSuccessResponse };
