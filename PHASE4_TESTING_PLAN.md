# Phase 4: Integration Testing & Validation

**Status**: 🔄 IN PROGRESS
**Start Date**: December 8, 2025
**Target Completion**: December 9, 2025
**Sprint**: 8-10 hours

## Overview

Phase 4 focuses on comprehensive testing of the payment system across all three tiers (backend, web, mobile). This ensures the complete payment workflow operates correctly, edge cases are handled, and the system is production-ready.

## Test Coverage Matrix

### 1. Backend Payment Service Tests

**File**: `backend/src/services/__tests__/paymentProcessing.service.test.ts`

#### Commission Calculation Tests
- ✅ Calculate 20% commission on various amounts
  - Input: 100 SAR → Commission: 20 SAR
  - Input: 250 AED → Commission: 50 AED
  - Input: 0.01 KWD → Commission: 0.002 KWD (rounding)
- ✅ Test with different commission rates (15%, 20%, 25%)
- ✅ Handle zero/negative amounts gracefully

#### Tax Calculation Tests (Country-specific)
- ✅ Saudi Arabia (5% VAT): 100 SAR gross → 5 SAR tax
- ✅ UAE (5% VAT): 100 AED gross → 5 AED tax
- ✅ Kuwait (0% VAT): 100 KWD gross → 0 KWD tax
- ✅ Qatar (0% VAT): 100 QAR gross → 0 QAR tax
- ✅ Bahrain (0% VAT): 100 BHD gross → 0 BHD tax
- ✅ Oman (0% VAT): 100 OMR gross → 0 OMR tax
- ✅ Invalid country code → Default to 0% tax

#### IBAN Validation Tests
- ✅ Valid IBAN formats for each country
  - SA format: 24 chars, starts with "SA"
  - AE format: 23 chars, starts with "AE"
  - KW format: 30 chars, starts with "KW"
  - QA format: 29 chars, starts with "QA"
  - BH format: 22 chars, starts with "BH"
  - OM format: 23 chars, starts with "OM"
- ✅ Invalid IBAN lengths → Error thrown
- ✅ Mismatched country code → Error thrown
- ✅ Non-alphanumeric characters → Error thrown

#### Payout Workflow Tests
- ✅ Create payout request with valid data
  - Returns payoutId, status="pending", timestamps
  - Stores in Firestore tutorPayouts collection
- ✅ Reject payout with reason
  - Status changes to "rejected"
  - Rejection reason stored
  - Email sent to tutor
- ✅ Process payout (admin approval)
  - Status changes to "processing"
  - Bank details verified
  - Tracking number generated
- ✅ Complete payout
  - Status changes to "completed"
  - Amount deducted from pendingBalance
  - Email confirmation sent
- ✅ Prevent duplicate payouts
  - Multiple requests at same time → Only one processed
  - Lock mechanism tested

#### Refund Tests
- ✅ Issue refund on canceled lesson
  - Gross amount returned to pendingBalance
  - Refund transaction created
  - Email notification sent
- ✅ Partial refund (50% of gross)
  - Correctly calculated and stored
- ✅ Refund on non-existent transaction → Error handled

### 2. Payment Controller Tests

**File**: `backend/src/controllers/__tests__/payment.controller.test.ts`

#### Authentication & Authorization Tests
- ✅ Unauthenticated request → 401 Unauthorized
- ✅ Invalid token → 401 Unauthorized
- ✅ Student accessing tutor endpoints → 403 Forbidden
- ✅ Admin accessing student endpoints → 403 Forbidden
- ✅ Tutor accessing admin endpoints → 403 Forbidden

#### Request Payout Endpoint Tests (`POST /api/v1/payments/tutor/request-payout`)
- ✅ Valid request creates payout
  - Returns 201 Created
  - Response includes payoutId, status, timestamps
