# Phase 1 Deployment Checklist

**Status**: Ready for Production  
**Date**: December 8, 2025  
**Commit**: 6215a86+

---

## ✅ Completed Steps

### 1. Code Integration
- [x] Added payment routes to Express app (`backend/src/index.ts`)
- [x] Payment service created (`PaymentProcessingService`)
- [x] Payment controller created (`PaymentController`)
- [x] Payment routes created (`payment.routes.ts`)
- [x] All TypeScript code compiles successfully

### 2. Security Rules
- [x] Updated `firestore.rules` with payment collections
- [x] Added security rules for:
  - [x] `paymentTransactions` (immutable, read by owner/admin)
  - [x] `tutorPayouts` (admin approval workflow)
  - [x] `platformCommissions` (admin only analytics)
  - [x] User payment details (tutor can update bank, admin controls earnings)

### 3. Database Initialization
- [x] Ran `initPaymentSystem.ts` script
- [x] Created `config/payment` document with:
  - [x] Platform commission: 20%
  - [x] Minimum payout amounts (SAR: 100, AED: 100, USD: 20)
  - [x] Bank transfer fees (local: 0, domestic: 5, international: 25)
  - [x] Tax rates by country (SA: 0%, AE: 5%, KW: 0%)
- [x] Initialized 4 tutor profiles with payment details
- [x] Generated database index recommendations

---

## 📋 Pending Steps (Manual)

### Step 1: Create Firestore Indexes
**Time**: 5 minutes  
**Location**: Firebase Console > Firestore Database > Indexes

**Option A - Automatic (Recommended)**:
```bash
firebase deploy --only firestore:indexes
```

**Option B - Manual**:
Go to Firebase Console and create these 6 indexes:

#### Payment Transactions
1. **Index 1**: tutorId (Asc) + createdAt (Desc)
2. **Index 2**: status (Asc) + requestedAt (Desc)

#### Tutor Payouts
3. **Index 3**: tutorId (Asc) + requestedAt (Desc)
4. **Index 4**: status (Asc) + requestedAt (Desc)

#### Platform Commissions
5. **Index 5**: date (Asc)
6. **Index 6**: date (Desc)

**Verification**: Indexes typically build in 5-15 minutes. Check Firebase Console to confirm all are in "Enabled" state.

---

### Step 2: Deploy Firestore Rules
**Time**: 2 minutes

```bash
firebase deploy --only firestore:rules
```

**Verification**: 
```bash
firebase firestore:rules:list
```

---

### Step 3: Configure Payment Gateway Webhook
**Time**: 10 minutes  
**Provider**: Stripe, Moyasar, or other payment processor

**Endpoint**: `https://api.talimi.app/api/v1/payments/webhook/payment-success`

**Required Parameters**:
```json
{
  "bookingId": "booking_123",
  "studentId": "student_uid",
  "tutorId": "tutor_uid",
  "amount": 200,
  "currency": "SAR",
  "paymentIntentId": "pi_1234567"
}
```

**Steps**:
1. Go to payment provider console
2. Create new webhook endpoint
3. Set URL to your API endpoint
4. Select events: `payment.success`, `payment.completed`
5. Test webhook with sample data
6. Verify webhook logs in Firebase

---

### Step 4: Test Payment Flow
**Time**: 15 minutes

#### 4a. Add Bank Details (Tutor)
```bash
curl -X PUT http://localhost:3000/api/v1/payments/tutor/bank-details \
  -H "Authorization: Bearer YOUR_TUTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "iban": "SA2310000000608010167519",
    "accountHolder": "Ahmed Al-Dosari",
    "bankName": "Saudi National Bank",
    "country": "SA",
    "currency": "SAR"
  }'
```

**Expected Response**:
```json
{
  "success": true,
  "message": "Bank details updated successfully",
  "bankAccount": {
    "iban": "SA2310000000608010167519",
    "accountHolder": "Ahmed Al-Dosari",
    "bankName": "Saudi National Bank",
    "country": "SA",
    "currency": "SAR",
    "verificationStatus": "verified",
    "verifiedAt": "2025-12-08T12:30:00Z"
  }
}
```

#### 4b. Record Payment (Admin/Webhook)
```bash
curl -X POST http://localhost:3000/api/v1/payments/webhook/payment-success \
  -H "Content-Type: application/json" \
  -d '{
    "bookingId": "booking_123",
    "studentId": "student_uid",
    "tutorId": "tutor_uid",
    "amount": 200,
    "currency": "SAR",
    "paymentIntentId": "pi_1234567"
  }'
```

**Expected Response**:
```json
{
  "success": true,
  "message": "Payment recorded successfully",
  "transactionId": "txn_123456",
  "tutorEarnings": 160,
  "platformCommission": 40
}
```

#### 4c. Check Tutor Balance
```bash
curl -X GET http://localhost:3000/api/v1/payments/tutor/payment-details \
  -H "Authorization: Bearer YOUR_TUTOR_TOKEN"
```

