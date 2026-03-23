# Authentication Documentation

## Overview

The Talimi application uses Firebase Authentication to secure API endpoints and manage user identity. This document explains how authentication works, how to authenticate API requests, and best practices for secure implementation.

### Firebase Authentication Integration

Firebase provides a robust, scalable authentication infrastructure with support for multiple authentication methods:
- Email/password authentication
- Social sign-in (Google, Facebook, etc.)
- Phone authentication
- Custom tokens

Our API uses Firebase ID tokens as Bearer tokens to validate authenticated requests.

### Authentication Requirements

**When Authentication is Required:**
- Endpoints that modify user data
- Endpoints that access personal information
- Endpoints with rate limiting per user

**When Authentication is Optional:**
- Public data endpoints (e.g., tutor search)
- Health check endpoints
- Endpoints that gracefully degrade without auth

### How to Authenticate API Requests

All authenticated requests must include a valid Firebase ID token in the Authorization header:

\\\
Authorization: Bearer {idToken}
\\\

The ID token is obtained from the Firebase client SDK and must be included with every request to protected endpoints.

---

## Authentication Methods

### Bearer Token (Firebase ID Token)

The primary authentication method for API requests.

**Characteristics:**
- JWT format token from Firebase
- Contains user ID, email, and custom claims
- Automatically validated by middleware
- Expires after 1 hour (Firebase default)
- User ID extracted from \sub\ claim

**Token Structure:**

\\\
Header: {
  "alg": "RS256",
  "kid": "...",
  "typ": "JWT"
}

Payload: {
  "iss": "https://securetoken.google.com/{project-id}",
  "aud": "{project-id}",
  "auth_time": 1609459200,
  "user_id": "user123abc",
  "sub": "user123abc",
  "iat": 1609459200,
  "exp": 1609462800,
  "firebase": {
    "identities": {
      "email": ["user@example.com"]
    },
    "sign_in_provider": "password"
  },
  "email": "user@example.com",
  "email_verified": true
}

Signature: [cryptographic signature]
\\\

### Internal API Signing (Optional)

For server-to-server communication, an optional request signing mechanism can be enabled.

**When to Use:**
- Backend services calling Talimi API
- Internal scheduled tasks
- Microservice communication

**Setup:**

\\\ash
# Generate a JWT_SECRET
openssl rand -base64 32

# Set in environment
JWT_SECRET=your_base64_encoded_secret
\\\

**Implementation:**

\\\	ypescript
// Sign request on backend
import crypto from 'crypto';

function signRequest(path: string, body: any = {}) {
  const secret = process.env.JWT_SECRET!;
  const payload = {
    path,
    body: JSON.stringify(body),
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 300 // 5 minutes
  };
  
  const header = Buffer.from(JSON.stringify({ alg: 'HS256' })).toString('base64url');
  const payload_b64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(\\.\\)
    .digest('base64url');
  
  return \\.\.\\;
}
\\\

### Anonymous Access

Some endpoints allow anonymous (unauthenticated) access:

\\\
GET /api/tutors - No Authorization header required
\\\

Anonymous users are rate-limited by IP address rather than user ID.

---

## Request Format

### Authorization Header

All authenticated requests must include the Authorization header:

\\\
Authorization: Bearer {idToken}
\\\

**Components:**
- \Bearer\: Fixed authentication scheme
- \{idToken}\: Firebase ID token obtained from client SDK

### Getting Firebase ID Token (Client-Side)

**React/Next.js Example:**

\\\	ypescript
import { getAuth } from 'firebase/auth';

async function getIdToken() {
  const auth = getAuth();
  const user = auth.currentUser;
  
  if (!user) {
    throw new Error('User not authenticated');
  }
  
  // Get fresh ID token
  const idToken = await user.getIdToken(true);
  return idToken;
}
\\\

**Using with Fetch API:**

\\\	ypescript
async function makeAuthenticatedRequest(url: string, options: RequestInit = {}) {
  const idToken = await getIdToken();
  
  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': \Bearer \\,
      'Content-Type': 'application/json'
    }
  });
  
  return response;
}

// Usage
const response = await makeAuthenticatedRequest(
  'https://api.talimi.com/api/send-application-confirmation',
  {
    method: 'POST',
    body: JSON.stringify({
      email: 'student@example.com',
      name: 'Jane Smith',
      message: 'I would like to apply'
    })
  }
);
\\\

### cURL Examples

**Public Endpoint (No Auth):**

\\\ash
# Search tutors (no authentication required)
curl -X GET 'https://api.talimi.com/api/tutors?search=mathematics&limit=10'
\\\