- ✅ Missing amount → 400 Bad Request
- ✅ Missing currency → 400 Bad Request
- ✅ Invalid currency → 400 Bad Request
- ✅ Amount < 100 → 400 Bad Request
- ✅ Amount > pending balance → 400 Bad Request
- ✅ User not found → 404 Not Found
- ✅ User has no bank details → 400 Bad Request
- ✅ Bank details not verified → 400 Bad Request

#### Update Bank Details Endpoint Tests (`PUT /api/v1/payments/tutor/bank-details`)
- ✅ Valid bank details creates/updates record
  - Returns 200 OK
  - Data stored in Firestore
- ✅ Invalid IBAN → 400 Bad Request
- ✅ IBAN mismatch with country → 400 Bad Request
- ✅ Missing account holder → 400 Bad Request
- ✅ Missing bank name → 400 Bad Request
- ✅ Invalid country code → 400 Bad Request

#### Get Earnings Summary Endpoint Tests (`GET /api/v1/payments/tutor/earnings`)
- ✅ Returns current user's earnings
  - totalEarnings, pendingBalance, paidOut, thisMonthEarnings
- ✅ Unauthenticated → 401 Unauthorized
- ✅ User not found → 404 Not Found

#### Get Transactions Endpoint Tests (`GET /api/v1/payments/tutor/transactions`)
- ✅ Returns paginated transactions (default 10)
- ✅ Custom limit parameter (max 100)
- ✅ Offset parameter for pagination
- ✅ Returns 0 transactions for new user

#### Admin Approve Payout Tests (`POST /api/v1/payments/admin/approve-payout`)
- ✅ Admin-only endpoint (403 for non-admins)
- ✅ Valid approval changes status to "processing"
- ✅ Invalid payoutId → 404 Not Found
- ✅ Already processed payout → 400 Bad Request

#### Admin Complete Payout Tests (`POST /api/v1/payments/admin/complete-payout`)
- ✅ Admin-only endpoint
- ✅ Valid completion changes status to "completed"
- ✅ Generates tracking number
- ✅ Deducts from pendingBalance
- ✅ Sends email confirmation

### 3. Firestore Security Rules Tests

**File**: `functions/test/firestore.rules.test.ts`

#### Read Rules Tests
- ✅ User can read own earnings data
- ✅ User cannot read other user's earnings
- ✅ Admin can read any earnings
- ✅ Tutor can read own transactions
- ✅ Student cannot read transactions

#### Write Rules Tests
- ✅ User can update own bank details
- ✅ User cannot update other user's data
- ✅ System (backend) can create payoutRequests
- ✅ User cannot directly create payoutRequests
- ✅ Admin can approve/reject payouts

#### Delete Rules Tests
- ✅ Cannot delete transactions (audit trail)
- ✅ Cannot delete payout history
- ✅ Admin can delete pending (not processed) payouts

### 4. Web UI Integration Tests (EarningsScreen & Admin Panel)

**File**: `web/app/__tests__/[locale]/tutor-payments.test.tsx`

#### Tutor Earnings Dashboard
- ✅ Load and display earnings summary
  - 4 stat cards (total, pending, paid out, this month)
  - Real-time data from Firestore
- ✅ Display transactions list
  - Commission breakdown visible
  - Sorting by date
- ✅ Display payout requests
  - Status badges with colors
  - Tracking numbers visible
- ✅ Request payout modal
  - Input validation (min 100)
  - Shows pending balance
  - Prevents exceeding balance
- ✅ Bank details modal
  - IBAN input with validation
  - Country selector
  - Save button updates Firestore

#### Admin Payout Management
- ✅ Load all payout requests
  - Filter by status (pending, processing, completed, rejected)
  - Pagination (20 per page)
- ✅ Approve pending payout
  - Status changes to "processing"
  - Backend API called
- ✅ Reject payout with reason
  - Modal for rejection reason
  - Email sent to tutor
- ✅ Complete payout
  - Requires approval first
  - Generates tracking number
- ✅ Search by tutor name/ID
- ✅ Export payout history (CSV)

