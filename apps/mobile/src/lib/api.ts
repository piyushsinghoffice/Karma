import type {
  AnalyticsOverview,
  AppNotification,
  ConstituencyDirectoryItem,
  ConstituencyAnalytics,
  AuthProvider,
  Issue,
  IssueCreateInput,
  IssueDetail,
  IssueResolutionInput,
  ReputationProfile,
  RepresentativeDirectoryItem,
  RepresentativeAnalytics,
  UserProfile,
} from "@/types";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
export const PUBLIC_BASE_URL =
  process.env.EXPO_PUBLIC_PUBLIC_BASE_URL ?? API_BASE_URL.replace(/\/api\/v1\/?$/, "");
export const APP_SCHEME = process.env.EXPO_PUBLIC_APP_SCHEME ?? "karma";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function withJsonHeaders(init?: RequestInit): RequestInit {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  return { ...init, headers };
}

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  if (!response.ok) {
    const message = await extractErrorMessage(response);
    throw new ApiError(message, response.status);
  }
  return parseSuccessPayload<T>(response);
}

export function buildQuery(params: Record<string, string | number | boolean | undefined | null>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  const query = search.toString();
  return query ? `?${query}` : "";
}

export async function fetchAuthProviders(): Promise<AuthProvider[]> {
  const response = await fetchJson<{ providers: AuthProvider[] }>("/auth/providers/");
  return response.providers;
}

export async function loginWithSocial(
  providerKey: "google" | "facebook" | "apple",
  input: { code?: string; callback_url?: string; id_token?: string; access_token?: string },
): Promise<string> {
  const payload = await postJson<AuthTokenPayload>(`/auth/social/${providerKey}/`, input);
  const token = payload.key ?? payload.token;
  if (!token) {
    throw new ApiError("Social login succeeded but no token was returned.", 500);
  }
  return token;
}

