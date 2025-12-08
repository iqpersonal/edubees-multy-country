# 🚀 PENDING PHASES - Complete Roadmap

**Current Date**: December 8, 2025  
**Current Status**: Phase 2 Web UI Complete ✅  
**Next**: Phase 3 & Beyond

---

## 📊 Project Status Overview

| Phase | Component | Status | Completion |
|-------|-----------|--------|-----------|
| Phase 1 | Backend Payment System | ✅ Complete | 100% |
| Phase 1 | Firestore Security Rules | ✅ Deployed | 100% |
| Phase 1 | Database Initialization | ✅ Done | 100% |
| Phase 2 | Web UI - Tutor Dashboard | ✅ Complete | 100% |
| Phase 2 | Web UI - Admin Panel | ✅ Complete | 100% |
| Phase 2+ | Mobile Discovery Pages | ✅ Complete | 100% |
| Phase 3 | Mobile Earnings Screen | ⏳ Not Started | 0% |
| Phase 4 | Integration Testing | ⏳ Not Started | 0% |
| Phase 5 | Webhook Configuration | ⏳ Not Started | 0% |
| Phase 6 | Production Deployment | ⏳ Not Started | 0% |
| Future | Tutor Verification UI | ⏳ Planned | 0% |

---

## 🎯 Phase 3: Mobile Earnings Screen

**Timeline**: 1-2 days  
**Priority**: HIGH (needed to complete payment system)  
**Dependencies**: Phase 1 Backend, Phase 2 Web UI

### What Needs to Be Built

#### 3.1 Tutor Earnings Dashboard (Mobile)
**File**: `mobile/lib/features/payments/presentation/earnings_screen.dart`

**Features to Implement**:
```
✅ Display earnings overview
   - Total earnings (all-time)
   - Pending balance (ready for payout)
   - Already paid out (historical)
   - Current month earnings
   
✅ Commission breakdown
   - Show: Gross amount
   - Platform fee (20%)
   - Tutor net amount
   - Tax deducted (if applicable)
   
✅ Bank account management
   - Add IBAN (with country-specific validation)
   - Edit existing IBAN
   - Verify bank details
   - Update account holder name
   
✅ Request payout
   - Input withdrawal amount
   - Validate minimum (100 SAR)
   - Check pending balance
   - Submit request
   - Confirm in modal
   
✅ Payout history
   - List all payout requests
   - Status badge (pending/processing/completed/rejected)
   - Amount and date
   - Tracking number (when available)
   - Download receipt (future)
   
✅ Transaction history
   - Recent lessons/payments
   - Commission breakdown
   - Date and time
   - Student name
   - Amount received
```

#### 3.2 Student Payment Confirmation Screen
**File**: `mobile/lib/features/payments/presentation/payment_confirmation_screen.dart`

**Features to Implement**:
```
✅ After booking confirmation
   - Show payment details
   - Lesson information
   - Payment status
   - Invoice number
   - Receipt/Invoice download
   
✅ Payment receipt
   - Lesson details (date, time, tutor)
   - Amount paid
   - Payment method
   - Transaction ID
   - Invoice number
```

### Data Models Needed

```dart
// Earnings Summary
class EarningsSummary {
  final double totalEarnings;
  final double pendingBalance;
  final double paidOut;
  final double thisMonthEarnings;
  final double commissionRate;  // 20%
  final String currency;
}

// Payout Request
class PayoutRequest {
  final String id;
  final String tutorId;
  final double amount;
  final String currency;
  final String status;  // pending, processing, completed, rejected
  final DateTime requestedAt;
  final DateTime? completedAt;
  final String? trackingNumber;
  final String? rejectionReason;
  final BankDetails bankDetails;
}

// Bank Details
class BankDetails {
  final String iban;
  final String accountHolder;
  final String bankName;
  final String country;
  final bool verified;
}
```

### API Integration

**Endpoints to Connect**:
```
GET    /api/v1/payments/tutor/earnings             → Get earnings summary
GET    /api/v1/payments/tutor/transactions         → Get transaction history
GET    /api/v1/payments/tutor/payouts              → Get payout requests
GET    /api/v1/payments/tutor/payment-details      → Get bank details
PUT    /api/v1/payments/tutor/bank-details         → Update IBAN
POST   /api/v1/payments/tutor/request-payout       → Request withdrawal
```