### 5. Mobile Widget Tests

**File**: `mobile/test/features/payments/presentation/earnings_screen_test.dart`

#### EarningsScreen Widget Tests
- ✅ Display 4 stat cards with correct data
- ✅ "Request Payout" button appears on pending balance card
- ✅ Earnings are formatted correctly (e.g., "1,250.50 SAR")
- ✅ Tab navigation works (Overview, Transactions, Payouts, Bank)

#### Overview Tab
- ✅ Commission breakdown displays correctly
  - 20% rate shown
  - Example calculation shown (100 gross = 20 commission = 80 net)
- ✅ Payout information explains process
- ✅ Links to set bank details

#### Transactions Tab
- ✅ List displays recent transactions
- ✅ Commission breakdown shown per transaction
- ✅ Student name, dates, amounts correct
- ✅ Real-time stream updates
- ✅ Empty state when no transactions

#### Payouts Tab
- ✅ List displays payout requests
- ✅ Status badges show correct colors
- ✅ Bank details shown (masked IBAN)
- ✅ Tracking numbers visible
- ✅ Rejection reasons shown
- ✅ Real-time stream updates

#### Bank Account Tab
- ✅ Display linked account if exists
- ✅ Masked IBAN format (first 4 + last 4)
- ✅ Edit button opens modal
- ✅ Add button if no account linked

#### Request Payout Modal
- ✅ Shows pending balance
- ✅ Input validation (min 100)
- ✅ Prevent exceeding balance
- ✅ API call on submit
- ✅ Success message shown
- ✅ Error message on failure
- ✅ Modal closes after success

#### Bank Details Modal
- ✅ Country dropdown (6 countries)
- ✅ IBAN input validation
- ✅ Account holder field
- ✅ Bank name field
- ✅ Save button updates data
- ✅ Success/error messages

### 6. Mobile Integration Tests

**File**: `mobile/test/features/payments/data/earnings_repository_test.dart`

#### Repository Method Tests
- ✅ `getEarningsSummary()` returns correct data
  - Fetches from Firestore user.paymentDetails
  - Handles missing data gracefully
- ✅ `getTransactionsStream()` returns live updates
  - Filters by tutorId
  - Orders by createdAt descending
- ✅ `getPayoutRequestsStream()` returns live updates
  - Filters by tutorId
  - Orders by requestedAt descending
- ✅ `requestPayout()` makes API call
  - Calls POST /api/v1/payments/tutor/request-payout
  - Includes Bearer token
  - Returns payoutId
- ✅ `updateBankDetails()` makes API call
  - Calls PUT /api/v1/payments/tutor/bank-details
  - Includes all required fields
  - Handles validation errors
- ✅ `getBankDetails()` fetches from Firestore
  - Returns BankDetails object or null

### 7. End-to-End Workflow Tests

**Flow 1: Complete Payment Workflow**
```
1. Student books tutor session (confirmed) → Booking created
2. Session completes → Booking status = "completed"
3. Backend triggered: Calculate payment
   - Gross: 100 SAR
   - Commission: 20 SAR (20%)
   - Tax: 5 SAR (Saudi)
   - Net: 75 SAR
4. Create PaymentTransaction in Firestore
5. Update user.paymentDetails.pendingBalance += 75 SAR
6. Tutor views EarningsScreen
   - Sees +75 SAR pending balance
   - Sees transaction in history
7. Tutor requests payout (75 SAR)
8. PayoutRequest created (status: pending)
9. Admin reviews and approves
10. Status → "processing"
11. Backend processes transfer
12. Status → "completed"
13. Email sent to tutor with tracking number
```

**Flow 2: Lesson Cancellation with Refund**
```
1. Booking exists (status: confirmed, payment calculated)
2. Student/Tutor cancels within 24h
3. Backend triggered: Issue refund
   - Original gross amount returned to pendingBalance
   - Refund transaction created
4. Tutor sees refund in transaction history
5. Net earnings reduced appropriately
```

