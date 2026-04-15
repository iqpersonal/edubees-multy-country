# Plan: Transform EduBees into a Creator Economy Platform (TagMango/Nas.io style)

## TL;DR
Transform EduBees from a tutoring marketplace into a full creator economy platform where any creator (not just tutors) can sell courses, host live workshops, build paid communities, sell digital products, and grow memberships — all under their own brand. Monetization: platform commission + optional premium creator subscriptions.

## Current State (What EduBees Has Today)
- **Auth**: Email/password, role-based (student, teacher, admin, super-admin)
- **1:1 Tutoring**: Tutor discovery, availability slots, booking workflow, Agora video
- **Basic Courses**: CRUD courses with pricing, enrollment, curriculum alignment
- **Payments**: Multi-currency (INR, SAR, AED), Telr/Stripe, tutor payouts, VAT
- **AI Tools**: Quiz generation, homework helper, PDF generation (Vertex AI)
- **Reviews**: Tutor/course ratings
- **Admin Panel**: User/teacher/booking/payout management (mobile + web)
- **Web Dashboard**: Next.js 16 + Tailwind
- **Mobile App**: Flutter + Riverpod + GoRouter
- **Backend**: Firebase Cloud Functions (Express/TypeScript)
- **Storage**: Firestore + Firebase Storage

## Gap Analysis: EduBees vs TagMango/Nas.io

| Feature | EduBees | TagMango/Nas.io | Gap |
|---------|---------|-----------------|-----|
| Creator types | Tutors only | Any creator | **Rebrand roles** |
| Course builder | Basic CRUD | Modules, lessons, assignments, quizzes, progress tracking | **Major build** |
| Community | None | Feed, rooms, P2P chat, scheduled posts | **From scratch** |
| Live workshops | 1:1 Agora calls | 1-to-many webinars, recordings, reminders | **Extend** |
| Memberships | None | Recurring plans, gated content | **From scratch** |
| Digital products | None | PDFs, templates, ebooks for sale | **From scratch** |
| Certificates | None | Auto-generated on completion | **From scratch** |
| Landing pages | None | Customizable sales pages per product | **From scratch** |
| Gamification | None | Points, badges, leaderboards | **From scratch** |
| Creator dashboard | Tutor dashboard (basic) | Revenue analytics, CRM, marketing tools | **Expand** |
| Monetization | Platform fee only | Commission + creator subscription tiers | **Expand** |

---

## Phase 1: Foundation & Creator Identity (Weeks 1-3)

### Step 1.1: Rebrand Role System
- **What**: Replace "tutor/teacher" -> "creator" and "student" -> "member/learner" across the entire codebase
- **Key files**:
  - `mobile/lib/core/models/user_model.dart` — add `creator` role, add creator profile fields (brandName, tagline, socialLinks, profileBanner)
  - `functions/src/models/user.ts` — update User interface
  - `functions/src/syncRoles.ts` — support new `creator` role
  - `firestore.rules` — add `creator` role rules (equivalent to current `teacher`)
  - `web/types/` — update TypeScript types
- **Depends on**: Nothing (first step)

### Step 1.2: Creator Onboarding Flow
- **What**: New multi-step onboarding for creators (profile, brand, payout setup)
- **Key files**:
  - NEW: `mobile/lib/screens/creator/creator_onboarding_screen.dart`
  - NEW: `web/app/creator-onboarding/page.tsx`
  - Reuse: `web/app/become-tutor/page.tsx` as template
- **Depends on**: 1.1

### Step 1.3: Creator Dashboard Upgrade
- **What**: Rich dashboard with revenue analytics, member count, content stats
- **Key files**:
  - Extend: `mobile/lib/screens/tutor_dashboard/tutor_dashboard_screen.dart` -> rename to `creator_dashboard_screen.dart`
  - Extend: `web/app/tutor-dashboard/page.tsx` -> rename to `creator-dashboard/`
  - NEW: Revenue chart, member analytics, content performance widgets
- **Depends on**: 1.1

