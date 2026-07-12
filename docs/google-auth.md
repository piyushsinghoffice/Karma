# Google Auth Setup

Karma mobile already has the Google sign-up and sign-in UI wired. The remaining work is provider configuration.

## Current Flow

Karma uses:

- Expo `expo-auth-session` on mobile
- `@react-native-google-signin/google-signin` for Android native sign-in
- Google native OAuth clients on iOS and Android
- a Google ID token sent to the backend
- the backend endpoint `/api/v1/auth/social/google/` to verify the Google ID token and return a Karma auth token

## Known Working State

Google sign-in and sign-up are confirmed working on iOS with:

- iOS bundle identifier: `in.karma.app`
- Google OAuth client type: `iOS`
- backend env: `GOOGLE_IOS_CLIENT_ID` set to the iOS client ID
- mobile callback scheme: the reversed Google iOS client ID, for example `com.googleusercontent.apps.<client-prefix>:/oauthredirect`
- backend exchange: mobile sends the Google `id_token` to `/api/v1/auth/social/google/`

The app also registers the normal Karma deep-link scheme plus the Google callback scheme through [apps/mobile/app.config.js](/Users/piyushsingh/Documents/Github/Karma/apps/mobile/app.config.js:1).

When changing Google OAuth configuration, rebuild the iOS app. Restarting Metro is not enough because iOS URL schemes are native configuration.

Android uses the native Google Sign-In SDK rather than a browser custom-scheme OAuth redirect. Google's OAuth endpoint no longer supports custom URI schemes for Android OAuth clients, so Android requires a development or standalone build with the native Google Sign-In config plugin.

## Required Backend Environment

Add these to your backend environment:

```env
GOOGLE_IOS_CLIENT_ID=your-ios-oauth-client-id
GOOGLE_ANDROID_CLIENT_ID=your-android-oauth-client-id
GOOGLE_WEB_CLIENT_ID=your-web-oauth-client-id
```

`GOOGLE_WEB_CLIENT_ID` is optional for native testing, but useful for web builds and backend token audience checks.

These are already supported in:

- [.env.example](/Users/piyushsingh/Documents/Github/Karma/.env.example:1)
- [.env.production.example](/Users/piyushsingh/Documents/Github/Karma/.env.production.example:1)

## Google Cloud Console Setup

1. Create or open a Google Cloud project.
2. Configure the OAuth consent screen.
3. Create an **iOS** OAuth client.
4. Set the iOS bundle identifier to:

```text
in.karma.app
```

5. Create an **Android** OAuth client when testing Android.
6. Set the Android package name to:

```text
in.karma.app
```

7. Add the SHA-1 certificate fingerprint for the signing key used by the Android build. For the local debug build, use:

```bash
cd apps/mobile/android
./gradlew signingReport
```

Use the `:app` `debug` variant SHA-1.

If you change the bundle identifier or Android package in [apps/mobile/app.json](/Users/piyushsingh/Documents/Github/Karma/apps/mobile/app.json:1), update the Google OAuth clients accordingly.

Google OAuth for native apps should be tested in a development build or standalone build. Expo Go uses Expo's host app identifier, so it cannot reliably represent Karma's `in.karma.app` native identifier.

## Local Verification

1. Set `GOOGLE_IOS_CLIENT_ID` in the backend env.
2. Restart the backend.
3. Open the app login or signup screen.
4. Confirm the Google button is enabled.
5. Complete the Google flow and confirm the app lands on the authenticated home experience.

## Troubleshooting

- If the Google button shows a disabled state, check `/api/v1/auth/providers/`.
- If the mobile app reaches Google but does not return to Karma, verify the redirect URI and app scheme.
- If Google returns an OAuth policy error, confirm you are not using a web client ID for the native app flow.
