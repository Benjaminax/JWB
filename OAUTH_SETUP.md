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
JWT_SECRET=jwb-core-super-secret-key-2026
REFRESH_TOKEN_SECRET=jwb-core-refresh-secret-2026

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3001/api/auth/google/callback

# GitHub OAuth
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
GITHUB_REDIRECT_URI=http://localhost:3001/api/auth/github/callback

# Email Configuration (optional)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-email@example.com
SMTP_PASS=your-email-password
```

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
