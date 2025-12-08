# 🪝 Payment Webhook Configuration Guide

**Status**: Firestore indexes ✅ and rules ✅ deployed  
**Next Step**: Configure webhook to receive payments  

---

## 📍 Your API Endpoint

Your payment webhook endpoint is:
```
https://api.talimi.app/api/v1/payments/webhook/payment-success
```

**Replace `api.talimi.app` with your actual domain**

---

## 🔧 Payment Provider Setup

Choose your payment provider and follow the steps:

---

## 1️⃣ Stripe Configuration

### Get Your Webhook Secret

1. Go to: https://dashboard.stripe.com
2. Sign in
3. Go to: Developers → Webhooks
4. Click "Add endpoint"
5. Endpoint URL: `https://YOUR_DOMAIN/api/v1/payments/webhook/payment-success`
6. Select Events:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed` (for error handling)
7. Click "Add endpoint"
8. You'll see a Webhook Signing Secret → **Save this!**

### Add Secret to Your Code

In your backend `.env` file:
```
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxx
```

### Test Webhook

In Stripe Dashboard → Webhooks:
1. Click your webhook
2. Scroll down to "Events"
3. Click "Send test event"
4. Select `payment_intent.succeeded`
5. Check your backend logs for: `Webhook received`

---

## 2️⃣ Moyasar Configuration

### Get Your Integration Key

1. Go to: https://dashboard.moyasar.com
2. Sign in
3. Go to: Settings → Webhooks
4. Click "Add Webhook"
5. Webhook URL: `https://YOUR_DOMAIN/api/v1/payments/webhook/payment-success`
6. Select Events:
   - `payment.completed`
   - `payment.failed`
7. Click "Save"
8. Note the Webhook Secret → **Save this!**

### Add Secret to Your Code

In your backend `.env` file:
```
MOYASAR_WEBHOOK_SECRET=your_webhook_secret
```

### Test Webhook

In Moyasar Dashboard → Webhooks:
1. Click your webhook
2. Click "Send test event"
3. Select `payment.completed`
4. Check your backend logs for: `Webhook received`

---

## 3️⃣ Other Payment Providers

For Paypal, Square, etc., follow similar steps:
1. Go to payment provider dashboard
2. Find Webhooks or Integrations section
3. Add new webhook
4. URL: `https://YOUR_DOMAIN/api/v1/payments/webhook/payment-success`
5. Events: payment.completed or similar
6. Save webhook
7. Note any signing secret
8. Test with sample event

---

## 📋 Payment Data Format

When your payment provider sends a webhook, the API expects:

```json
{
  "bookingId": "booking_12345",
  "studentId": "student_uid",
  "tutorId": "tutor_uid",
  "amount": 200,
  "currency": "SAR",
  "paymentIntentId": "stripe_or_moyasar_id"
}
```

**Your payment provider → Your mapper → Our API**

You may need a middleware function to map provider data to this format.

---

## 🔐 Webhook Security

### Verify Webhook Signature

Your webhook should verify the signature to prevent fake requests.

**Stripe Example**:
```typescript
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const sig = req.headers['stripe-signature'];
const event = stripe.webhooks.constructEvent(
  req.rawBody, 
  sig, 
  process.env.STRIPE_WEBHOOK_SECRET
);
```

**Moyasar Example**:
```typescript
import crypto from 'crypto';

const signature = req.headers['x-moyasar-signature'];
const hash = crypto
  .createHmac('sha256', process.env.MOYASAR_WEBHOOK_SECRET)
  .update(req.rawBody)
  .digest('hex');

if (signature !== hash) {
  return res.status(401).json({ error: 'Invalid signature' });
}
```

---

## 🧪 Test Webhook Locally

### Option 1: Use ngrok (Recommended)

```bash
# Install ngrok
choco install ngrok

# Start ngrok tunnel
ngrok http 3000

# You'll see:
# https://abc123def456.ngrok.io -> http://localhost:3000

# Use this URL in your payment provider:
# https://abc123def456.ngrok.io/api/v1/payments/webhook/payment-success
```

### Option 2: Deploy to Staging

Deploy your backend to a staging server with a real domain.

### Option 3: Use Provider's Test Mode

Most providers have test mode. Use test cards:
- **Stripe**: `4242 4242 4242 4242`
- **Moyasar**: `5123456789012346`

---

## ✅ Webhook Testing Checklist

- [ ] Webhook endpoint is publicly accessible
- [ ] Webhook signed secret is stored in .env
- [ ] Webhook signature is validated
- [ ] Test event sends successfully
- [ ] Backend logs show webhook received
- [ ] Payment data is correct in Firestore
- [ ] Tutor balance is updated
- [ ] Commission is calculated correctly

---

## 🐛 Troubleshooting Webhooks

### Problem: Webhook not sending

**Solution**:
1. Check endpoint URL is correct (no typos)
2. Check endpoint is publicly accessible (not localhost)
3. Check firewall/network not blocking requests
4. Check payment provider logs for errors

### Problem: Webhook returning error

**Solution**:
1. Check backend logs for error message
2. Verify Firestore security rules allow writes
3. Verify authentication is working
4. Check data format matches expectations

### Problem: Payment recorded but balance not updated

**Solution**:
1. Check Firestore rules are deployed
2. Check tutorId is valid
3. Check paymentDetails exist on user document
4. Try manual test: `npm run test:payment`

---

## 📊 Expected Webhook Flow

```
Payment Provider (Stripe/Moyasar)
        ↓
Student clicks "Pay Now"
        ↓
Provider processes payment
        ↓
Provider sends webhook
        ↓
Your API: /webhook/payment-success
        ↓
Validate signature
        ↓
Extract data: bookingId, studentId, tutorId, amount, currency
        ↓
PaymentProcessingService.recordPaymentTransaction()
        ↓
Database Updated:
├── Create paymentTransaction record
├── Update tutor earnings
├── Update tutor pendingBalance
└── Record analytics
        ↓
Return 200 OK
        ↓
Provider marks webhook as delivered
```

---

## 🎯 Next Steps

1. **Configure Webhook**
   - Choose payment provider
   - Add webhook endpoint
   - Save signing secret in .env
   - Test with sample event

2. **Run Tests** (once webhook is configured)
   ```bash
   cd backend
   npm start
   # Then run tests from QUICK_TEST_GUIDE.md
   ```

3. **Monitor Logs**
   - Check backend logs for webhook requests
   - Check Firestore for created records
   - Check tutor balance updates

4. **Go Live**
   - Test with real student account
   - Process real payment
   - Verify money in Firestore
   - Test tutor withdrawal

---

## 📞 Support

Need help setting up webhooks?

Check these files:
- `DEPLOY_NOW.md` - Deployment steps
- `QUICK_TEST_GUIDE.md` - Testing guide
- Payment provider documentation

---

**Status**: Firestore indexes ✅  
**Status**: Security rules ✅  
**Status**: Webhook config ⏳ (Configure now)  
**Status**: Testing ⏳ (After webhook is configured)  

Once webhook is configured, run tests from `QUICK_TEST_GUIDE.md`! 🚀
