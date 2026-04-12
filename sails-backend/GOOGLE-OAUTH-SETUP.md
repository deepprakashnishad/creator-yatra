# Google OAuth Authentication Setup Guide

## Overview
Google OAuth authentication has been successfully implemented in the SailsJS backend using Passport.js. This guide explains how to configure and use the authentication system.

## Features Implemented
✅ **Google OAuth 2.0 Strategy** - Fully configured and modular
✅ **Automatic User Creation** - New users are created on first login
✅ **User Profile Updates** - Existing users' profiles are updated on login
✅ **JWT Token Generation** - Secure token-based authentication
✅ **Traditional Login Support** - Email/password authentication still available
✅ **User Registration** - New users can register with email/password
✅ **Protected Endpoints** - `/api/auth/me` endpoint to get current user
✅ **Modular Design** - Easy to add Facebook, GitHub, or other OAuth providers

## Files Created/Modified

### Created Files:
1. **config/passport.js** - Modular Passport configuration
   - Google OAuth strategy
   - Placeholder methods for Facebook, GitHub
   - User serialization/deserialization

2. **api/controllers/AuthController.js** - Authentication endpoints
   - Google OAuth initiation and callback
   - Traditional login/register
   - Get current user endpoint

### Modified Files:
1. **api/models/User.js**
   - Made `password` optional (for OAuth users)
   - Added `googleId` field
   - Updated `beforeCreate` hook to handle OAuth users

2. **config/routes.js**
   - Added OAuth routes
   - Added traditional auth routes

3. **app.js**
   - Initialized Passport after Sails lifts

4. **.env.example**
   - Added Google OAuth configuration variables

## Environment Variables

Add these to your `.env` file:

```env
# Google OAuth Configuration
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:1337/api/auth/google/callback

# Frontend URL (for OAuth redirects)
FRONTEND_URL=http://localhost:3000

# JWT Configuration (should already exist)
JWT_SECRET=your-jwt-secret-key-here
JWT_EXPIRES_IN=7d
```

## Getting Google OAuth Credentials

### Step 1: Create a Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API

### Step 2: Create OAuth Credentials
1. Go to **APIs & Services** > **Credentials**
2. Click **Create Credentials** > **OAuth client ID**
3. Choose **Web application**
4. Configure:
   - **Authorized JavaScript origins**:
     - `http://localhost:1337`
     - `http://localhost:3000`
   - **Authorized redirect URIs**:
     - `http://localhost:1337/api/auth/google/callback`

5. Copy the **Client ID** and **Client Secret** to your `.env` file

### Step 3: Configure OAuth Consent Screen
1. Go to **OAuth consent screen**
2. Choose **External** (for testing)
3. Fill in required fields:
   - App name
   - User support email
   - Developer contact information
4. Add test users if needed

## API Endpoints

### 1. Google OAuth Login
**Initiate OAuth Flow:**
```
GET /api/auth/google
```

**Callback (handled automatically):**
```
GET /api/auth/google/callback
```

**Flow:**
1. User clicks "Login with Google" button in frontend
2. Frontend redirects to `http://localhost:1337/api/auth/google`
3. User authenticates with Google
4. Google redirects to callback URL
5. Backend creates/updates user and generates JWT
6. Backend redirects to frontend with token: `http://localhost:3000/auth/callback?token=JWT_TOKEN`

### 2. Traditional Email/Password Login
**POST** `/api/auth/login`

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "fullName": "John Doe",
    "role": "participant",
    "profilePicture": null
  }
}
```

### 3. User Registration
**POST** `/api/auth/register`

**Request Body:**
```json
{
  "email": "newuser@example.com",
  "password": "password123",
  "fullName": "John Doe"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user-id",
    "email": "newuser@example.com",
    "fullName": "John Doe",
    "role": "participant"
  }
}
```

### 4. Get Current User
**GET** `/api/auth/me`

**Headers:**
```
Authorization: Bearer <JWT_TOKEN>
```

**Response:**
```json
{
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "fullName": "John Doe",
    "role": "participant",
    "profilePicture": "https://lh3.googleusercontent.com/..."
  }
}
```

## Frontend Integration

### React Component Example

#### 1. Google OAuth Login Button
```jsx
// LoginPage.js
const handleGoogleLogin = () => {
  // Redirect to backend OAuth endpoint
  window.location.href = 'http://localhost:1337/api/auth/google';
};

return (
  <button onClick={handleGoogleLogin}>
    Login with Google
  </button>
);
```

#### 2. OAuth Callback Handler
Create a new page to handle the OAuth callback:

```jsx
// pages/AuthCallback.js
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  
  useEffect(() => {
    const token = searchParams.get('token');
    const error = searchParams.get('error');
    
    if (token) {
      // Store token in localStorage
      localStorage.setItem('token', token);
      
      // Update auth context
      login(token);
      
      // Redirect to dashboard
      navigate('/dashboard');
    } else if (error) {
      // Handle error
      console.error('OAuth error:', error);
      navigate('/login?error=' + error);
    }
  }, [searchParams, navigate, login]);
  
  return <div>Processing authentication...</div>;
}

