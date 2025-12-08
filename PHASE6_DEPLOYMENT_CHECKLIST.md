# Phase 6: Production Deployment - CHECKLIST

**Target Date**: December 9-10, 2025
**Status**: 📋 IN PROGRESS
**Deployment Strategy**: Blue-Green with gradual rollout

## Pre-Deployment Verification Checklist

### ✅ Backend Services
- [x] Payment processing service (Phase 1)
- [x] Payment controller routes (Phase 1)
- [x] Firestore indexes deployed (Phase 1)
- [x] Security rules configured (Phase 1)
- [x] Email service implemented (Phase 5)
- [x] Webhook handlers implemented (Phase 5)
- [x] Bank transfer service implemented (Phase 5)
- [x] Error recovery service implemented (Phase 5)
- [x] Logger service implemented (Phase 5)

### ✅ Web Frontend (Next.js)
- [x] Tutor earnings dashboard (Phase 2)
- [x] Admin payment management (Phase 2)
- [x] Commission analytics (Phase 2)
- [x] Payout request interface (Phase 2)

### ✅ Mobile Frontend (Flutter)
- [x] Earnings screen UI (Phase 3)
- [x] EarningsRepository with Firestore (Phase 3)
- [x] Payment models and serialization (Phase 3)
- [x] Router integration (Phase 3)
- [x] Compilation errors fixed (Phase 3)
- [x] 83 unit tests passing (Phase 4)
- [x] 104 issues reduced (down from 105 - critical error fixed)

### ✅ Testing
- [x] Unit tests for calculations (60 tests)
- [x] Integration tests for models (23 tests)
- [x] Phase 5 integration tests (25+ tests)
- [x] Manual testing scenarios

### ✅ Documentation
- [x] Phase 1-4 completion reports
- [x] Phase 5 completion report
- [x] API documentation
- [x] Email template documentation

## Deployment Steps

### Step 1: Pre-Deployment Environment Setup (Day 1 - Morning)
- [ ] Create production Firebase project
- [ ] Set up production Firestore database
- [ ] Create service account keys
- [ ] Configure environment variables
- [ ] Set up Cloud Functions
- [ ] Enable required APIs:
  - [ ] Cloud Firestore
  - [ ] Cloud Functions
  - [ ] Cloud Logging
  - [ ] Cloud Scheduler
  - [ ] Cloud Pub/Sub

```bash
# Initialize Firebase Project
firebase init
firebase projects:list
firebase use [production-project-id]
```

### Step 2: Deploy Firestore Configuration (Day 1 - Morning)
- [ ] Deploy composite indexes
- [ ] Deploy security rules
- [ ] Create collections structure

```bash
# Deploy indexes
firebase deploy --only firestore:indexes

# Deploy security rules
firebase deploy --only firestore:rules

# Create initial collections
firebase firestore:start  # Local testing first
```

### Step 3: Deploy Backend Services (Day 1 - Afternoon)
- [ ] Deploy payment controller routes
- [ ] Deploy webhook handlers
- [ ] Deploy email service
- [ ] Deploy bank transfer service
- [ ] Deploy error recovery service

```bash
# Build backend
cd backend
npm install
npm run build

# Deploy to Firebase
firebase deploy --only functions

# Or deploy to Cloud Run
gcloud run deploy talimi-backend \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### Step 4: Configure External Services (Day 1 - Afternoon)
- [ ] SendGrid API configuration
  - [ ] Create API key
  - [ ] Add to environment variables
  - [ ] Test email sending
  
```bash
# Set environment variable in Cloud Functions
gcloud functions deploy emailQueue \
  --set-env-vars SENDGRID_API_KEY="[your-key]"
