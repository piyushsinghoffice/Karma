import * as AuthSession from "expo-auth-session";
import * as Application from "expo-application";
import { AccessTokenRequest } from "expo-auth-session/build/TokenRequest";
import { Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";

import { APP_SCHEME, ApiError, fetchCurrentUser, loginWithSocial } from "@/lib/api";
import type { AuthProvider, UserProfile } from "@/types";

WebBrowser.maybeCompleteAuthSession();

type SocialProviderKey = "google" | "facebook" | "apple";

const googleDiscovery = {
  authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  tokenEndpoint: "https://oauth2.googleapis.com/token",
  revocationEndpoint: "https://oauth2.googleapis.com/revoke",
  userInfoEndpoint: "https://openidconnect.googleapis.com/v1/userinfo",
};

const facebookDiscovery = {
  authorizationEndpoint: "https://www.facebook.com/v19.0/dialog/oauth",
};

export async function authenticateWithSocialProvider(
  provider: AuthProvider,
): Promise<{ token: string; user: UserProfile }> {
  if (!provider.enabled) {
    throw new ApiError(`${provider.label} is not configured on the backend.`, 400);
  }

  if (provider.kind !== "social") {
    throw new ApiError(`${provider.label} is missing OAuth configuration.`, 400);
  }

  const providerKey = provider.key as SocialProviderKey;
  if (providerKey === "google") {
    return authenticateWithGoogle(provider);
  }
  if (providerKey === "facebook") {
    return authenticateWithFacebook(provider);
  }

  if (!provider.client_id || !provider.authorize_url || !provider.exchange_path) {
    throw new ApiError(`${provider.label} is missing OAuth configuration.`, 400);
  }

  const redirectUri = AuthSession.makeRedirectUri({
    scheme: APP_SCHEME,
    path: `auth/${provider.key}`,
  });

  const request = new AuthSession.AuthRequest({
    clientId: provider.client_id,
    scopes: provider.scopes ?? [],
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: provider.use_pkce ?? true,
    extraParams: provider.key === "apple" ? { response_mode: "query" } : undefined,
  });

  const result = await request.promptAsync({
    authorizationEndpoint: provider.authorize_url,
  });

  if (result.type !== "success") {
    throw new ApiError(`${provider.label} sign in was cancelled.`, 400);
  }

  const code = result.params.code;
  if (!code) {
    throw new ApiError(`${provider.label} did not return an authorization code.`, 400);
  }

  const token = await loginWithSocial(providerKey, {
    code,
    callback_url: redirectUri,
  });
  const user = await fetchCurrentUser(token);
  return { token, user };
}

async function authenticateWithGoogle(provider: AuthProvider): Promise<{ token: string; user: UserProfile }> {
  if (Platform.OS === "android") {
    return authenticateWithNativeGoogle(provider);
  }

  const clientId = selectGoogleClientId(provider);
  if (!clientId) {
    throw new ApiError("Google is missing a client ID for this platform.", 400);
  }

  const redirectUri = getGoogleRedirectUri(provider);

  const request = new AuthSession.AuthRequest({
    clientId,
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    scopes: ["openid", "profile", "email"],
    usePKCE: true,
  });

  const result = await request.promptAsync(googleDiscovery);
  if (result.type === "error") {
    throw new ApiError(formatAuthSessionError("Google", result), 400);
  }
  if (result.type !== "success") {
    throw new ApiError("Google sign in was cancelled.", 400);
  }
  if (!result.params.code) {
    throw new ApiError("Google did not return an authorization code.", 400);
  }

  const tokenResponse = await new AccessTokenRequest({
    clientId,
    redirectUri,
    scopes: ["openid", "profile", "email"],
    code: result.params.code,
    extraParams: {
      code_verifier: request.codeVerifier ?? "",
    },
  }).performAsync(googleDiscovery);

  if (!tokenResponse.idToken) {
    throw new ApiError("Google did not return an identity token.", 400);
  }

  const token = await loginWithSocial("google", { id_token: tokenResponse.idToken });
  const user = await fetchCurrentUser(token);
  return { token, user };
}

async function authenticateWithNativeGoogle(provider: AuthProvider): Promise<{ token: string; user: UserProfile }> {
  const { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } = await import(
    "@react-native-google-signin/google-signin"
  );
  const webClientId = provider.web_client_id || provider.client_id;
  if (!provider.android_client_id) {
    throw new ApiError("Google is missing an Android client ID for this build.", 400);
  }
  if (!webClientId) {
    throw new ApiError("Google is missing a web client ID for native token verification.", 400);
  }

  GoogleSignin.configure({
    webClientId,
    scopes: ["openid", "profile", "email"],
    offlineAccess: false,
  });

  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) {
      throw new ApiError("Google sign in was cancelled.", 400);
    }

    let idToken = response.data.idToken;
    if (!idToken) {
      const tokens = await GoogleSignin.getTokens();
      idToken = tokens.idToken;
    }
    if (!idToken) {
      throw new ApiError("Google did not return an identity token.", 400);
    }

    const token = await loginWithSocial("google", { id_token: idToken });
    const user = await fetchCurrentUser(token);
    return { token, user };
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        throw new ApiError("Google sign in was cancelled.", 400);
      }
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new ApiError("Google Play Services is not available or needs an update.", 400);
      }
      throw new ApiError(`Google sign in failed: ${error.code}. ${error.message}`, 400);
    }
    throw new ApiError("Google sign in failed.", 400);
  }
}

