# Tutor Verification System - Implementation Plan
## December 8, 2025

---

## 📋 Executive Summary

**Current Problem**: Tutors can immediately publish and accept bookings after registration with no verification process.

**Solution**: Implement a multi-stage verification workflow where tutors cannot publish/accept bookings until they're verified by admins.

**Timeline**: 2-3 days for full implementation
**Complexity**: Medium (5 main components)

---

## 🔍 Current System Analysis

### Current Flow (INSECURE)
```
1. User clicks "Become a Tutor" on web
2. Sets role to 'tutor' in Firestore (become-tutor/page.tsx line 43)
3. Immediately appears on tutors list (verified: false by default)
4. Can create courses and accept bookings immediately
5. NO admin oversight
```

### Vulnerabilities
- ❌ No educational credential verification
- ❌ No background checks
- ❌ No quality assurance
- ❌ Unqualified tutors can teach students
- ❌ Legal/compliance risk
- ❌ No audit trail

---

## ✅ Proposed Verification System

### **Verification States**
```
┌─────────────────────────────────────────────┐
│  New Registration                            │
│  (verificationStatus: 'pending')            │
└────────────────────┬────────────────────────┘
                     │
                     ├─→ Admin Reviews ←─┐
                     │                    │
                     │         ┌──────────┴──────────┐
                     │         │                     │
                ┌────▼─────┐ ┌─▼────────┐ ┌────────▼──┐
                │ APPROVED  │ │ REJECTED │ │ NEED INFO │
                │(verified) │ │ (denied) │ │ (pending) │
                └────┬─────┘ └─┬────────┘ └────────┬──┘
                     │         │                   │
          Can teach  │         │ Can't teach       │
                     │         │ Can reapply       │ Resubmit docs
                     │         │                   │
                     ▼         ▼                   ▼
              Active Tutor  Blocked Account   Needs Revision
```

### **Database Schema Changes**

#### Users Collection (Add Fields)
```typescript
{
  uid: string;
  role: 'student' | 'tutor' | 'admin';
  
  // NEW VERIFICATION FIELDS
  verificationStatus: 'pending' | 'approved' | 'rejected' | 'info_needed';
  verificationSubmittedAt: timestamp;
  verificationReviewedAt: timestamp;
  verificationReviewedBy: string; // admin uid
  verificationRejectionReason: string; // if rejected
  
  // VERIFICATION DOCUMENTS
  verificationDocuments: {
    educationCredential: {
      url: string;
      uploadedAt: timestamp;
      status: 'pending' | 'approved' | 'rejected';
    };
    teachingCertificate: {
      url: string;
      uploadedAt: timestamp;
      status: 'pending' | 'approved' | 'rejected';
    };
    idProof: {
      url: string;
      uploadedAt: timestamp;
      status: 'pending' | 'approved' | 'rejected';
    };
  };
  
  // PROFILE (Only visible/editable if verified)
  publishedProfile: boolean; // Can only publish if verified
  accountLocked: boolean; // If rejected/suspicious
}
```

---

## 🛠️ Implementation Steps

### **PHASE 1: Backend Setup (1 day)**

#### 1.1 Update Firebase Security Rules
```
Location: firestore.rules

// Allow tutors to see only THEIR profile if unverified
match /users/{userId} {
  allow read: if request.auth.uid == userId;
  allow write: if request.auth.uid == userId && resource.data.role != 'admin';
  
  // Prevent unverified tutors from publishing
  allow update: if request.auth.uid == userId && 
                   (resource.data.verificationStatus == 'approved' || 
                    !('publishedProfile' in request.resource.data));
}

// Tutors list - only show verified tutors
match /users {
  allow list: if request.query.where('role', '==', 'tutor') && 
                  request.query.where('verificationStatus', '==', 'approved');
}
```

#### 1.2 Create Admin Collection for Verification Queue
```firestore
/admin/verificationQueue/{tutorId}
{
  tutorId: string;
  tutorName: string;
  tutorEmail: string;
  submittedAt: timestamp;
  status: 'pending' | 'approved' | 'rejected' | 'info_needed';
  documentsReview: {
    educationCredential: 'approved' | 'rejected' | 'pending';
    teachingCertificate: 'approved' | 'rejected' | 'pending';
    idProof: 'approved' | 'rejected' | 'pending';
  };
  notes: string; // Admin notes
  reviewedBy: string; // admin uid
  createdAt: timestamp;
}
```

