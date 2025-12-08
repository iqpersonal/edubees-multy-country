# Instructions for Generating Android Release Keystore

## CRITICAL: Keep your keystore SECURE and NEVER commit to git!

### 1. Generate the Keystore

Run this command (requires Java JDK):

```bash
keytool -genkey -v -keystore release-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```

You'll be prompted for:
- Keystore password (remember this!)
- Key password (can be same as keystore password)
- Your name/organization details

### 2. Move the Keystore

```bash
# Place the generated file here:
mobile/android/app/release-keystore.jks
```

### 3. Create key.properties

```bash
# Create this file:
mobile/android/key.properties

# With these contents:
storeFile=release-keystore.jks
storePassword=YOUR_KEYSTORE_PASSWORD
keyAlias=upload
keyPassword=YOUR_KEY_PASSWORD
```

### 4. Verify .gitignore

Ensure these lines are in `.gitignore`:
```
**/key.properties
**/release-keystore.jks
**/*.keystore
**/*.jks
```

### 5. Backup Your Keystore SECURELY

⚠️ **IMPORTANT**: If you lose this keystore, you CANNOT update your app on Play Store!

Backup locations:
- Encrypted cloud storage (Google Drive, Dropbox with encryption)
- Password manager (1Password, LastPass)
- Secure company vault

### 6. Build Release APK

```bash
cd mobile
flutter build apk --release
```

## For Play Store Upload

Google Play requires an **upload key** for app signing. The keystore you generate is your upload key. Google will manage the final signing key.

Learn more: https://developer.android.com/studio/publish/app-signing