### UI/UX Wireframe

```
┌─────────────────────────────────┐
│      EARNINGS DASHBOARD         │
├─────────────────────────────────┤
│                                 │
│  Total Earnings    Pending     │
│  ┌──────────┐      ┌──────────┐
│  │ 5,000 SR │      │1,200 SR  │
│  │ SAR      │ [???] │ SAR    ◄─┤ [Request Payout]
│  └──────────┘      └──────────┘
│                                 │
│  Already Paid      This Month   │
│  ┌──────────┐      ┌──────────┐
│  │ 3,800 SR │      │  850 SR  │
│  │ SAR      │      │ SAR      │
│  └──────────┘      └──────────┘
│                                 │
├─────────────────────────────────┤
│  [Transaction History]          │
│  [Payout Requests]              │
│  [Bank Account]                 │
│  [Settings]                     │
└─────────────────────────────────┘

TABS:
├─ Overview (4 cards + CTA)
├─ Transactions (list)
├─ Payouts (list with status)
└─ Bank Account (details + edit button)
```

---

## 🎯 Phase 4: Integration Testing

**Timeline**: 2-3 hours  
**Priority**: HIGH (validates all systems)  
**Dependencies**: Phase 1, Phase 2, Phase 3

### Testing Scenarios

#### 4.1 End-to-End Booking Flow
```
Student:
1. Browse tutors on landing page (/tutors)
   ✓ See tutor profile
   ✓ Check rating and reviews
   
2. Tap "Book a Session"
   ✓ Redirected to login if needed
   
3. Complete booking
   ✓ Select date/time
   ✓ Choose subject
   ✓ Proceed to payment
   
4. Make payment
   ✓ See payment details
   ✓ Payment processed successfully
   
5. Confirmation
   ✓ Booking confirmed in dashboard
   ✓ Receipt/invoice available

Tutor:
6. See new booking notification
   ✓ Payment deducted from student
   ✓ Commission calculated (20%)
   ✓ Net amount shown in earnings
   
7. Check earnings dashboard
   ✓ New transaction visible
   ✓ Commission breakdown correct
   ✓ Pending balance updated
   
8. Request payout
   ✓ Enter bank details
   ✓ Request withdrawal
   ✓ Request shows as "pending"

Admin:
9. View payout request
   ✓ See tutor info
   ✓ Review bank details
   ✓ Approve payout
   ✓ Status changes to "processing"
   
10. Complete payout
    ✓ Enter tracking number
    ✓ Status changes to "completed"
    ✓ Tutor notified with tracking info
```

#### 4.2 Commission Calculation Test
```
Test Case 1: SAR (Saudi Arabia)
- Lesson price: 200 SAR
- Commission: 20% = 40 SAR
- Tax: 0% (no tax in SA)
- Tutor receives: 160 SAR
- Platform gets: 40 SAR

Test Case 2: AED (UAE)
- Lesson price: 200 AED
- Commission: 20% = 40 AED
- Tax: 5% = 2 AED (applied to commission)
- Tutor receives: 160 AED
- Platform gets: 42 AED
```

#### 4.3 Multiple Lessons Per Tutor
```
Scenario: Tutor has 5 lessons in a month
- Lesson 1: 200 SAR → Tutor: 160, Platform: 40
- Lesson 2: 300 SAR → Tutor: 240, Platform: 60
- Lesson 3: 250 SAR → Tutor: 200, Platform: 50
- Lesson 4: 400 SAR → Tutor: 320, Platform: 80
- Lesson 5: 150 SAR → Tutor: 120, Platform: 30

Total:
- Gross: 1,300 SAR
- Commissions: 260 SAR
- Tutor total: 1,040 SAR
- Platform total: 260 SAR
```

### Testing Tools

```bash
# Unit tests for commission calculation
flutter test test/payment_test.dart

# Integration tests
flutter test integration_test/

# Web UI testing
npm run test:web

# API testing
npx jest backend/tests/

# Load testing (optional)
artillery load-test backend/tests/load.yml
```

---

## 🎯 Phase 5: Webhook Configuration

**Timeline**: 1-2 hours  
**Priority**: HIGH (required for real payments)  
**Dependencies**: Phase 1 Backend

### What Needs to Be Done

#### 5.1 Choose Payment Provider

