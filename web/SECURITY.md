# SECURITY DOCUMENTATION - Talimi Platform

## Environment Variables Security

###  What's Secure
- .env.local is in .gitignore - will never be committed
- Real credentials removed from .env.example
- Firebase config validation added to fail fast on missing vars
- New error messages guide developers to proper setup

###  Migration Instructions

If you previously had credentials in .env.example:
1. Clear your git cache: \git rm --cached -r .\
2. Check if credentials exist in git history: \git log -p -- .env.example\ 
3. If found, use BFG Repo-Cleaner or git-filter-branch to remove
4. All developers must regenerate .env.local from .env.example

###  Setup Checklist

Before deploying to production:
- [ ] Copy .env.example to .env.local
- [ ] Fill in Firebase credentials from Firebase Console
- [ ] Fill in SMTP credentials for email service
- [ ] Verify .env.local is NOT committed to git
- [ ] Test Firebase connection on startup
- [ ] Never share .env.local in emails or chats
- [ ] Rotate Firebase API keys monthly
- [ ] Use environment-specific Firebase projects

###  Environment Variables by Type

**Public (safe in .env.example):**
- NEXT_PUBLIC_FIREBASE_* (Firebase allows public API keys)
- NEXT_PUBLIC_AGORA_APP_ID (can be restricted by IP)
- NEXT_PUBLIC_API_URL (internal service URL)

**Secret (NEVER in git, use .env.local only):**
- SMTP credentials
- Firebase service account keys
- API signing keys
- Admin tokens

###  Emergency Actions

If credentials leaked:
1. Immediately rotate all exposed keys in Firebase Console
2. Check Cloud Logging for suspicious activity
3. Update Firestore security rules to restrict access
4. Notify all users of potential breach
5. Force re-authentication