async function authenticateWithFacebook(provider: AuthProvider): Promise<{ token: string; user: UserProfile }> {
  if (!provider.client_id) {
    throw new ApiError("Facebook is missing an app ID.", 400);
  }

  const redirectUri = getFacebookRedirectUri(provider);
  const request = new AuthSession.AuthRequest({
    clientId: provider.client_id,
    redirectUri,
    responseType: AuthSession.ResponseType.Token,
    scopes: provider.scopes ?? ["email", "public_profile"],
    usePKCE: false,
  });

  const result = await request.promptAsync(facebookDiscovery);
  if (result.type === "error") {
    throw new ApiError(formatAuthSessionError("Facebook", result), 400);
  }
  if (result.type !== "success") {
    throw new ApiError("Facebook sign in was cancelled.", 400);
  }

  const accessToken = result.authentication?.accessToken || result.params.access_token;
  if (!accessToken) {
    throw new ApiError("Facebook did not return an access token.", 400);
  }

  const token = await loginWithSocial("facebook", { access_token: accessToken });
  const user = await fetchCurrentUser(token);
  return { token, user };
}

function selectGoogleClientId(provider: AuthProvider): string {
  if (Platform.OS === "ios") {
    return provider.ios_client_id || "";
  }
  if (Platform.OS === "android") {
    return provider.android_client_id || "";
  }
  return provider.web_client_id || provider.client_id || "";
}

function getGoogleRedirectUri(provider: AuthProvider): string {
  if (Platform.OS === "ios") {
    const reversedClientId = reverseGoogleIosClientId(provider.ios_client_id);
    if (reversedClientId) {
      return `${reversedClientId}:/oauthredirect`;
    }
  }
  if (Platform.OS === "web") {
    return AuthSession.makeRedirectUri({
      scheme: APP_SCHEME,
      path: "auth/google",
    });
  }
  return `${Application.applicationId ?? APP_SCHEME}:/oauthredirect`;
}

function reverseGoogleIosClientId(clientId?: string): string {
  const suffix = ".apps.googleusercontent.com";
  if (!clientId?.endsWith(suffix)) {
    return "";
  }
  return `com.googleusercontent.apps.${clientId.slice(0, -suffix.length)}`;
}

function getFacebookRedirectUri(provider: AuthProvider): string {
  if (Platform.OS === "ios" || Platform.OS === "android") {
    return `fb${provider.client_id}://authorize`;
  }
  return AuthSession.makeRedirectUri({
    scheme: APP_SCHEME,
    path: "auth/facebook",
  });
}

type AuthSessionErrorResult = {
  params: Record<string, string>;
  error?: { code?: string; message?: string } | null;
};

function formatAuthSessionError(providerName: string, result: AuthSessionErrorResult) {
  const error = result.params.error || result.error?.code || "authorization_error";
  const description = result.params.error_description || result.error?.message || "No error description returned.";
  return `${providerName} sign in failed: ${error}. ${description}`;
}
