# API Security Documentation

## Overview

This document outlines the security enhancements implemented in Phase 2 of the Talimi tutor application. These enhancements are designed to protect against common vulnerabilities and provide a secure foundation for API interactions.

### Phase 2 Security Enhancements

- **Rate Limiting**: Multi-tier rate limiting to prevent abuse and ensure fair resource allocation
- **Input Validation**: Comprehensive validation of all user inputs to prevent injection attacks
- **Security Headers**: HTTP security headers to mitigate various client-side attacks
- **CORS Protection**: Controlled cross-origin resource sharing to prevent unauthorized domain access
- **Request Signing**: Optional internal API request signing for enhanced security

### Non-Breaking Changes Strategy

All Phase 2 security features are implemented as non-breaking changes:
- Existing API endpoints continue to function without modification
- Rate limits are set at reasonable thresholds to accommodate normal usage patterns
- Security headers are added without disrupting functionality
- Features can be toggled via environment variables for gradual rollout

### Zero Downtime Deployment

- Security middleware is additive; no existing functionality is removed
- Rate limits are configured conservatively to allow normal traffic
- CORS can be toggled via \NEXT_PUBLIC_CORS_ENABLED\ environment variable
- Allows safe, gradual rollout to production without service interruption

---

## Rate Limiting

Rate limiting protects the API from abuse and ensures fair resource distribution. Different endpoints are grouped into tiers with specific request limits.

### Rate Limiting Tiers

| Tier | Limit | Window | Use Case |
|------|-------|--------|----------|
| **PUBLIC** | 200 requests | 1 minute | Public data retrieval |
| **SEARCH** | 100 requests | 1 minute | Search operations |
| **AUTH** | 10 requests | 1 minute | Authenticated operations |
| **EMAIL** | 5 requests | 1 minute | Email-based operations |
| **FORM** | 3 requests | 10 minutes | Form submissions |

### Endpoint Rate Limit Assignments

| Endpoint | Tier | Use | Identity |
|----------|------|-----|----------|
| \GET /api/tutors\ | SEARCH | Tutor search and filtering | IP address |
| \POST /api/send-application-confirmation\ | EMAIL | Email notifications | User ID (auth required) |
| \GET /api/health\ | PUBLIC | Health checks | IP address |
| Other authenticated endpoints | AUTH | General authenticated API calls | User ID |

### Rate Limit Headers

Responses include rate limit information in HTTP headers:

\\\
X-RateLimit-Limit: 100          # Total requests allowed in window
X-RateLimit-Remaining: 45       # Remaining requests in current window
X-RateLimit-Reset: 1609459200   # Unix timestamp when limit resets
\\\

### Handling Rate Limit Responses

**Status Code 429 (Too Many Requests)**

When rate limited, the API returns a 429 status code:

\\\json
{
  "error": "Rate limit exceeded",
  "message": "You have exceeded the rate limit. Please try again later.",
  "retryAfter": 45
}
\\\

**Client Implementation**:

\\\	ypescript
// Example: Handling rate limit with retry logic
async function makeApiRequest(url: string, retries = 3, delay = 1000) {
  try {
    const response = await fetch(url);
    
    if (response.status === 429) {
      const retryAfter = response.headers.get('X-RateLimit-Reset');
      const now = Math.floor(Date.now() / 1000);
      const waitTime = Math.max((parseInt(retryAfter) - now) * 1000, delay);
      
      if (retries > 0) {
        await new Promise(resolve => setTimeout(resolve, waitTime));
        return makeApiRequest(url, retries - 1, delay);
      } else {
        throw new Error('Rate limit exceeded, max retries reached');
      }
    }
    
    return response;
  } catch (error) {
    console.error('Request failed:', error);
    throw error;
  }
}
\\\

---

## Input Validation

All API inputs are validated to prevent injection attacks, data corruption, and service abuse.

### /api/tutors - Search Validation

**Query Parameters**:

| Parameter | Type | Constraints | Example |
|-----------|------|-------------|---------|
| \search\ | string | Max 100 characters | \search=mathematics\ |
| \page\ | integer | Min 1, max 1000 | \page=1\ |
| \limit\ | integer | Max 100 items per page | \limit=20\ |
| \minPrice\ | number | Must be positive | \minPrice=20\ |
| \maxPrice\ | number | Must be positive, >= minPrice | \maxPrice=100\ |

**Validation Rules**:

- **Search term**: 0-100 characters, alphanumeric + spaces allowed
- **Page size**: 1-100 items, defaults to 20
- **Price range**: Must be positive numbers, maxPrice  minPrice
- **Invalid input response**: 400 Bad Request

**Example Validation Error**:

\\\json
{
  "error": "Validation error",
  "details": [
    {
      "field": "search",
      "message": "Search term must be 100 characters or fewer"
    }
  ]
}
\\\

### /api/send-application-confirmation - Validation

**Request Body**:

| Field | Type | Constraints | Example |
|-------|------|-------------|---------|
| \email\ | string | RFC 5322 format, max 254 chars | \user@example.com\ |
| \
ame\ | string | 1-100 characters, no special chars | \John Doe\ |
| \message\ | string | 0-1000 characters | \I'm interested in tutoring\ |

**Validation Rules**:

- **Email**: Valid RFC 5322 format, maximum 254 characters (per RFC 5321)
- **Name**: 1-100 characters, letters, numbers, spaces, hyphens, and apostrophes only
- **Message**: 0-1000 characters, optional
- **Rate limit**: 5 requests per minute per authenticated user
- **Authentication**: Required (401 if not authenticated)

**Example Valid Request**:

\\\ash
curl -X POST https://api.talimi.com/api/send-application-confirmation \
  -H "Authorization: Bearer {idToken}" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@example.com",
    "name": "Jane Smith",
    "message": "I would like to apply for your tutoring services"
  }'
\\\

**Validation Error Response**:

\\\json
{
  "error": "Validation error",
  "details": [
    {
      "field": "email",
      "message": "Invalid email format"
    },
    {
      "field": "name",
      "message": "Name must be 1-100 characters with no special characters"
    }
  ]
}
\\\

---

## Security Headers

The following HTTP security headers are added to all API responses to provide defense-in-depth against various attack vectors.

### Headers Added

| Header | Value | Purpose |
|--------|-------|---------|
| \X-Content-Type-Options\ | \
osniff\ | Prevent MIME type sniffing attacks |
| \X-Frame-Options\ | \DENY\ | Prevent clickjacking attacks |
| \X-XSS-Protection\ | \1; mode=block\ | Enable browser XSS protection |
| \Strict-Transport-Security\ | \max-age=31536000; includeSubDomains\ | Force HTTPS connections |
| \Referrer-Policy\ | \strict-origin-when-cross-origin\ | Control referrer information |
| \Content-Security-Policy\ | Varies by endpoint | Restrict resource loading |

### Header Details

**X-Content-Type-Options: nosniff**
- Prevents browsers from MIME-sniffing responses
- Forces browser to trust the Content-Type header
- Protects against attacks that exploit MIME type confusion

**X-Frame-Options: DENY**
- Prevents the page from being embedded in frames/iframes
- Protects against clickjacking attacks
- Set to DENY for API endpoints (no framing needed)

**X-XSS-Protection: 1; mode=block**
- Enables XSS filter in legacy browsers
- Blocks page if XSS attack is detected
- Modern browsers ignore this in favor of CSP

**Strict-Transport-Security (HSTS)**
- Enforces HTTPS connections for 1 year (31536000 seconds)
- Applies to all subdomains (\includeSubDomains\)
- Prevents downgrade attacks and man-in-the-middle

**Referrer-Policy: strict-origin-when-cross-origin**
- Sends referrer only to same-origin requests
- For cross-origin requests, sends only the origin
- Protects user privacy and prevents information leakage