**Flow 3: Bank Details Update & Verification**
```
1. Tutor accesses Bank Account tab
2. Opens modal to add account
3. Enters: SA2410000100001120000100, Ahmed Ali, Bank Name, SA
4. POST to /api/v1/payments/tutor/bank-details
5. Backend validates IBAN format
6. Stores in Firestore user.paymentDetails.bankAccount
7. Status: "pending_verification"
8. Admin verifies in backend
9. Status: "verified"
10. Tutor can now request payouts
```

## Test Data Requirements

### Test Tutors
```javascript
{
  uid: "tutor1",
  email: "tutor1@test.com",
  displayName: "Test Tutor 1",
  role: "tutor",
  paymentDetails: {
    totalEarnings: 1000,
    pendingBalance: 250,
    paidOut: 750,
    thisMonthEarnings: 500,
    commissionRate: 0.2,
    currency: "SAR",
    bankAccount: {
      iban: "SA2410000100001120000100",
      accountHolder: "Test Tutor 1",
      bankName: "AlAhli Bank",
      country: "SA",
      verified: true
    }
  }
}
```

### Test Transactions
```javascript
{
  id: "txn1",
  tutorId: "tutor1",
  bookingId: "booking1",
  studentName: "Ahmed",
  grossAmount: 100,
  commissionAmount: 20,
  netAmount: 75,
  taxAmount: 5,
  currency: "SAR",
  paymentType: "lesson_completion",
  createdAt: Timestamp.now(),
  description: "Lesson: Mathematics - 1 hour"
}
```

### Test Payout Requests
```javascript
{
  id: "payout1",
  tutorId: "tutor1",
  amount: 250,
  currency: "SAR",
  status: "pending",
  requestedAt: Timestamp.now(),
  processedAt: null,
  completedAt: null,
  trackingNumber: null,
  rejectionReason: null,
  bankDetails: {
    iban: "SA2410000100001120000100",
    accountHolder: "Test Tutor 1",
    bankName: "AlAhli Bank",
    country: "SA",
    verified: true
  }
}
```

## Success Criteria

### Must Pass (Critical)
- ✅ All commission calculations are accurate
- ✅ Tax applied correctly by country
- ✅ IBAN validation prevents invalid accounts
- ✅ Payout workflow completes end-to-end
- ✅ Firestore security rules prevent unauthorized access
- ✅ Mobile UI displays data correctly
- ✅ API endpoints respond with correct status codes
- ✅ Errors handled gracefully with user-friendly messages

### Should Pass (Important)
- ✅ Pagination works (transactions, payouts)
- ✅ Real-time updates work (Firestore streams)
- ✅ Email notifications sent (payout approved/completed)
- ✅ Admin features work (approve/reject/complete)
- ✅ Search/filter functionality works
- ✅ Data validation at all layers

### Nice to Have
- ✅ Export to CSV functionality
- ✅ Analytics dashboard (admin)
- ✅ Webhook integrations (for bank transfers)
- ✅ Automatic retry logic for failed payouts

## Test Execution Order

1. **Unit Tests** (1-2 hours)
   - Payment service calculations
   - IBAN validation
   - Tax calculations

2. **Integration Tests** (2-3 hours)
   - Firestore operations
   - API endpoints
   - Database constraints

3. **UI Tests** (1-2 hours)
   - Mobile widgets
   - Web pages
   - User interactions

4. **End-to-End Tests** (2-3 hours)
   - Complete workflows
   - Error scenarios
   - Edge cases

## Reporting

After all tests complete:
- Generate test coverage report
- Document any failures and fixes
- Create test summary document
- Mark Phase 4 as COMPLETE

## Notes

- All tests run against staging Firebase project first
- Production payment testing happens in Phase 5 (webhooks)
- Payment amounts are in actual currency units (e.g., SAR, AED)
- Timestamps must be in UTC for consistency
- Email templates tested separately in Phase 5