**Authenticated Endpoint:**

\\\ash
# Send application confirmation (authentication required)
curl -X POST https://api.talimi.com/api/send-application-confirmation \
  -H "Authorization: Bearer eyJhbGciOiJSUzI1NiIsImtpZCI6IiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@example.com",
    "name": "Jane Smith",
    "message": "I would like to apply for your tutoring services"
  }'
\\\

### Fetch API Examples

**JavaScript/TypeScript:**

\\\	ypescript
// Import Firebase auth
import { getAuth } from 'firebase/auth';

// Make authenticated API call
async function submitApplication() {
  const auth = getAuth();
  const user = auth.currentUser;
  
  if (!user) {
    alert('Please log in first');
    return;
  }
  
  const idToken = await user.getIdToken();
  
  const response = await fetch(
    'https://api.talimi.com/api/send-application-confirmation',
    {
      method: 'POST',
      headers: {
        'Authorization': \Bearer \\,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'student@example.com',
        name: 'Jane Smith',
        message: 'I am interested in your tutoring services'
      })
    }
  );
  
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Authentication failed');
    } else if (response.status === 429) {
      throw new Error('Rate limit exceeded');
    } else {
      throw new Error('Request failed');
    }
  }
  
  return response.json();
}
\\\

---

## Authentication Context

The middleware extracts authentication information from the Firebase ID token and provides it to endpoint handlers.

### User ID Extraction

The user ID is extracted from the \sub\ (subject) claim of the ID token:

\\\	ypescript
// Middleware automatically extracts user context
export interface AuthContext {
  userId: string;           // Firebase user ID
  email: string;            // User email address
  emailVerified: boolean;   // Email verification status
  roles: string[];          // User roles (if set)
}
\\\

**Usage in Endpoints:**

\\\	ypescript
// In an API endpoint handler
export async function POST(request: NextRequest, { auth }: { auth?: AuthContext }) {
  if (!auth) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }
  
  const userId = auth.userId;
  const email = auth.email;
  
  // Use user context to scope operations
  // Example: Rate limit per user ID
  const rateLimitKey = \email_\\;
  
  // ... rest of endpoint logic
}
\\\

### Role Extraction and Validation

User roles can be set as custom claims in Firebase:

\\\	ypescript
// Roles are extracted from Firebase custom claims
const roles: string[] = (auth?.roles || []);

// Check if user has required role
function hasRole(requiredRole: string): boolean {
  return roles.includes(requiredRole);
}

// Example: Admin-only endpoint
export async function POST(request: NextRequest, { auth }: { auth?: AuthContext }) {
  if (!auth || !hasRole('admin')) {
    return NextResponse.json(
      { error: 'Forbidden - Admin access required' },
      { status: 403 }
    );
  }
  
  // ... admin operation
}
\\\

**Supported Roles:**

| Role | Purpose | Permissions |
|------|---------|-------------|
| **admin** | System administrator | Full access to all endpoints |
| **tutor** | Tutor account | Manage own profile, view applications |
| **student** | Student account | Search tutors, submit applications |
| **moderator** | Content moderator | Review content, moderate interactions |

### Email Extraction

Email address is available from the authentication context:

\\\	ypescript
const userEmail = auth?.email;

// Use for notifications, confirmations, etc.
if (auth?.email) {
  await sendConfirmationEmail(auth.email, confirmationData);
}
\\\

---

## Endpoints Authentication Status

### /api/tutors

**Authentication:** Optional
**Rate Limit Tier:** SEARCH (100 req/min by IP)
**Description:** Search and filter available tutors

**Request:**

\\\ash
GET /api/tutors?search=mathematics&minPrice=20&maxPrice=100&limit=20
\\\

**Response:**

\\\json
{
  "tutors": [
    {
      "id": "tutor123",
      "name": "John Smith",
      "expertise": ["Mathematics", "Physics"],
      "pricePerHour": 50,
      "rating": 4.8
    }
  ],
  "total": 45,
  "page": 1
}
\\\

**Notes:**
- Anonymous access allowed
- No Authorization header required
- Rate limited by IP address
- Returns public tutor information only

### /api/send-application-confirmation

**Authentication:** Required
**Rate Limit Tier:** EMAIL (5 req/min by user)
**Description:** Send application confirmation email

**Request:**

\\\ash
POST /api/send-application-confirmation
Authorization: Bearer {idToken}
Content-Type: application/json

{
  "email": "student@example.com",
  "name": "Jane Smith",
  "message": "I would like to apply for tutoring"
}
\\\

**Response:**