```

- [ ] Payment Gateway Configuration (Stripe/Moyasar)
  - [ ] Create production account
  - [ ] Get API keys
  - [ ] Configure webhook signing secret
  - [ ] Test webhook delivery
  
```bash
# Webhook endpoints that payment gateway should call:
POST https://your-domain.com/api/webhooks/payment-completed
POST https://your-domain.com/api/webhooks/payout-approved
POST https://your-domain.com/api/webhooks/payout-completed
POST https://your-domain.com/api/webhooks/payout-rejected
```

### Step 5: Deploy Web Frontend (Day 1 - Afternoon)
- [ ] Build Next.js app
- [ ] Deploy to Vercel/Firebase Hosting
- [ ] Update API endpoints to production
- [ ] Test all pages

```bash
# Build Next.js
cd web
npm run build

# Deploy
npm run deploy
# or
firebase deploy --only hosting:web
```

### Step 6: Deploy Mobile App (Day 2 - Morning)
- [ ] Update API endpoints to production
- [ ] Update Firebase config
- [ ] Build production APK
- [ ] Build production IPA
- [ ] Submit to app stores

```bash
# Update lib/firebase_options.dart with production config

# Build APK
flutter build apk --release

# Build AAB for Play Store
flutter build appbundle

# Build iOS
flutter build ios --release
```

### Step 7: Configure Monitoring & Logging (Day 2 - Morning)
- [ ] Set up Cloud Logging
- [ ] Configure error alerts
- [ ] Set up uptime monitoring
- [ ] Configure dashboard

```bash
# Create log sink for payment operations
gcloud logging sinks create payment-logs \
  logging.googleapis.com/projects/[project-id]/logs/payment

# Create alert for failed operations
gcloud alpha monitoring policies create \
  --notification-channels=[channel-id] \
  --display-name="Payment System Failures"
```

### Step 8: Security & Compliance (Day 2 - Afternoon)
- [ ] Run security audit
- [ ] Enable HTTPS everywhere
- [ ] Configure CORS
- [ ] Set up SSL/TLS certificates
- [ ] Enable audit logging

```bash
# Enable Cloud Audit Logging
gcloud logging sinks create audit-logs \
  logging.googleapis.com/projects/[project-id]/logs/cloudaudit
```

### Step 9: Load Testing (Day 2 - Afternoon)
- [ ] Load test payment endpoints
- [ ] Load test email queue
- [ ] Load test webhook processing
- [ ] Monitor resource usage

```bash
# Example load test with Apache Bench
ab -n 1000 -c 10 https://your-api.com/api/webhooks/health

# Or use Firebase Load Testing (beta)
firebase test:firestore start
```

### Step 10: User Acceptance Testing (Day 2 - Afternoon to Day 3)
- [ ] End-to-end payment flow
  - [ ] Student books class
  - [ ] Student makes payment
  - [ ] Payment confirmation email received
  - [ ] Tutor sees earnings updated
  
- [ ] Payout workflow
  - [ ] Tutor requests payout
  - [ ] Email notification received
  - [ ] Admin approves payout
  - [ ] Approval email received
  - [ ] Bank transfer initiated
  - [ ] Completion email with tracking
  
- [ ] Error scenarios
  - [ ] Test invalid IBAN rejection
  - [ ] Test email send failure recovery
  - [ ] Test webhook retry logic
  
- [ ] Mobile app testing
  - [ ] Verify earnings screen displays
  - [ ] Verify real-time data sync
  - [ ] Test on different devices
  - [ ] Test on different networks

### Step 11: Gradual Rollout (Day 3)
- [ ] Migrate 25% of users to production
- [ ] Monitor error rates
- [ ] Migrate remaining users
- [ ] Monitor system metrics

```
Day 3:
00:00 - Deploy to 25% (staging users)
06:00 - Check error rates, metrics
12:00 - Deploy to 50% (beta users)
18:00 - Deploy to 100% (all users)
```

### Step 12: Post-Deployment Verification (Day 3 - Ongoing)
- [ ] Monitor Firebase metrics
- [ ] Check email delivery rates
- [ ] Monitor webhook success rates
- [ ] Monitor error recovery
- [ ] Check payment processing latency

## Configuration Checklist

### Environment Variables (Cloud Functions)
```
# Email
SENDGRID_API_KEY=sg_xxx...
FROM_EMAIL=notifications@talimi.com

