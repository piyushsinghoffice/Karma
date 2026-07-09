import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";

import { ApiError, fetchCurrentUser, loginWithSocial } from "@/lib/api";
import type { AuthProvider, UserProfile } from "@/types";

WebBrowser.maybeCompleteAuthSession();

type SocialProviderKey = "google" | "facebook" | "apple";

export async function authenticateWithSocialProvider(
  provider: AuthProvider,
): Promise<{ token: string; user: UserProfile }> {
  if (!provider.enabled) {
    throw new ApiError(`${provider.label} is not configured on the backend.`, 400);
  }

  if (
    provider.kind !== "social" ||
    !provider.client_id ||
    !provider.authorize_url ||
    !provider.exchange_path
  ) {
    throw new ApiError(`${provider.label} is missing OAuth configuration.`, 400);
  }

  const providerKey = provider.key as SocialProviderKey;
  const redirectUri = AuthSession.makeRedirectUri({
    scheme: "karma",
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