#### 1.3 Create Backend Function for Verification
**File**: `backend/src/controllers/verification.controller.ts`
```typescript
// Admin-only endpoint to approve/reject tutors
POST /api/admin/verify-tutor
  - tutorId (required)
  - status: 'approved' | 'rejected' | 'info_needed' (required)
  - rejectionReason (if rejected)
  - notes: string (admin notes)

PUT /api/admin/verify-tutor/:tutorId
  - Update verification status
  - Trigger email notifications
  - Update Firestore records

GET /api/admin/verification-queue
  - Get all pending verifications
  - Pagination support
  - Filter by status
```

---

### **PHASE 2: Web App Updates (1 day)**

#### 2.1 Update "Become a Tutor" Flow
**File**: `web/app/[locale]/become-tutor/page.tsx`

**Changes**:
- Add verification documents upload section (educationCredential, teachingCertificate, idProof)
- Change initial `verificationStatus` to `'pending'` instead of allowing immediate publish
- Show status badge: "⏳ Pending Verification"
- Disable course creation until verified
- Add messages explaining verification timeline

**New UI Components**:
- Document upload widgets (drag-drop)
- Verification status display
- Timeline showing "What happens next"
- Email notifications opt-in

#### 2.2 Add Tutor Dashboard Verification Banner
**File**: `web/app/[locale]/tutor-dashboard/page.tsx`

**Changes**:
- Show verification status prominently at top
  - 🟡 Pending: "Your profile is under review. We'll notify you within 48 hours."
  - 🔴 Rejected: "Your application was rejected. [See Reason]. Reapply?"
  - 🟢 Approved: "Your profile is verified! ✓"
- Disable publishing features if not verified
- Show "View verification status" link
- Display rejection reasons with reapplication option

#### 2.3 Create Admin Panel Page
**File**: `web/app/[locale]/admin/verification-queue/page.tsx` (NEW)

**Features**:
- List of pending tutor verifications
- Expandable view showing:
  - Tutor profile (name, email, credentials)
  - Uploaded documents (clickable/downloadable)
  - Education verification
  - Teaching certificate review
  - ID proof verification
- Action buttons:
  - ✅ Approve
  - ❌ Reject (with reason required)
  - ⚠️ Request More Info
- Filter tabs:
  - Pending (default)
  - Approved
  - Rejected
  - Info Needed
- Notes section for admin comments
- Auto-notification system

#### 2.4 Create Verification Status Page
**File**: `web/app/[locale]/verification-status/page.tsx` (NEW)

**Features**:
- Shows current verification status
- Timeline of what was submitted
- Document status (approved/rejected individually)
- Rejection reasons (if applicable)
- Resubmit button
- Contact support link

---

### **PHASE 3: Mobile App Updates (1 day)**

#### 3.1 Update Tutor Registration (Mobile)
**File**: `mobile/lib/features/auth/tutor_registration_screen.dart` (NEW)

**Changes**:
- Add document upload section in "Become a Tutor" flow
- Camera/file picker for education credentials
- Document preview before submission
- Explanation of why verification is needed
- Verification status screen after submission

#### 3.2 Update Home & Profile Screens
**File**: `mobile/lib/features/home/presentation/tutor_home_screen.dart`

**Changes**:
- Show verification status banner at top
- Hide "Create Course" / "Publish Profile" buttons if unverified
- Show "Verification Pending" state with estimated timeline
- Add verification status page link

#### 3.3 Add Verification Check in Router
**File**: `mobile/lib/router.dart`

**Changes**:
- Redirect unverified tutors to verification status screen
- Prevent access to course creation if unverified
- Prevent publishing profile if unverified

---

### **PHASE 4: Email Notifications (½ day)**

#### 4.1 Email Templates
**Files**: `backend/src/emails/`

Create 5 email templates:

1. **verification-submitted.html**
   - Confirmation of submission
   - Timeline: "We review applications within 48 hours"
   - What to expect next
   - FAQ link