### Step 1.4: Monetization Model Update
- **What**: Add creator subscription tiers (Free, Pro, Business) alongside platform commission
- **Key files**:
  - NEW Firestore collection: `creatorSubscriptions/{uid}` — plan, status, billingCycle, expiresAt
  - NEW Firestore collection: `platformPlans/{planId}` — name, price, features, limits
  - Extend: `functions/src/services/paymentService.ts` — recurring billing logic
  - NEW: `web/app/creator/pricing/page.tsx` — plan selection page
- **Depends on**: 1.1

---

## Phase 2: Course Builder / LMS (Weeks 3-6)

### Step 2.1: Course Structure Redesign
- **What**: Hierarchical course structure: Course -> Sections -> Lessons (video, text, quiz, assignment)
- **Key files**:
  - Redesign: `mobile/lib/core/models/course_model.dart` — add sections[], lessons[], progress tracking
  - NEW Firestore subcollections: `courses/{courseId}/sections/{sectionId}/lessons/{lessonId}`
  - NEW: `courses/{courseId}/enrollments/{userId}` — progress, completedLessons[], lastAccessed
  - Extend: `functions/src/controllers/courseController.ts` — section/lesson CRUD
  - Extend: `functions/src/routes/courseRoutes.ts` — new endpoints
- **Depends on**: 1.1

### Step 2.2: Course Builder UI (Creator Side)
- **What**: Drag-and-drop course builder with section/lesson management
- **Key files**:
  - Redesign: `web/app/dashboard/courses/create/page.tsx` — full builder with preview
  - Redesign: `mobile/lib/screens/courses/` — add course creation flow for creators
  - NEW: `web/components/courses/CourseBuilder.tsx` — drag-and-drop editor
  - NEW: `web/components/courses/LessonEditor.tsx` — video upload, text editor, quiz builder
- **Depends on**: 2.1

### Step 2.3: Course Player UI (Learner Side)
- **What**: Video player with progress tracking, note-taking, lesson navigation
- **Key files**:
  - Redesign: `mobile/lib/screens/courses/course_detail_screen.dart` — lesson player, progress bar
  - Redesign: `web/app/courses/[id]/page.tsx` — video player, sidebar navigation
  - Add: Video playback with resume capability
- **Depends on**: 2.1

### Step 2.4: Assignments & Quizzes
- **What**: Creator-authored quizzes & assignments (extend existing AI quiz system)
- **Key files**:
  - Extend: existing AI quiz system in `mobile/lib/screens/ai/ai_quiz_screen.dart`
  - NEW Firestore: `courses/{courseId}/sections/{sectionId}/lessons/{lessonId}/submissions/{userId}`
  - NEW: Assignment submission + grading UI for creators
- **Depends on**: 2.1, 2.2

---

## Phase 3: Community Platform (Weeks 5-8)

### Step 3.1: Community Data Model
- **What**: Communities with feed posts, rooms, and member management
- **Key files**:
  - NEW Firestore collections:
    - `communities/{communityId}` — name, description, creatorId, type (free/paid), price, memberCount
    - `communities/{communityId}/posts/{postId}` — content, authorId, type (text/image/poll/video), likes, comments
    - `communities/{communityId}/posts/{postId}/comments/{commentId}`
    - `communities/{communityId}/rooms/{roomId}` — name, type (general/announcement/topic)
    - `communities/{communityId}/members/{userId}` — joinedAt, role (admin/moderator/member)
  - NEW: `functions/src/controllers/communityController.ts`
  - NEW: `functions/src/routes/communityRoutes.ts`
- **Depends on**: 1.1

### Step 3.2: Community Feed UI
- **What**: Social media-like feed with posts, likes, comments, polls
- **Key files**:
  - NEW: `mobile/lib/screens/community/community_feed_screen.dart`
  - NEW: `mobile/lib/screens/community/create_post_screen.dart`
  - NEW: `mobile/lib/screens/community/community_list_screen.dart`
  - NEW: `web/app/community/page.tsx` — feed view
  - NEW: `web/app/community/[id]/page.tsx` — single community
  - NEW: `web/components/community/PostCard.tsx`, `CreatePost.tsx`, `CommentThread.tsx`
- **Depends on**: 3.1