\\\json
{
  "success": true,
  "message": "Email sent successfully"
}
\\\

**Error Responses:**

\\\json
// 401 - No authentication provided
{
  "error": "Unauthorized",
  "message": "Authentication required"
}

// 429 - Rate limit exceeded
{
  "error": "Rate limit exceeded",
  "message": "Too many requests. Try again in 60 seconds"
}

// 400 - Invalid input
{
  "error": "Bad request",
  "message": "Invalid input",
  "details": [{"field": "email", "message": "Invalid email format"}]
}
\\\

**Notes:**
- Authentication required (401 if missing)
- Rate limited per authenticated user
- Returns 429 if rate limit exceeded
- Email validation is strict (RFC 5322)

---

## Role-Based Access Control (RBAC)

Role-based access control allows different users to have different permissions based on their assigned roles.

### Supported Roles

| Role | Description | Example Permissions |
|------|-------------|-------------------|
| **admin** | System administrator | Access all endpoints, manage users, view analytics |
| **tutor** | Tutor profile | Manage own profile, view student applications, respond to inquiries |
| **student** | Student profile | Search tutors, submit applications, view own bookings |
| **moderator** | Content moderator | Review reported content, flag inappropriate profiles |

### Setting Roles in Firebase

Roles are stored as custom claims in Firebase Authentication:

\\\	ypescript
// Set via Firebase Admin SDK (backend only)
import admin from 'firebase-admin';

async function setUserRole(uid: string, role: string) {
  await admin.auth().setCustomUserClaims(uid, { role });
}

// Example usage
await setUserRole('user123', 'tutor');
\\\

**In Firebase Custom Claims:**

\\\json
{
  "role": "tutor"
}
\\\

### Checking Roles in Middleware

Roles are automatically extracted and available in request handlers:

\\\	ypescript
// Type definition
export interface AuthContext {
  userId: string;
  email: string;
  emailVerified: boolean;
  roles: string[];
}

// Usage in endpoint
export async function POST(
  request: NextRequest,
  { auth }: { auth?: AuthContext }
) {
  // Check if user has required role
  if (!auth?.roles.includes('tutor')) {
    return NextResponse.json(
      { error: 'Forbidden' },
      { status: 403 }
    );
  }
  
  // User is a tutor, proceed with tutor-specific operation
  // ...
}
\\\

### Role Hierarchy Example

\\\	ypescript
function hasPermission(roles: string[], requiredRole: string): boolean {
  // Admin has all permissions
  if (roles.includes('admin')) {
    return true;
  }
  
  // Role-specific checks
  const permissions: Record<string, string[]> = {
    'tutor': ['read:applications', 'update:profile'],
    'student': ['read:tutors', 'create:application'],
    'moderator': ['read:reports', 'update:moderation']
  };
  
  return roles.some(role => permissions[role]?.includes(requiredRole));
}

// Usage
if (hasPermission(auth.roles, 'read:applications')) {
  // User can read applications
}
\\\

---

## Error Handling

### 401 Unauthorized

Returned when authentication is required but not provided or is invalid.

**Causes:**
- No Authorization header provided
- Invalid or malformed token
- Expired token
- Token from different Firebase project

**Response:**

\\\json
{
  "error": "Unauthorized",
  "message": "Authentication required. Provide a valid Bearer token in the Authorization header."
}
\\\

**Client Handling:**

\\\	ypescript
async function makeAuthenticatedRequest(url: string) {
  try {
    const response = await fetch(url, {
      headers: {
        'Authorization': \Bearer \\
      }
    });
    
    if (response.status === 401) {
      // Re-authenticate
      await signInUser();
      return makeAuthenticatedRequest(url);
    }
    
    return response;
  } catch (error) {
    console.error('Request failed:', error);
  }
}
\\\

### 403 Forbidden

Returned when user is authenticated but lacks permission to access the resource.

**Causes:**
- User lacks required role
- User attempting to access another user's data
- Feature not available in user's region/plan

**Response:**

\\\json
{
  "error": "Forbidden",
  "message": "You do not have permission to access this resource. Admin access required."
}
\\\

### Refreshing Expired Tokens

Firebase handles token refresh automatically in the client SDK, but manual refresh may be needed:

\\\	ypescript
import { getAuth } from 'firebase/auth';

async function refreshToken() {
  const auth = getAuth();
  const user = auth.currentUser;
  
  if (!user) {
    throw new Error('No user logged in');
  }
  
  // Force token refresh
  const newToken = await user.getIdToken(true);
  return newToken;
}