export async function postJson<T>(path: string, body: unknown, token?: string | null): Promise<T> {
  const headers = new Headers();
  if (token) {
    headers.set("Authorization", `Token ${token}`);
  }
  return fetchJson<T>(
    path,
    withJsonHeaders({
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  );
}

type AuthTokenPayload = {
  key?: string;
  token?: string;
};

export async function loginWithEmail(email: string, password: string): Promise<string> {
  const payload = await postJson<AuthTokenPayload>("/auth/login/", { email, password });
  const token = payload.key ?? payload.token;
  if (!token) {
    throw new ApiError("Login succeeded but no token was returned.", 500);
  }
  return token;
}

export async function signupWithEmail(params: {
  full_name: string;
  email: string;
  password: string;
}): Promise<string | null> {
  const payload = await postJson<AuthTokenPayload>(
    "/auth/registration/",
    {
      full_name: params.full_name,
      email: params.email,
      password1: params.password,
      password2: params.password,
    },
  );
  return payload.key ?? payload.token ?? null;
}

export async function fetchCurrentUser(token: string): Promise<UserProfile> {
  return fetchJson<UserProfile>("/auth/me/", {
    headers: {
      Authorization: `Token ${token}`,
    },
  });
}

export async function logout(token: string): Promise<void> {
  await postJson<Record<string, never>>("/auth/logout/", {}, token);
}

export async function requestPasswordReset(email: string): Promise<void> {
  await postJson<Record<string, never>>("/auth/password/reset/", { email });
}

export async function changePassword(
  token: string,
  oldPassword: string,
  newPassword1: string,
  newPassword2: string,
): Promise<void> {
  await postJson<Record<string, never>>(
    "/auth/password/change/",
    { old_password: oldPassword, new_password1: newPassword1, new_password2: newPassword2 },
    token,
  );
}

export async function confirmPasswordReset(
  uid: string,
  token: string,
  newPassword1: string,
  newPassword2: string,
): Promise<void> {
  await postJson<Record<string, never>>("/auth/password/reset/confirm/", {
    uid,
    token,
    new_password1: newPassword1,
    new_password2: newPassword2,
  });
}

export async function fetchNotifications(token: string): Promise<{ count: number; results: AppNotification[] }> {
  return fetchJson<{ count: number; results: AppNotification[] }>("/notifications/", {
    headers: {
      Authorization: `Token ${token}`,
    },
  });
}

export async function markNotificationRead(notificationId: number, token: string): Promise<AppNotification> {
  return postJson<AppNotification>(`/notifications/${notificationId}/read/`, {}, token);
}

export async function fetchReputationProfile(userId: number): Promise<ReputationProfile> {
  return fetchJson<ReputationProfile>(`/reputation/${userId}/`);
}

export async function fetchAnalyticsOverview(): Promise<AnalyticsOverview> {
  return fetchJson<AnalyticsOverview>("/analytics/overview/");
}

export async function fetchConstituencyAnalytics(params?: { constituency?: number }): Promise<{
  count: number;
  results: ConstituencyAnalytics[];
}> {
  const query = buildQuery(params ?? {});
  return fetchJson<{ count: number; results: ConstituencyAnalytics[] }>(`/analytics/constituencies/${query}`);
}

export async function fetchRepresentativeAnalytics(params?: { representative?: number }): Promise<{
  count: number;
  results: RepresentativeAnalytics[];
}> {
  const query = buildQuery(params ?? {});
  return fetchJson<{ count: number; results: RepresentativeAnalytics[] }>(`/analytics/representatives/${query}`);
}

export async function fetchRepresentatives(params?: { is_active?: boolean }): Promise<{
  count: number;
  results: RepresentativeDirectoryItem[];
}> {
  const query = buildQuery(params ?? {});
  return fetchJson<{ count: number; results: RepresentativeDirectoryItem[] }>(`/representatives/${query}`);
}

export async function fetchRepresentativeById(representativeId: number): Promise<RepresentativeDirectoryItem> {
  return fetchJson<RepresentativeDirectoryItem>(`/representatives/${representativeId}/`);
}

export async function fetchConstituencies(): Promise<{
  count: number;
  results: ConstituencyDirectoryItem[];
}> {
  return fetchJson<{ count: number; results: ConstituencyDirectoryItem[] }>("/constituencies/");
}

export async function fetchConstituencyById(constituencyId: number): Promise<ConstituencyDirectoryItem> {
  return fetchJson<ConstituencyDirectoryItem>(`/constituencies/${constituencyId}/`);
}

export async function createIssue(input: IssueCreateInput, token: string): Promise<IssueDetail> {
  const body = new FormData();
  body.append("title", input.title);
  body.append("description", input.description);
  body.append("category", input.category);
  body.append("latitude", String(input.latitude));
  body.append("longitude", String(input.longitude));
  body.append("address", input.address ?? "");

  input.images.forEach((image) => {
    body.append("images", image as unknown as Blob);
  });

  return fetchJson<IssueDetail>("/issues/", {
    method: "POST",
    headers: {
      Authorization: `Token ${token}`,
    },
    body,
  });
}

export async function fetchMapIssues(params?: { category?: string; status?: string }): Promise<{ count: number; results: Issue[] }> {
  const query = buildQuery({
    category: params?.category && params.category !== "all" ? params.category : undefined,
    status: params?.status && params.status !== "all" ? params.status : undefined,
  });
  return fetchJson<{ count: number; results: Issue[] }>(`/maps/issues/${query}`);
}

export async function fetchIssues(params?: {
  reporter?: number;
  verified_by?: number;
  status?: string;
}): Promise<{ count: number; results: Issue[] }> {
  const query = buildQuery(params ?? {});
  return fetchJson<{ count: number; results: Issue[] }>(`/issues/${query}`);
}

export function getPublicIssueUrl(issueId: number) {
  return `${PUBLIC_BASE_URL}/api/v1/issues/${issueId}/`;
}

export function getAppIssueUrl(issueId: number) {
  return `${APP_SCHEME}://issues/${issueId}`;
}

export async function resolveIssue(issueId: number, input: IssueResolutionInput, token: string): Promise<IssueDetail> {
  const body = new FormData();
  body.append("note", input.note ?? "");
  input.images.forEach((image) => {
    body.append("images", image as unknown as Blob);
  });
  return fetchJson<IssueDetail>(`/issues/${issueId}/resolve/`, {
    method: "POST",
    headers: {
      Authorization: `Token ${token}`,
    },
    body,
  });
}

export async function reopenIssue(issueId: number, reason: string, token: string): Promise<IssueDetail> {
  return postJson<IssueDetail>(`/issues/${issueId}/reopen/`, { reason }, token);
}

export async function moderateIssue(
  issueId: number,
  input: { action: "reject_issue" | "mark_duplicate"; reason: string; duplicate_of?: number },
  token: string,
) {
  return postJson(`/moderation/issues/${issueId}/`, input, token);
}

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as Record<string, unknown>;
    const firstEntry = Object.values(payload)[0];
    if (typeof firstEntry === "string") {
      return firstEntry;
    }
    if (Array.isArray(firstEntry) && typeof firstEntry[0] === "string") {
      return firstEntry[0];
    }
  } catch {
    return `API request failed: ${response.status}`;
  }
  return `API request failed: ${response.status}`;
}

async function parseSuccessPayload<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  if (!text.trim()) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}