**Options**:
1. **Stripe** (Recommended)
   - Global, well-documented
   - Good Middle East support
   - Supports multiple currencies
   
2. **Moyasar** (Local)
   - Focused on Middle East
   - Arabic-friendly
   - Popular in KSA
   
3. **2Checkout** (Alternative)
   - Multiple payment methods
   - Good for subscriptions
   
4. **Amazon Pay** (Alternative)
   - Consumer-friendly
   - Less setup required

#### 5.2 Stripe Setup (Example)

**Steps**:
```bash
# 1. Create account at stripe.com
# 2. Get API keys from dashboard
# 3. Set environment variables

STRIPE_SECRET_KEY=sk_test_xxxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxx

# 4. Install Stripe library
npm install stripe

# 5. Configure webhook endpoint
firebase functions:config:set payment.stripe_secret="sk_test_xxxx"
```

**Webhook Handler**:
```typescript
// backend/src/routes/webhook.routes.ts
POST /api/v1/payments/webhook/stripe
├─ Verify webhook signature
├─ Extract payment details
├─ Call recordPaymentTransaction()
├─ Return 200 OK
└─ Log all transactions
```

#### 5.3 Moyasar Setup (Example)

**Steps**:
```bash
# 1. Create account at moyasar.com
# 2. Get API key
# 3. Configure webhook URL

MOYASAR_API_KEY=live_xxxx
MOYASAR_WEBHOOK_URL=https://api.talimi.app/api/v1/payments/webhook/moyasar
```

### Payment Flow Integration

```
Mobile App
    ↓
[Make Payment]
    ↓
Call Payment Provider API
    ↓
Provider processes payment
    ↓
Success/Failure response
    ↓
Show confirmation to user
    ↓
Payment Provider sends webhook
    ↓
Backend receives webhook
    ↓
recordPaymentTransaction() called
    ↓
Tutor earnings updated
    ↓
Tutor sees new transaction
```

### Testing Webhooks

**Tools**:
```bash
# ngrok - expose local server
ngrok http 3000

# Test webhook locally
curl -X POST http://localhost:3000/api/v1/payments/webhook/stripe \
  -H "stripe-signature: $SIGNATURE" \
  -d @test-payload.json

# Stripe CLI
stripe listen --forward-to localhost:3000/api/v1/payments/webhook/stripe
stripe trigger payment_intent.succeeded
```

---

## 🎯 Phase 6: Production Deployment

**Timeline**: 1-2 hours  
**Priority**: CRITICAL (go-live)  
**Dependencies**: All previous phases

### Pre-Deployment Checklist

#### 6.1 Backend Deployment

```bash
# 1. Set production environment variables
firebase functions:config:set \
  payment.stripe_secret="sk_live_xxxx" \
  payment.stripe_public="pk_live_xxxx" \
  payment.platform_commission="0.20" \
  payment.min_payout="100"

# 2. Deploy Firebase functions
firebase deploy --only functions

# 3. Deploy Firestore rules
firebase deploy --only firestore:rules

# 4. Deploy indexes
firebase deploy --only firestore:indexes

# 5. Verify deployment
firebase functions:list
```

#### 6.2 Web Deployment

```bash
# 1. Build optimized version
cd web
npm run build

# 2. Deploy to Firebase/Vercel
npm run deploy
# or
firebase deploy --only hosting

# 3. Verify live site
curl https://talimi.app/en/tutor-payments

# 4. Check analytics dashboard
# https://console.firebase.google.com
```

#### 6.3 Mobile Deployment

```bash
# 1. Build release APK
cd mobile
flutter build apk --release

# 2. Build release IPA
flutter build ios --release

# 3. Sign with production keys
# Use keystore created earlier

# 4. Upload to stores
# Google Play Console
# Apple App Store Connect

# 5. Release to production
# Set phased rollout (10% → 25% → 50% → 100%)
```

#### 6.4 DNS & SSL

```
Domain: talimi.app
└─ api.talimi.app
   └─ Points to: Firebase Cloud Functions
      └─ Auto SSL: ✅ Firebase handles it

└─ app.talimi.app (Web)
   └─ Points to: Firebase Hosting
      └─ Auto SSL: ✅ Firebase handles it

└─ m.talimi.app (Mobile API)
   └─ Points to: Firebase Cloud Functions
      └─ Auto SSL: ✅ Firebase handles it
```