export default AuthCallback;
```

#### 3. Add Route to App.js
```jsx
// App.js
import AuthCallback from './pages/AuthCallback';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}
```

## User Model Fields

After OAuth login, the following user fields are populated:

| Field | Type | Source | Required |
|-------|------|--------|----------|
| email | String | Google profile | Yes |
| fullName | String | Google display name | Yes |
| profilePicture | String | Google profile photo | No |
| googleId | String | Google user ID | No (OAuth only) |
| password | String | Hashed password | No (OAuth users have placeholder) |
| role | String | Default: 'participant' | Yes |
| isEmailVerified | Boolean | Auto-set to true for OAuth | Yes |
| lastLoginAt | Number | Timestamp | No |

## Security Considerations

### OAuth Users vs. Traditional Users
- **OAuth users** have `password` set to `'OAUTH_USER'` placeholder
- They cannot login with email/password
- If they try, they'll get an error: "This account uses Google login"

### JWT Token Security
- Tokens expire after 7 days (configurable via `JWT_EXPIRES_IN`)
- Tokens contain user `id` and `email`
- Use HTTPS in production to protect tokens

### CORS Configuration
- Frontend URL must be added to `CORS_ALLOWED_ORIGINS` in `.env`
- Currently set to `http://localhost:3000` for development

## Adding More OAuth Providers

The Passport configuration in `config/passport.js` is modular. To add Facebook or GitHub:

### 1. Install Strategy
```bash
npm install passport-facebook
# or
npm install passport-github2
```

### 2. Implement Strategy Method
Update `config/passport.js`:

```javascript
initializeFacebookStrategy: function() {
  const FacebookStrategy = require('passport-facebook').Strategy;
  
  passport.use(new FacebookStrategy({
      clientID: process.env.FACEBOOK_APP_ID,
      clientSecret: process.env.FACEBOOK_APP_SECRET,
      callbackURL: process.env.FACEBOOK_CALLBACK_URL,
      profileFields: ['id', 'emails', 'name', 'picture']
    },
    async (accessToken, refreshToken, profile, done) => {
      // Similar logic to Google strategy
      // Create/update user with facebookId field
    }
  ));
}
```

### 3. Add Controller Methods
In `api/controllers/AuthController.js`:

```javascript
facebook: function(req, res) {
  passport.authenticate('facebook', { scope: ['email'] })(req, res);
},

facebookCallback: function(req, res) {
  // Similar logic to googleCallback
}
```

### 4. Add Routes
In `config/routes.js`:

```javascript
'GET /api/auth/facebook': 'AuthController.facebook',
'GET /api/auth/facebook/callback': 'AuthController.facebookCallback',
```

## Testing

### Test Google OAuth Flow (Manual)
1. Make sure `.env` has valid Google credentials
2. Start the backend: `npm start`
3. Navigate to: `http://localhost:1337/api/auth/google`
4. Complete Google login
5. Check that you're redirected to frontend with token

### Test Traditional Login (Using Postman/cURL)
```bash
# Register a user
curl -X POST http://localhost:1337/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "fullName": "Test User"
  }'

# Login
curl -X POST http://localhost:1337/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'

# Get current user (replace TOKEN with actual JWT)
curl -X GET http://localhost:1337/api/auth/me \
  -H "Authorization: Bearer TOKEN"
```

## Troubleshooting

### "Invalid email or password" for OAuth users
**Problem:** Trying to login with email/password for an account created via Google OAuth.  
**Solution:** OAuth users must use Google login. The password field is set to `'OAUTH_USER'` placeholder.

### "Error: No email found in Google profile"
**Problem:** Google profile doesn't return email.  
**Solution:** Ensure your Google OAuth consent screen has email scope enabled.

### Redirect URI mismatch
**Problem:** Google shows "redirect_uri_mismatch" error.  
**Solution:** 
1. Check that `GOOGLE_CALLBACK_URL` in `.env` matches exactly what's in Google Console
2. Include protocol (`http://` or `https://`)
3. No trailing slash

### CORS errors on OAuth callback
**Problem:** Frontend can't receive the token.  
**Solution:** Add frontend URL to `CORS_ALLOWED_ORIGINS` in `.env`

## Production Deployment

### Environment Variables for Production
```env
# Use HTTPS in production
GOOGLE_CALLBACK_URL=https://api.yourdomain.com/api/auth/google/callback
FRONTEND_URL=https://yourdomain.com

# Update Google Console authorized URIs
# - https://api.yourdomain.com
# - https://yourdomain.com
# - https://api.yourdomain.com/api/auth/google/callback
```

### Security Checklist
- [ ] Use HTTPS for all OAuth callbacks
- [ ] Set strong `JWT_SECRET` (32+ random characters)
- [ ] Update Google Console authorized URIs for production domain
- [ ] Enable Google OAuth consent screen verification
- [ ] Set `NODE_ENV=production`
- [ ] Implement rate limiting on auth endpoints
- [ ] Add refresh token support for long sessions
- [ ] Implement account linking (merge OAuth and email/password accounts)

## Next Steps

1. **Update Frontend:**
   - Add Google login button
   - Create `/auth/callback` route
   - Handle token storage and auth state

2. **Enhance Security:**
   - Add rate limiting (express-rate-limit)
   - Implement refresh tokens
   - Add email verification for traditional signup

3. **Add More Features:**
   - Password reset flow
   - Account linking (link Google to existing email/password account)
   - Two-factor authentication

4. **Add More Providers:**
   - Facebook OAuth
   - GitHub OAuth
   - Twitter/X OAuth

## Summary

✅ Google OAuth authentication is fully implemented and ready to use
✅ Works alongside traditional email/password authentication
✅ Modular design allows easy addition of more OAuth providers
✅ JWT-based authentication for secure API access
✅ Automatic user creation and profile updates

**Next:** Set up Google OAuth credentials and test the flow end-to-end!
