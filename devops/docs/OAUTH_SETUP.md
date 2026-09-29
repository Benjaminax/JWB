# OAuth Setup Instructions

## Overview
This document explains how to configure Google and GitHub OAuth for the JWB Core application.

## Prerequisites

### Google OAuth Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Navigate to APIs & Services > Credentials
4. Create OAuth 2.0 credentials:
   - Application type: Web application
   - Name: JWB Core
   - Authorized redirect URIs: `http://localhost:3001/api/auth/google/callback`
5. Copy the Client ID and Client Secret

### GitHub OAuth Setup
1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click "New OAuth App"
3. Fill in the form:
   - Application name: JWB Core
   - Homepage URL: `http://localhost:5173`
   - Authorization callback URL: `http://localhost:3001/api/auth/github/callback`
4. Copy the Client ID and generate a Client Secret

## Environment Configuration

### Backend (.env)
Create or update `backend/.env` with the following variables:

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# URL Configuration
FRONTEND_URL=http://localhost:5173
BACKEND_URL=http://localhost:3001

# Database
MONGODB_URI=mongodb://localhost:27017/jwb-core

# JWT Secrets
JWT_SECRET=replace_with_a_unique_random_value_at_least_32_characters
REFRESH_TOKEN_SECRET=replace_with_a_different_unique_random_value_at_least_32_characters
CSRF_SECRET=replace_with_another_unique_random_value_at_least_32_characters

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3001/api/auth/google/callback

# GitHub OAuth
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
GITHUB_REDIRECT_URI=http://localhost:3001/api/auth/github/callback

# Optional Android runtime testing (Firebase Test Lab)
MOBILE_RUNTIME_TESTS_ENABLED=false
GOOGLE_APPLICATION_CREDENTIALS=C:/secure/jwb-test-lab-service-account.json
FIREBASE_TEST_LAB_PROJECT_ID=your-google-cloud-project-id
FIREBASE_TEST_LAB_BUCKET=your-test-lab-storage-bucket
FIREBASE_TEST_LAB_ANDROID_MODEL=Pixel2.arm
FIREBASE_TEST_LAB_ANDROID_VERSION=30

# Email Configuration (optional)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-email@example.com
SMTP_PASS=your-email-password
```

Generate a separate value for each secret; do not commit the resulting `.env` file:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Mobile Runtime Testing Setup

Set `MOBILE_RUNTIME_TESTS_ENABLED=true` to opt in. A repository scan submits the first APK found in that repository to Firebase Test Lab's Android Robo test. The scanner evaluates repository criteria separately; Robo explores the installed app and records runtime artifacts, but does not claim individual static criteria passed or failed. The integration does not build APKs from source. The service account needs access to the Cloud Testing API and read/write access to the configured Cloud Storage bucket. Enable the Cloud Testing API and Cloud Storage API for the project before scanning. The bucket variable is its name only, without a `gs://` prefix.

Signed-in users can also upload an `.apk` or `.ipa` from the dashboard (up to 500 MB). JWB3 stores the filename, SHA-256, and test status; the uploaded package is held in a restricted temporary directory and deleted after processing. Uploading currently starts Android Robo testing when configured; it does not yet perform binary-only privacy-manifest, entitlement, or metadata analysis.

Firebase Test Lab requires Google Cloud credentials and a project; an API key alone is not sufficient. Completed device artifacts, including Robo videos and screenshots when generated, are stored under the configured result bucket path and linked from the dashboard. Google Cloud billing may be required even when using a no-cost Test Lab quota. Free quotas and supported devices can change, and Cloud Storage usage may incur charges.

An IPA is detected and reported, but a standalone IPA is not submitted: Firebase's iOS workflow requires an XCTest runner bundle and the app package. Android package testing uses Firebase Test Lab; native iOS testing requires a compatible XCTest runner and cloud device provider.

### Frontend (.env)
Create or update `frontend/.env` with the following variables:

```env
VITE_API_URL=http://localhost:3001
```

## Changes Made

### Frontend Changes
1. **SignUpPage.tsx**:
   - Added `setAuthToken` import
   - Added `oauthLoading` state for loading indicators
   - Added `handleOAuth` function to redirect to OAuth providers
   - Connected Google and GitHub buttons to OAuth handlers
   - Added loading states and disabled states during OAuth flow

2. **LoginPage.tsx**:
   - Updated `handleOAuth` function to handle URL formatting
   - OAuth buttons were already connected but improved error handling

3. **api.ts**:
   - Updated API_URL to use environment variable `VITE_API_URL`
   - Falls back to `/api` for proxy configuration

### Backend Changes
1. **auth.ts**:
   - Added `FRONTEND_URL` and `BACKEND_URL` environment variables
   - Made all redirect URLs configurable via environment variables
   - Added validation for OAuth credentials before initiating flows
   - Updated all hardcoded localhost URLs to use environment variables
   - Added error handling for missing OAuth configuration

## Testing

1. Start the backend server:
   ```bash
   cd backend
   npm start
   ```

2. Start the frontend server:
   ```bash
   cd frontend
   npm run dev
   ```

3. Navigate to `http://localhost:5173/login` or `http://localhost:5173/signup`

4. Click "Continue with Google" or "Continue with GitHub"

5. Complete the OAuth flow on the provider's page

6. You should be redirected back to the application and logged in

## Troubleshooting

### OAuth not working
- Ensure environment variables are set correctly in `.env` files
- Check that redirect URIs match exactly what's configured in OAuth provider settings
- Verify the backend server is running on the correct port
- Check browser console for errors

### Configuration errors
- If you see "OAuth is not configured on the server", check that `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, and `GITHUB_CLIENT_SECRET` are set in the backend `.env` file

### Redirect errors
- Ensure `FRONTEND_URL` and `BACKEND_URL` are set correctly
- Check that the OAuth provider's redirect URI matches `BACKEND_URL/api/auth/{provider}/callback`