2. **verification-approved.html**
   - 🎉 Congratulations! Your profile is verified
   - You can now: create courses, accept bookings, set availability
   - Next steps: Complete your profile
   - Button: "Go to Dashboard"

3. **verification-rejected.html**
   - ❌ We couldn't approve your application
   - Reason: [specific reason]
   - What went wrong (detailed)
   - Option to reapply with corrections
   - Contact support link

4. **verification-info-needed.html**
   - ⚠️ We need more information
   - Specific documents/info needed
   - Resubmit link
   - Timeline

5. **verification-reminder.html**
   - Reminder after 24 hours: "Your application is being reviewed"
   - FAQ: Common rejection reasons
   - Help link

#### 4.2 Email Service
**File**: `backend/src/services/email.service.ts`

```typescript
sendVerificationSubmittedEmail(tutorEmail, tutorName)
sendVerificationApprovedEmail(tutorEmail, tutorName)
sendVerificationRejectedEmail(tutorEmail, tutorName, reason)
sendVerificationInfoNeededEmail(tutorEmail, tutorName, missingDocs)
```

---

### **PHASE 5: Security & Compliance (½ day)**

#### 5.1 Document Storage Security
**File**: `backend/src/config/storage.config.ts`

```typescript
- Upload to Firebase Storage: /verification-documents/{tutorId}/
- Set 90-day expiration (auto-delete after verification)
- Encryption at rest
- Access only by verified admins
- Audit logging of access
- GDPR-compliant deletion
```

#### 5.2 Admin Access Control
**Firestore Rules**:
```
// Only admins can access verification queue
match /admin/verificationQueue/{docId} {
  allow read: if request.auth.token.role == 'admin';
  allow write: if request.auth.token.role == 'admin';
}

// Only admins can view verification documents
match /verificationDocuments/{docId} {
  allow read: if request.auth.token.role == 'admin' ||
                 request.auth.uid == resource.data.tutorId;
}
```

#### 5.3 Audit Trail
**Collection**: `/admin/auditLog`
```typescript
{
  action: 'tutor_verified' | 'tutor_rejected' | 'tutor_info_needed';
  tutorId: string;
  adminId: string;
  timestamp: timestamp;
  reason: string;
  previousStatus: string;
  newStatus: string;
}
```

---

## 📊 Verification Criteria

**Approval Checklist**:
- ✅ Valid education credential (degree/diploma)
- ✅ Teaching certificate or equivalent
- ✅ Government ID proof
- ✅ Professional email (not free email preferred)
- ✅ Complete profile (bio, subjects, rates)
- ✅ No blacklist/fraud history
- ✅ Age verification (18+)
- ✅ Curriculum expertise match

**Auto-Reject Reasons**:
- ❌ Incomplete documents
- ❌ Blurry/illegible documents
- ❌ Expired credentials
- ❌ No teaching credential
- ❌ Blacklisted name/email
- ❌ Suspicious activity pattern

---

## 📱 User Messaging

### For Tutors (Before Verification)
```
🟡 PENDING VERIFICATION
Your profile is being reviewed. This typically takes 24-48 hours.
You'll receive an email when your verification is complete.

While you're waiting:
• Complete your profile information
• Add more subjects you can teach
• Set your availability

Not verified? You cannot:
• Create courses
• Accept student bookings
• Publish your profile
```

### For Admins
```
Verification Queue: 5 pending
├─ Ahmed Khalid (📧 ahmed@example.com) - 2 hours ago
├─ Fatima Ahmed (📧 fatima@example.com) - 5 hours ago
├─ Mohammed Hassan (📧 hassan@example.com) - 12 hours ago
├─ Sara Ibrahim (📧 sara@example.com) ⚠️ INFO NEEDED - 24 hours ago
└─ Layla Mohammed (📧 layla@example.com) ❌ REJECTED - 48 hours ago
```

---

## 🚀 Rollout Strategy

### **Week 1: Soft Launch**
- Enable verification system for NEW tutors only
- Existing tutors auto-approved (verificationStatus: 'approved')
- 7-day notice email to existing tutors about upcoming changes

### **Week 2: Full Enforcement**
- All tutors must be verified
- Unverified tutors see maintenance message
- Admin verification panel goes live
- Email notifications active

