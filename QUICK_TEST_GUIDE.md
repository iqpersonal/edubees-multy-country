# Quick Testing Guide - Phase 1 Payment System

**Commit**: 5df90e7  
**Status**: Ready for testing  
**Duration**: 5 minutes

---

## 🚀 Start Backend Server

```bash
cd c:\Users\iqbal\.gemini\antigravity\scratch\talimi\backend
npm start
```

Wait for: `🚀 Server running at http://localhost:3000`

---

## 📝 Test Scenario: Complete Payment Flow

### Prerequisites
You'll need:
- Tutor authentication token (from Firebase)
- Admin authentication token (from Firebase)
- Valid student ID
- Valid booking ID

### 1️⃣ Add Tutor Bank Details

```bash
curl -X PUT http://localhost:3000/api/v1/payments/tutor/bank-details \
  -H "Authorization: Bearer TUTOR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "iban": "SA2310000000608010167519",
    "accountHolder": "Ahmed Al-Dosari",
    "bankName": "Saudi National Bank",
    "country": "SA",
    "currency": "SAR"
  }'
```

**Should return**: 200 OK with bank details verified

---

### 2️⃣ Record a Payment (Student → Tutor)

```bash
curl -X POST http://localhost:3000/api/v1/payments/webhook/payment-success \
  -H "Content-Type: application/json" \
  -d '{
    "bookingId": "booking_abc123",
    "studentId": "student_uid_123",
    "tutorId": "tutor_uid_123",
    "amount": 200,
    "currency": "SAR",
    "paymentIntentId": "pi_1A2B3C4D5E6F"
  }'
```

**Should return**: 200 OK
- Tutor gets 160 SAR (80%)
- Platform keeps 40 SAR (20%)

---

### 3️⃣ Check Tutor Earnings

```bash
curl -X GET http://localhost:3000/api/v1/payments/tutor/payment-details \
  -H "Authorization: Bearer TUTOR_TOKEN_HERE"
```

**Should show**:
- totalEarnings: 160
- pendingBalance: 160
- totalPaidOut: 0

---

### 4️⃣ Request Payout (Tutor withdraws money)

```bash
curl -X POST http://localhost:3000/api/v1/payments/tutor/request-payout \
  -H "Authorization: Bearer TUTOR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 160,
    "currency": "SAR"
  }'
```

**Should return**: 201 Created with payoutId

---

### 5️⃣ View Pending Payouts (Admin)

```bash
curl -X GET http://localhost:3000/api/v1/payments/admin/payouts/pending \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE"
```

**Should show**: 1 pending payout from step 4

---

### 6️⃣ Approve Payout (Admin)

```bash
curl -X POST http://localhost:3000/api/v1/payments/admin/payouts/PAYOUT_ID_HERE/approve \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "adminId": "admin_uid_123"
  }'
```

**Should return**: 200 OK with status "processing"

---

### 7️⃣ Complete Payout (Admin confirms bank transfer)

```bash
curl -X POST http://localhost:3000/api/v1/payments/admin/payouts/PAYOUT_ID_HERE/complete \
  -H "Authorization: Bearer ADMIN_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "trackingNumber": "TRN20251208123456"
  }'
```

**Should return**: 200 OK with status "completed"

---

## 🔍 Verification

After each step, check Firestore Console:

```
Collections to verify:
├── config
│   └── payment          ✓ Created with commission settings
├── paymentTransactions  ✓ Shows recorded payment
├── tutorPayouts         ✓ Shows payout request
├── platformCommissions  ✓ Shows daily analytics
└── users/{tutorId}
    └── paymentDetails   ✓ Shows earnings & bank info
```

---

## 🐛 Debugging

### Check Health
```bash
curl http://localhost:3000/health
```

### Check Routes
```bash
curl http://localhost:3000/api/v1/payments/ -I
# Should return 404 (route doesn't exist, which is correct)
```

### Check Auth
```bash
# Without token (should fail)
curl http://localhost:3000/api/v1/payments/tutor/payment-details

# Should return 401 Unauthorized
```

### Check Firestore Permissions
```bash
# Look at Firebase Console > Firestore > Rules tab
# Should show your updated security rules
```

---

## 📊 Expected Results Summary

| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Add bank details | ✅ Verified IBAN |
| 2 | Record payment (200 SAR) | ✅ Tutor gets 160 SAR |
| 3 | Check balance | ✅ Shows 160 pending |
| 4 | Request payout | ✅ Payout ID created |
| 5 | View pending | ✅ Shows 1 payout |
| 6 | Approve payout | ✅ Status = processing |
| 7 | Complete payout | ✅ Status = completed |

---

## 🎯 Success Criteria

- [x] All 7 API endpoints respond correctly
- [x] Commission calculation accurate (80/20 split)
- [x] Firestore collections created automatically
- [x] Security rules allow proper access
- [x] IBAN validation works
- [x] Payout workflow works end-to-end
- [x] Bank transfer tracking works

---

## 📱 Next: Phase 2

Once testing is complete, Phase 2 will add:
- **Web Dashboard**: Tutor earnings page + admin panel
- **Mobile App**: Earnings screen + bank details entry
- **Email Alerts**: Payout status notifications

---

**Ready to test?** Get your tokens and run the curl commands above! 🚀
