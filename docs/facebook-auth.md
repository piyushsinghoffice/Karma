# Facebook Auth Setup

Karma supports Facebook sign-in and sign-up through a mobile OAuth token flow.

## Current Flow

Karma uses:

- Expo `expo-auth-session` on mobile
- Facebook Login Dialog with `response_type=token`
- a Facebook access token sent to the backend
- the backend endpoint `/api/v1/auth/social/facebook/` to validate the access token with Meta Graph API
- the backend returns a Karma auth token after creating or finding the user

The Facebook app secret is only used by the backend. Do not put the secret in the mobile app.

## Required Backend Environment

Add these to your backend environment:

```env
FACEBOOK_APP_ID=your-facebook-app-id
FACEBOOK_APP_SECRET=your-facebook-app-secret
```

Restart the backend after changing these values:

```bash
docker compose up -d backend dramatiq
```

## Meta App Setup

In Meta for Developers:

1. Create or open the Karma app.
2. Add Facebook Login.
3. Enable Client OAuth Login.
4. Add this valid OAuth redirect URI:

```text
fb<FACEBOOK_APP_ID>://authorize
```

For example, if the app ID is `123456`, the redirect URI is:

```text
fb123456://authorize
```

5. Request `email` and `public_profile` permissions.

Facebook may not return an email for every account. Karma rejects Facebook login without email because Karma accounts are keyed by email.

## Mobile Configuration

[apps/mobile/app.config.js](/Users/piyushsingh/Documents/Github/Karma/apps/mobile/app.config.js:1) registers the native Facebook URL scheme automatically when `FACEBOOK_APP_ID` is present:

```text
fb<FACEBOOK_APP_ID>
```

Rebuild the iOS or Android app after changing `FACEBOOK_APP_ID`; restarting Metro is not enough for native URL scheme changes.

```bash
cd apps/mobile
npx expo run:ios
```

## Local Verification

1. Set `FACEBOOK_APP_ID` and `FACEBOOK_APP_SECRET`.
2. Restart the backend.
3. Rebuild the mobile app.
4. Confirm `/api/v1/auth/providers/` returns Facebook with `enabled: true`.
5. Tap Facebook on login or signup.
6. Confirm the app lands on the authenticated home experience.