// Use in request interceptor
async function makeAuthenticatedRequest(url: string, options: RequestInit = {}) {
  let idToken = await getIdToken();
  
  let response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': \Bearer \\
    }
  });
  
  // If token expired, refresh and retry
  if (response.status === 401) {
    idToken = await refreshToken();
    response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        'Authorization': \Bearer \\
      }
    });
  }
  
  return response;
}
\\\

### Authentication Failure Response

**Generic 401 Response:**

\\\json
{
  "error": "Unauthorized",
  "message": "Invalid or expired authentication token"
}
\\\

**Client Should:**
1. Check if user is logged in
2. If not logged in, redirect to login page
3. If logged in, try refreshing the token
4. If refresh fails, force re-login

\\\	ypescript
// Handle 401 error
if (response.status === 401) {
  const auth = getAuth();
  
  if (!auth.currentUser) {
    // Not logged in, redirect to login
    window.location.href = '/login';
  } else {
    // Logged in but token invalid
    try {
      await auth.currentUser.getIdToken(true);
      // Retry request with refreshed token
    } catch {
      // Force re-login
      await auth.signOut();
      window.location.href = '/login';
    }
  }
}
\\\

---

## Best Practices

### 1. Always Validate Tokens Server-Side

**Do:**
\\\	ypescript
// Validate token on every protected request
export async function verifyAuth(request: NextRequest): Promise<AuthContext | null> {
  const authHeader = request.headers.get('Authorization');
  
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }
  
  const token = authHeader.slice(7);
  const decodedToken = await admin.auth().verifyIdToken(token);
  
  return {
    userId: decodedToken.uid,
    email: decodedToken.email || '',
    emailVerified: decodedToken.email_verified || false,
    roles: decodedToken.role ? [decodedToken.role] : []
  };
}
\\\

**Don't:**
\\\	ypescript
// Don't trust tokens without verification
const token = authHeader.split(' ')[1];
const payload = JSON.parse(atob(token.split('.')[1])); //  UNSAFE
\\\

### 2. Never Expose Secrets in Client Code

**Do:**
\\\	ypescript
// Keep secrets in environment variables
const JWT_SECRET = process.env.JWT_SECRET; // Server-side only
\\\

**Don't:**
\\\	ypescript
//  Never hardcode secrets
const JWT_SECRET = 'super-secret-key-12345';

//  Never expose in client-side code
const firebaseConfig = {
  apiKey: 'AIzaSyDknK...' // May be safe for public projects
};
\\\

### 3. Use HTTPS in Production

**Do:**
\\\ash
# Production environment
https://api.talimi.com/api/tutors

# Set secure headers
Strict-Transport-Security: max-age=31536000
\\\

**Don't:**
\\\ash
#  Never use HTTP
http://api.talimi.com/api/tutors
\\\

### 4. Implement Token Refresh Logic

**Do:**
\\\	ypescript
// Proactively refresh tokens
async function makeAuthenticatedRequest(url: string) {
  const auth = getAuth();
  
  if (auth.currentUser) {
    // Get fresh token (Firebase auto-refreshes if expired)
    const token = await auth.currentUser.getIdToken(true);
    
    return fetch(url, {
      headers: {
        'Authorization': \Bearer \\
      }
    });
  }
}
\\\

### 5. Log Authentication Events

**Do:**
\\\	ypescript
// Log auth events for security monitoring
function logAuthEvent(event: string, userId: string, details: any) {
  console.log({
    timestamp: new Date().toISOString(),
    event,
    userId,
    details
  });
}

// In middleware
if (auth) {
  logAuthEvent('token_verified', auth.userId, {
    email: auth.email,
    roles: auth.roles
  });
}
\\\

**Don't:**
\\\	ypescript
//  Don't expose auth tokens in logs
console.log('Token:', token); //  UNSAFE
\\\

### 6. Implement Proper Error Responses

**Do:**
\\\	ypescript
// Provide clear, specific error messages
return NextResponse.json(
  {
    error: 'Unauthorized',
    message: 'Valid authentication token required',
    code: 'AUTH_REQUIRED'
  },
  { status: 401 }
);
\\\

**Don't:**
\\\	ypescript
//  Don't leak sensitive information
return NextResponse.json(
  {
    error: 'Invalid token: expected HS256 but got RS256...'
  },
  { status: 401 }
);
\\\

---

## Additional Resources

- [Firebase Authentication Documentation](https://firebase.google.com/docs/auth)
- [JWT (JSON Web Tokens) Specification](https://tools.ietf.org/html/rfc7519)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [API Security Best Practices](./API_SECURITY.md)