### Step 3.3: Community Rooms & P2P Chat
- **What**: Topic-based discussion rooms + direct messaging
- **Key files**:
  - NEW: `mobile/lib/screens/community/room_screen.dart`
  - NEW: `mobile/lib/screens/chat/chat_screen.dart` — direct messages
  - NEW Firestore: `directMessages/{conversationId}/messages/{messageId}`
  - Extend: Firebase Cloud Messaging for real-time notifications
- **Depends on**: 3.1, 3.2

### Step 3.4: Community Moderation Tools
- **What**: Post approval, member banning, content reporting
- **Key files**:
  - Extend community controllers with moderation endpoints
  - NEW: Moderation UI in creator dashboard
- **Depends on**: 3.2

---

## Phase 4: Live Workshops & Events (Weeks 6-9)

### Step 4.1: Workshop Data Model & Scheduling
- **What**: One-to-many live events with scheduling, reminders, capacity limits
- **Key files**:
  - NEW Firestore: `workshops/{workshopId}` — title, creatorId, scheduledAt, duration, price, maxAttendees, status, recordingUrl
  - NEW Firestore: `workshops/{workshopId}/registrations/{userId}` — paymentStatus, attended
  - Extend: `functions/src/controllers/classController.ts` -> support workshop mode (1-to-many)
  - NEW: `functions/src/services/reminderService.ts` — scheduled email/push reminders (24h, 1h before)
- **Depends on**: 1.1

### Step 4.2: Workshop UI (Creator Side)
- **What**: Create, schedule, and manage workshops
- **Key files**:
  - NEW: `mobile/lib/screens/workshop/create_workshop_screen.dart`
  - NEW: `web/app/creator/workshops/create/page.tsx`
  - NEW: Workshop management in creator dashboard
- **Depends on**: 4.1

### Step 4.3: Workshop UI (Learner Side)
- **What**: Browse, register, attend, and watch replays
- **Key files**:
  - NEW: `mobile/lib/screens/workshop/workshop_list_screen.dart`
  - NEW: `mobile/lib/screens/workshop/workshop_detail_screen.dart`
  - Extend: `mobile/lib/screens/classroom/classroom_screen.dart` — support 1-to-many mode
  - NEW: `web/app/workshops/page.tsx`, `web/app/workshops/[id]/page.tsx`
- **Depends on**: 4.1, 4.2

### Step 4.4: Workshop Recordings & Replays
- **What**: Auto-save recordings, make available to registrants
- **Key files**:
  - Extend: Agora cloud recording integration
  - Extend: `recordings/` Firestore collection — link to workshop
  - Firebase Storage for recording files
- **Depends on**: 4.3

---

## Phase 5: Memberships & Subscriptions (Weeks 8-10)

### Step 5.1: Membership Plans Data Model
- **What**: Creators define membership tiers with gated content access
- **Key files**:
  - NEW Firestore: `membershipPlans/{planId}` — creatorId, name, price, billingCycle (monthly/yearly), benefits[], gatedContent[]
  - NEW Firestore: `memberships/{membershipId}` — userId, planId, status, startDate, renewDate
  - Extend: `functions/src/services/paymentService.ts` — recurring billing (Stripe subscriptions)
  - NEW: `functions/src/services/membershipService.ts` — subscription lifecycle, renewal, cancellation
- **Depends on**: 1.4

### Step 5.2: Membership UI (Creator)
- **What**: Define plans, set pricing, gate content
- **Key files**:
  - NEW: `web/app/creator/memberships/page.tsx` — plan builder
  - NEW: `mobile/lib/screens/creator/membership_plans_screen.dart`
- **Depends on**: 5.1

### Step 5.3: Membership UI (Member)
- **What**: Subscribe, manage subscription, access gated content
- **Key files**:
  - NEW: `mobile/lib/screens/membership/membership_screen.dart`
  - NEW: `web/app/memberships/page.tsx`
  - Extend: Course/community screens to enforce membership gating
- **Depends on**: 5.1, 5.2

---

## Phase 6: Digital Products (Weeks 9-11)