**Content-Security-Policy (CSP)**
- Restricts which resources can be loaded
- Prevents inline scripts and styles
- Reduces impact of XSS vulnerabilities

### Implementation

Headers are automatically added via the \security-headers.ts\ middleware:

\\\	ypescript
// Automatically applied to all responses
export function applySecurityHeaders(headers: Headers): Headers {
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-XSS-Protection', '1; mode=block');
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return headers;
}
\\\

---

## CORS Policy

CORS (Cross-Origin Resource Sharing) is disabled by default for security. Enable only when necessary.

### Default Behavior

- **Same-origin only**: Only requests from the same domain are allowed
- **Other origins**: Rejected unless explicitly enabled
- **No credentials**: Cookies not sent cross-origin by default

### Enabling CORS

Set environment variable in \.env.local\:

\\\ash
NEXT_PUBLIC_CORS_ENABLED=true
ALLOWED_ORIGINS=https://example.com,https://app.example.com
\\\

### Configuration

**NEXT_PUBLIC_CORS_ENABLED**
- \	rue\: Enable CORS (default: \alse\)
- \alse\: Disable CORS, same-origin only

**ALLOWED_ORIGINS**
- Comma-separated list of allowed domains
- Example: \https://example.com,https://app.example.com\
- Wildcard not supported for security reasons

### CORS Response Headers

When CORS is enabled, responses include:

\\\
Access-Control-Allow-Origin: https://example.com
Access-Control-Allow-Methods: GET, POST, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Max-Age: 86400
\\\

### Preflight Requests

For complex requests (POST, custom headers), browsers send an OPTIONS preflight:

\\\
OPTIONS /api/tutors
Origin: https://example.com
Access-Control-Request-Method: POST
Access-Control-Request-Headers: Content-Type
\\\

Response:
\\\
Access-Control-Allow-Origin: https://example.com
Access-Control-Allow-Methods: POST
Access-Control-Allow-Headers: Content-Type
Access-Control-Max-Age: 86400
\\\

---

## Error Codes

The API uses standard HTTP status codes to indicate request success or failure.

### Error Code Reference

| Code | Status | Description | Example |
|------|--------|-------------|---------|
| **400** | Bad Request | Invalid input or malformed request | Missing required field, invalid email |
| **401** | Unauthorized | Missing or invalid authentication | No token provided, expired token |
| **403** | Forbidden | Valid auth but insufficient permissions | User lacks required role |
| **429** | Too Many Requests | Rate limit exceeded | Exceeded request quota |
| **503** | Service Unavailable | Server temporarily unavailable | Database connection failed |

### 400 Bad Request

Returned when the request is invalid (missing fields, wrong data types, etc.)

\\\json
{
  "error": "Bad request",
  "message": "Invalid input parameters",
  "details": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
\\\

### 401 Unauthorized

Returned when authentication is required but not provided or is invalid

\\\json
{
  "error": "Unauthorized",
  "message": "Authentication required. Provide a valid Bearer token in the Authorization header."
}
\\\

### 403 Forbidden

Returned when the user is authenticated but lacks permission to access the resource

\\\json
{
  "error": "Forbidden",
  "message": "You do not have permission to access this resource"
}
\\\

### 429 Rate Limited

Returned when the request rate limit is exceeded

\\\json
{
  "error": "Rate limit exceeded",
  "message": "You have exceeded the rate limit. Please try again later.",
  "retryAfter": 45
}
\\\

### 503 Service Unavailable

Returned when the service is temporarily unavailable

\\\json
{
  "error": "Service unavailable",
  "message": "The service is temporarily unavailable. Please try again later."
}
\\\

---

## Additional Resources

- [Rate Limiting Configuration](./rate-limit-config.ts)
- [Authentication Documentation](./AUTHENTICATION.md)
- [OWASP API Security](https://owasp.org/www-project-api-security/)
- [RFC 5322 - Internet Message Format](https://tools.ietf.org/html/rfc5322)