### Post-Deployment Verification

```bash
# Check backend is responding
curl https://api.talimi.app/health

# Check web is loaded
curl https://app.talimi.app/en/tutor-payments

# Check payment endpoint
curl -X POST https://api.talimi.app/api/v1/payments/webhook/test \
  -H "Content-Type: application/json" \
  -d '{"test": true}'

# Monitor logs
firebase functions:log

# Check Firebase metrics
# Console → Functions → Performance

# Monitor database operations
# Console → Firestore → Database → Metrics
```

---

## 🎯 Future Phases (Beyond Phase 6)

### Phase 7: Advanced Features
```
- [ ] Tutor reviews and ratings
- [ ] Course reviews and ratings
- [ ] Student progress tracking
- [ ] Homework/assignments
- [ ] Certificate generation
- [ ] Group classes
- [ ] Subscription plans
- [ ] Promotional codes/discounts
```

### Phase 8: AI & Analytics
```
- [ ] Tutor recommendation engine
- [ ] Student learning analytics
- [ ] Performance dashboard
- [ ] Automated matching
- [ ] Churn prediction
- [ ] Revenue forecasting
```

### Phase 9: Tutor Verification System
```
- [ ] Document verification (education)
- [ ] Background checks
- [ ] Teaching methodology assessment
- [ ] Interview scheduling
- [ ] Approval workflow
- [ ] Badge/certification display
```

### Phase 10: Mobile Push Notifications
```
- [ ] New booking notifications
- [ ] Payment received notifications
- [ ] Payout completed notifications
- [ ] Review reminders
- [ ] Marketing campaigns
- [ ] System alerts
```

---

## 📈 Progress Timeline

```
Phase 1: Backend ✅ COMPLETE (Dec 1-4)
├─ Payment service
├─ Commission calculation
├─ Payout workflow
├─ Firebase rules
└─ Database init

Phase 2: Web UI ✅ COMPLETE (Dec 5-8)
├─ Tutor dashboard
├─ Admin panel
└─ Integration done

Phase 3: Mobile Earnings (⏳ NEXT - 1-2 days)
├─ Earnings screen
├─ Payout request UI
└─ Bank details form

Phase 4: Integration Testing (⏳ AFTER Phase 3 - 2-3 hours)
├─ End-to-end tests
├─ Commission verification
└─ Bug fixes

Phase 5: Webhook Setup (⏳ PARALLEL with Phase 4 - 1-2 hours)
├─ Payment provider config
├─ Webhook handler
└─ Testing

Phase 6: Production Deployment (⏳ FINAL - 1-2 hours)
├─ Backend deployment
├─ Web deployment
├─ Mobile app stores
└─ Go-live!
```

---

## 🎁 Summary of What's Complete vs. What's Next

### ✅ COMPLETE (Deployed)
- Backend payment processing system
- Firestore security rules (deployed)
- Database initialization
- Web tutor earnings dashboard
- Web admin payout panel
- Mobile landing page improvements
- Mobile tutors discovery page
- Mobile courses discovery page

### ⏳ NEXT STEPS (In Order)
1. **Phase 3** (1-2 days): Build mobile earnings screen
2. **Phase 4** (2-3 hours): Integration testing
3. **Phase 5** (1-2 hours): Configure payment webhook
4. **Phase 6** (1-2 hours): Deploy to production
5. **Go Live!** 🚀

**Total Time to Production**: 1-2 weeks from today

---

## 🚀 Recommended Action Plan

### This Week (Week of Dec 8)
- [ ] Phase 3: Mobile Earnings Screen (2 days)
- [ ] Phase 4: Integration Testing (half day)
- [ ] Phase 5: Webhook Configuration (half day)

### Next Week (Week of Dec 15)
- [ ] Phase 6: Production Deployment (1 day)
- [ ] User testing & feedback (3 days)
- [ ] Bug fixes & refinements (1 day)

### Week After (Week of Dec 22)
- [ ] Final testing
- [ ] Go live! 🎉
- [ ] Monitor and support

---

**Ready to start Phase 3?** 👇
- Option 1: Build mobile earnings screen
- Option 2: Test what we have so far
- Option 3: Configure payment webhook first
- Option 4: Something else?