### Step 6.1: Digital Products Data Model
- **What**: Sell downloadable files (PDFs, templates, ebooks, presets)
- **Key files**:
  - NEW Firestore: `digitalProducts/{productId}` — creatorId, title, description, price, fileUrl, fileType, downloadCount
  - NEW Firestore: `purchases/{purchaseId}` — userId, productId, purchasedAt, downloadUrl
  - NEW: `functions/src/controllers/productController.ts`
  - NEW: `functions/src/routes/productRoutes.ts`
  - Firebase Storage: Secure file delivery with signed URLs
- **Depends on**: 1.1

### Step 6.2: Digital Products UI
- **What**: Upload, price, and sell; buyer download page
- **Key files**:
  - NEW: `mobile/lib/screens/products/product_list_screen.dart`
  - NEW: `mobile/lib/screens/products/product_detail_screen.dart`
  - NEW: `web/app/products/page.tsx`, `web/app/products/[id]/page.tsx`
  - NEW: `web/app/creator/products/page.tsx` — product management
- **Depends on**: 6.1

---

## Phase 7: Certificates (Weeks 10-11)

### Step 7.1: Certificate Templates & Generation
- **What**: Auto-generate certificates on course/workshop completion
- **Key files**:
  - NEW Firestore: `certificateTemplates/{templateId}` — creatorId, design, fields
  - NEW Firestore: `certificates/{certId}` — userId, courseId/workshopId, issuedAt, verificationCode
  - NEW: `functions/src/services/certificateService.ts` — PDF generation (use existing Vertex AI / pdf-parse)
  - Cloud Function trigger: on course completion -> generate certificate
- **Depends on**: 2.1 (course progress tracking)

### Step 7.2: Certificate UI
- **What**: View, download, share, and verify certificates
- **Key files**:
  - NEW: `mobile/lib/screens/certificates/certificate_screen.dart`
  - NEW: `web/app/certificates/page.tsx` — user's certificates
  - NEW: `web/app/verify/[code]/page.tsx` — public verification page
- **Depends on**: 7.1

---

## Phase 8: Landing Pages (Weeks 11-13)

### Step 8.1: Landing Page Builder
- **What**: Customizable sales pages for courses/workshops/communities
- **Key files**:
  - NEW Firestore: `landingPages/{pageId}` — creatorId, slug, blocks[] (hero, testimonials, pricing, FAQ, CTA)
  - NEW: `web/app/creator/landing-pages/page.tsx` — drag-and-drop page builder
  - NEW: `web/app/p/[slug]/page.tsx` — public landing page renderer (SSR for SEO)
  - NEW: `web/components/landing/` — HeroBlock, PricingBlock, TestimonialBlock, CTABlock, FAQBlock
- **Depends on**: 1.1

### Step 8.2: Landing Page Analytics
- **What**: Page view tracking, conversion rates
- **Key files**:
  - NEW Firestore: `pageAnalytics/{pageId}/events/{eventId}` — views, clicks, conversions
  - Extend creator dashboard with landing page metrics
- **Depends on**: 8.1

---

## Phase 9: Gamification (Weeks 12-14)

### Step 9.1: Points & Badges System
- **What**: Earn points for activity (posts, course completions, attendance); unlock badges
- **Key files**:
  - NEW Firestore: `gamification/{userId}` — totalPoints, level, badges[]
  - NEW Firestore: `badgeDefinitions/{badgeId}` — name, icon, criteria
  - NEW: `functions/src/services/gamificationService.ts` — point allocation rules, badge triggers
  - Cloud Function triggers: on post creation, course completion, workshop attendance -> award points
- **Depends on**: 2.1, 3.1

### Step 9.2: Leaderboards & Badges UI
- **What**: Community leaderboards, badge showcase on profiles
- **Key files**:
  - NEW: `mobile/lib/screens/gamification/leaderboard_screen.dart`
  - NEW: `web/app/leaderboard/page.tsx`
  - Extend: Profile screens to show badges & points
- **Depends on**: 9.1

---

## Phase 10: Navigation & Polish (Weeks 13-15)