**Expected Response**:
```json
{
  "success": true,
  "paymentDetails": {
    "totalEarnings": 160,
    "totalPaidOut": 0,
    "pendingBalance": 160,
    "commissionRate": 20,
    "bankAccount": {
      "iban": "SA2310000000608010167519",
      "verificationStatus": "verified"
    }
  }
}
```

#### 4d. Request Payout (Tutor)
```bash
curl -X POST http://localhost:3000/api/v1/payments/tutor/request-payout \
  -H "Authorization: Bearer YOUR_TUTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 160,
    "currency": "SAR"
  }'
```

**Expected Response**:
```json
{
  "success": true,
  "message": "Payout request created",
  "payoutId": "payout_123",
  "status": "pending",
  "amount": 160
}
```

#### 4e. View Pending Payouts (Admin)
```bash
curl -X GET http://localhost:3000/api/v1/payments/admin/payouts/pending \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

**Expected Response**:
```json
{
  "success": true,
  "payouts": [
    {
      "id": "payout_123",
      "tutorId": "tutor_uid",
      "amount": 160,
      "currency": "SAR",
      "status": "pending",
      "requestedAt": "2025-12-08T13:45:00Z"
    }
  ],
  "total": 1
}
```

#### 4f. Approve Payout (Admin)
```bash
curl -X POST http://localhost:3000/api/v1/payments/admin/payouts/payout_123/approve \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "adminId": "admin_uid"
  }'
```

**Expected Response**:
```json
{
  "success": true,
  "message": "Payout approved",
  "payoutId": "payout_123",
  "status": "processing",
  "bankTransferId": "BT-1733662200000-abc123"
}
```

#### 4g. Complete Payout (Admin)
```bash
curl -X POST http://localhost:3000/api/v1/payments/admin/payouts/payout_123/complete \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "trackingNumber": "TRN123456789"
  }'
```

**Expected Response**:
```json
{
  "success": true,
  "message": "Payout marked as completed",
  "payoutId": "payout_123",
  "status": "completed",
  "trackingNumber": "TRN123456789"
}
```

---

## 🔍 Verification Checklist

### Backend
- [ ] Express app starts without errors
- [ ] GET `/health` returns 200 OK
- [ ] GET `/api/v1/payments/` returns 404 (not found, expected)

### Firestore
- [ ] All 6 indexes are created and "Enabled"
- [ ] Security rules are deployed
- [ ] `config/payment` document exists with correct data
- [ ] 4 tutors have `paymentDetails` initialized

### API Endpoints
- [ ] Tutor can add bank details (PUT)
- [ ] Admin webhook records payments (POST)
- [ ] Tutor can see balance (GET)
- [ ] Tutor can request payout (POST)
- [ ] Admin can view pending payouts (GET)
- [ ] Admin can approve payouts (POST)
- [ ] Admin can complete payouts (POST)

### Security
- [ ] Unauthenticated requests are rejected
- [ ] Tutors cannot see other tutors' transactions
- [ ] Tutors cannot approve payouts
- [ ] Non-admins cannot access admin endpoints
- [ ] Bank details can only be updated by owner
- [ ] Earnings cannot be modified by tutors

---

## 🚀 Production Deployment

### Pre-Deployment
1. [ ] All tests passing
2. [ ] All indexes created and enabled
3. [ ] Security rules deployed
4. [ ] Payment gateway webhook configured
5. [ ] Error monitoring configured (Sentry, etc.)
6. [ ] Database backups enabled

### Deployment
```bash
# 1. Commit changes
git add -A
git commit -m "feat: Phase 1 payment system deployment"

# 2. Deploy to production
firebase deploy --only firestore:rules,firestore:indexes

# 3. Restart backend service
# (depends on your hosting - AWS, Heroku, etc.)

# 4. Verify
curl https://api.talimi.app/health
```

### Post-Deployment
1. [ ] Monitor error logs (first hour)
2. [ ] Test full payment flow with staging data
3. [ ] Verify webhooks are being received
4. [ ] Check Firestore usage and costs
5. [ ] Confirm indexes are being used in queries

---

## 📞 Support

### Common Issues

**Issue**: Indexes not building
- **Solution**: Check Firebase Console for conflicts. Delete and recreate if needed.

**Issue**: IBAN validation failing
- **Solution**: Verify IBAN format for country (e.g., SA = 24 chars, AE = 23 chars)

**Issue**: Webhook not calling API
- **Solution**: Check payment gateway logs. Verify URL is correct. Test with curl.

**Issue**: Tutor can't request payout
- **Solution**: Verify bank details are added. Check pending balance >= minimum.

**Issue**: Transaction not appearing
- **Solution**: Check Firestore security rules are deployed. Verify user auth token.

---

## 📊 Next Steps

1. **Phase 2**: Build web UI for tutor dashboard and admin panel
2. **Phase 3**: Build mobile UI for earnings screen
3. **Phase 4**: Integrate with real bank transfer API (Stripe Connect, WISE, etc.)
4. **Phase 5**: Email notifications for payout status changes

---

**Status**: 🟢 Ready for Production  
**Files Created**: 5 backend files + 2 config files  
**Testing**: 7 integration test cases provided  
**Estimated Time to Deploy**: 30 minutes (with Firebase CLI installed)