# Webhooks
PAYMENT_WEBHOOK_SECRET=secret_payment_xxx
PAYOUT_WEBHOOK_SECRET=secret_payout_xxx
WEBHOOK_SIGNING_SECRET=secret_webhook_xxx

# Database
FIREBASE_DATABASE_URL=https://talimi-prod.firebaseio.com
FIRESTORE_EMULATOR_HOST=  # Leave blank for production

# Environment
NODE_ENV=production
LOG_LEVEL=info
```

### Firestore Indexes
```
Collection: paymentTransactions
- Composite Index: tutorId, createdAt (descending)
- Composite Index: bookingId, status

Collection: tutorEarnings
- Composite Index: tutorId

Collection: tutorPayouts
- Composite Index: tutorId, status
- Composite Index: status, createdAt (descending)

Collection: failedOperations
- Composite Index: status, nextRetryAt
- Composite Index: operationType, status
```

### Security Rules (Firestore)
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Public read: tutors list
    match /tutors/{document=**} {
      allow read: if true;
    }
    
    // User data: own access only
    match /users/{uid} {
      allow read, write: if request.auth.uid == uid;
    }
    
    // Payment data: tutor access to own
    match /tutorEarnings/{uid} {
      allow read: if request.auth.uid == uid;
    }
    
    // Admin only
    match /tutorPayouts/{document=**} {
      allow read, write: if request.auth.token.admin == true;
    }
  }
}
```

## Rollback Plan

If critical issues occur:

1. **Immediate Actions**
   - [ ] Stop webhook processing
   - [ ] Disable email sending
   - [ ] Revert to previous version

2. **Rollback Commands**
```bash
# Rollback Cloud Functions
firebase deploy --only functions --version=[previous-version]

# Rollback Firestore Rules
firebase deploy --only firestore:rules --version=[previous-version]

# Rollback Web Frontend
firebase deploy --only hosting:web --version=[previous-version]
```

3. **Communication**
   - [ ] Notify all affected users
   - [ ] Post incident report
   - [ ] Document root cause

## Success Metrics

After deployment, verify:

- ✅ Payment endpoint latency < 2 seconds
- ✅ Email delivery rate > 99%
- ✅ Webhook success rate > 99.5%
- ✅ Error recovery rate > 95%
- ✅ Zero data loss
- ✅ Zero unauthorized access attempts
- ✅ System uptime > 99.9%

## Post-Deployment Tasks

1. **Monitor for 7 days**
   - Daily check of error logs
   - Weekly payment processing report
   - Monitor webhook delivery

2. **Performance Optimization**
   - Analyze slow endpoints
   - Optimize database queries
   - Cache frequently accessed data

3. **Security Hardening**
   - Schedule security audit
   - Implement rate limiting
   - Enable DDoS protection

4. **Feature Enhancements**
   - Collect user feedback
   - Plan Phase 7+ features
   - Schedule optimization sprint

## System Status - Pre-Deployment

**Overall Completion**: 83% (5 of 6 phases)

```
Phase 1: Backend Payment Service .............. ✅ COMPLETE ✅ DEPLOYED
Phase 2: Web UI (Tutor/Admin Dashboard) ...... ✅ COMPLETE ✅ DEPLOYED
Phase 3: Mobile Earnings Screen .............. ✅ COMPLETE ✅ TESTED
Phase 4: Integration Testing (83/83 tests) .. ✅ COMPLETE ✅ 100% PASS
Phase 5: Webhooks & Email Service ............ ✅ COMPLETE ✅ 25+ TESTS
Phase 6: Production Deployment ............... 🔄 IN PROGRESS
```

**Ready for Production**: YES ✅

All critical components tested, documented, and ready for deployment.