### **Week 3: Monitoring**
- Track approval rates
- Identify bottlenecks
- Adjust criteria as needed
- Gather tutor feedback

---

## 📈 Success Metrics

| Metric | Target | How to Measure |
|--------|--------|-----------------|
| Avg Verification Time | < 48 hours | Timestamp difference in DB |
| Approval Rate | 80-90% | Approved / Total Applications |
| User Satisfaction | > 4.5/5 | Post-verification survey |
| Document Quality | 95% first-time acceptable | Rejection reasons tracking |
| Admin Throughput | 10 tutors/hour | Time logs |

---

## 🔐 Security Checklist

- [ ] Firestore rules updated and tested
- [ ] Document storage encrypted
- [ ] Admin authentication required
- [ ] Audit logging enabled
- [ ] Email validation working
- [ ] Rate limiting on document uploads
- [ ] GDPR compliance (data deletion)
- [ ] 2FA for admin accounts
- [ ] Document expiration policy
- [ ] Backup of verification records

---

## 💰 Cost Impact

| Component | Est. Cost | Notes |
|-----------|-----------|-------|
| Firebase Storage (docs) | +$5-10/month | 1000 docs @ 2MB avg |
| Firestore reads/writes | +$3-5/month | Verification queries |
| Email service | +$10/month | Mandrill/SendGrid |
| Admin labor | +40 hrs | Initial setup + ongoing |
| **Total Monthly** | **+$18-25** | Minimal impact |

---

## 📝 Implementation Checklist

- [ ] **Phase 1**: Firestore schema & rules updated
- [ ] **Phase 1**: Backend verification API created
- [ ] **Phase 2**: Web "Become Tutor" flow updated
- [ ] **Phase 2**: Tutor dashboard verification banner added
- [ ] **Phase 2**: Admin verification panel created
- [ ] **Phase 3**: Mobile tutor registration updated
- [ ] **Phase 3**: Mobile router verification checks added
- [ ] **Phase 4**: Email templates created
- [ ] **Phase 4**: Email service integrated
- [ ] **Phase 5**: Security rules tested
- [ ] **Phase 5**: Audit logging implemented
- [ ] Testing: End-to-end workflow testing
- [ ] Testing: Admin panel functionality
- [ ] Testing: Email delivery
- [ ] Documentation: Admin manual
- [ ] Documentation: Tutor FAQ
- [ ] Deployment: Soft launch (existing tutors auto-approved)
- [ ] Monitoring: Approval rates and times
- [ ] Feedback: Collect user feedback
- [ ] Optimization: Adjust criteria based on feedback

---

## ⏰ Timeline Summary

```
Day 1 (Today):
├─ Set up Firestore schema changes
├─ Update security rules
└─ Create backend verification API

Day 2:
├─ Update web "Become Tutor" flow
├─ Create admin verification panel
├─ Create verification status page
└─ Add email notification service

Day 3:
├─ Update mobile tutor registration
├─ Add verification checks in router
├─ End-to-end testing
└─ Deploy with soft launch

Week 2:
├─ Monitor verification queue
├─ Admin training
├─ Collect feedback
└─ Full enforcement

Week 3+:
├─ Optimize based on metrics
├─ Adjust criteria
└─ Continuous improvement
```

---

## 🤔 FAQs for Tutors

**Q: How long is verification?**
A: 24-48 hours typically

**Q: What documents do I need?**
A: Education credential, teaching certificate, ID proof

**Q: Can I start teaching before verification?**
A: No, verification is required before publishing

**Q: What if my application is rejected?**
A: You'll receive specific reasons and can reapply with corrections

**Q: How do I know the status?**
A: Check the verification status page or email notifications

---

## 🎯 Next Steps

1. **Review & Approve**: Confirm this plan with team
2. **Create Tasks**: Break down into JIRA/GitHub issues
3. **Assign Resources**: Allocate frontend, backend, admin
4. **Start Phase 1**: Begin with database schema changes
5. **Communicate**: Notify tutors about upcoming changes

---

**Plan Created**: December 8, 2025
**Estimated Duration**: 3 days development + 1 week soft launch
**Priority**: 🔴 HIGH - Security & Compliance Critical
