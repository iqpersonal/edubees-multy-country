# Android Keystore Setup Guide

## Prerequisites
- Java Development Kit (JDK) installed
- Command line access

## Step-by-Step Keystore Generation

### Step 1: Verify Java Installation
First, check if `keytool` is available:
```bash
keytool -version
```

If not found, install JDK from: https://www.oracle.com/java/technologies/downloads/

### Step 2: Generate Keystore
Run this command (you'll be prompted for information):

```bash
keytool -genkey -v -keystore c:\Users\iqbal\.gemini\antigravity\scratch\talimi\mobile\android\app\upload-keystore.jks -storetype JKS -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```

### Step 3: Answer the Prompts
You'll be asked to provide:

1. **Keystore password**: Choose a strong password (e.g., minimum 8 characters)
   - Remember this! You'll need it later.
   - Example: `TalimiSecure2024!`

2. **Re-enter password**: Confirm the password

3. **First and last name**: Your name or organization name
   - Example: `Talimi Education`

4. **Organizational unit**: Your department or team
   - Example: `Development Team`

5. **Organization**: Your company name
   - Example: `Talimi`

6. **City/Locality**: Your city
   - Example: `Riyadh`

7. **State/Province**: Your state/province
   - Example: `Riyadh Province`

8. **Country code**: Two-letter country code
   - Example: `SA`

9. **Confirm information**: Type `yes`

10. **Key password**: Press Enter to use the same password as keystore, or enter a different one

### Step 4: Create key.properties File
Create the file at: `mobile/android/key.properties`

```properties
storePassword=YOUR_KEYSTORE_PASSWORD
keyPassword=YOUR_KEY_PASSWORD
keyAlias=upload
storeFile=upload-keystore.jks
```

Replace:
- `YOUR_KEYSTORE_PASSWORD` with the password you created in Step 3 (item 1)
- `YOUR_KEY_PASSWORD` with the key password from Step 3 (item 10)
  - If you pressed Enter, use the same password as storePassword

### Step 5: Verify Keystore Creation
Check if the keystore was created:

```bash
dir c:\Users\iqbal\.gemini\antigravity\scratch\talimi\mobile\android\app\upload-keystore.jks
```

### Step 6: Backup Your Keystore
**CRITICAL**: Make secure backups of:
1. `upload-keystore.jks` - Store in a secure location (password manager, encrypted drive)
2. Your passwords - Store securely (never commit to git)

⚠️ **WARNING**: If you lose this keystore, you cannot update your app on Play Store!

## Security Checklist
- ✅ Keystore file is in `.gitignore`
- ✅ `key.properties` is in `.gitignore`
- ✅ Passwords stored securely (not in code)
- ✅ Backup copies created and stored safely

## Testing the Setup
After creating the keystore, test the release build:

```bash
cd mobile
flutter build apk --release
```

If successful, you'll find the APK at:
`mobile/build/app/outputs/flutter-apk/app-release.apk`

## Troubleshooting

### "keytool: command not found"
- Install JDK or add Java bin directory to PATH
- Windows: `C:\Program Files\Java\jdk-XX\bin`

### "Keystore was tampered with"
- Wrong password entered
- Keystore file corrupted

### Build fails with "Cannot read keystore"
- Check `key.properties` file path
- Verify `storeFile=upload-keystore.jks` is correct
- Ensure keystore is in `mobile/android/app/` directory