### Step 10.1: Redesign App Navigation
- **What**: Update tab bar and navigation to support new features (Home, Discover, Community, Library, Profile)
- **Key files**:
  - Redesign: `mobile/lib/screens/home_screen.dart` — new tab structure
  - Redesign: `mobile/lib/core/router/app_router.dart` — add all new routes
  - Redesign: `web/app/layout.tsx` — new sidebar/nav for creators
  - Redesign: `mobile/lib/screens/discover/discover_screen.dart` — unified discovery (courses, communities, workshops, products)
- **Depends on**: All previous phases

### Step 10.2: Unified Discovery/Marketplace
- **What**: Single discovery page showing all content types with filters
- **Key files**:
  - Extend: Discover screen to show courses, communities, workshops, digital products, creators
  - Add search with content type filters
- **Depends on**: 10.1

---

## Relevant Files (Existing — to Modify or Reuse as Templates)

### Models & Data
- `mobile/lib/core/models/user_model.dart` — extend with creator fields
- `mobile/lib/core/models/course_model.dart` — redesign for LMS
- `mobile/lib/core/models/booking_model.dart` — extend for workshops

### Services & Backend
- `functions/src/services/paymentService.ts` — extend for subscriptions, digital products
- `functions/src/services/booking.ts` — reuse patterns for workshop registration
- `functions/src/controllers/courseController.ts` — extend for LMS
- `functions/src/syncRoles.ts` — add creator role

### Security
- `firestore.rules` — major update for all new collections
- `storage.rules` — add rules for digital products, recordings, certificates

### Navigation & UI
- `mobile/lib/core/router/app_router.dart` — add ~20 new routes
- `mobile/lib/screens/home_screen.dart` — redesign tabs
- `web/app/` — ~15 new page directories

### Existing Features to Preserve
- Auth system (extend, don't replace)
- Payment infrastructure (extend for recurring)
- Agora video (extend for 1-to-many)
- AI features (integrate into course builder)
- Admin panel (extend with new management screens)

---

## Verification

1. **Per phase**: Run `flutter analyze` and `npm run build` (functions + web) after each phase
2. **Firestore rules**: Run `data/tests/runRulesTests.js` after every rules change, add tests for new collections
3. **Course LMS**: Manually test full flow: create course -> add sections/lessons -> enroll -> complete -> certificate
4. **Community**: Test post creation, commenting, room chat, moderation actions
5. **Workshops**: Test schedule -> register -> attend (Agora 1-to-many) -> replay
6. **Memberships**: Test subscribe -> access gated content -> cancel -> lose access
7. **Digital products**: Test upload -> purchase -> secure download (signed URLs)
8. **Gamification**: Test point accrual, badge unlock, leaderboard ranking
9. **Landing pages**: Test page builder -> publish -> public access -> conversion tracking
10. **Cross-platform parity**: Verify each feature works on both mobile (Flutter) and web (Next.js)

---

## Decisions

- **Creator role**: New `creator` role (not renaming `teacher`) — backward compatible migration needed for existing teachers
- **Monetization**: Commission (configurable %) + optional creator subscription tiers (Free/Pro/Business with feature gates)
- **Community model**: Each creator gets one primary community; can create multiple rooms within it
- **Recurring billing**: Stripe Billing API for memberships (extends existing Stripe integration)
- **Content gating**: Membership check at Firestore rules level + UI enforcement
- **Landing pages**: Server-side rendered (Next.js SSR) for SEO; stored as JSON blocks in Firestore
- **Certificates**: PDF generation via Cloud Functions (reuse existing pdf-parse + add template rendering)
- **Backward compatibility**: Existing tutor/student users continue working; migration script to optionally upgrade tutors to creators

## Further Considerations

1. **Push notifications strategy**: Currently Firebase Cloud Messaging exists but needs expansion for community posts, workshop reminders, membership renewals — recommend building a centralized notification service in Phase 3.
2. **Content moderation**: As the platform opens to all creators, consider adding content reporting + review queue in the admin panel (recommend adding in Phase 3.4).
3. **Creator analytics**: TagMango has deep analytics (revenue, engagement, retention). Recommend a dedicated analytics service pulling from Firestore aggregation — could be Phase 10 or a separate phase.
