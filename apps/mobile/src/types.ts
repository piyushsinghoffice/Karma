export type Issue = {
  id: number;
  title: string;
  description: string;
  category: string;
  severity: string;
  status: string;
  latitude: string;
  longitude: string;
  address: string;
  community_confidence: string;
  state_id?: number;
  district_id?: number;
  constituency_id?: number;
  ward_id?: number;
  state_name?: string;
  district_name?: string;
  constituency_name?: string;
  ward_name?: string;
  reporter_name?: string;
  images?: Array<{
    id: number;
    image: string;
    created_at: string;
  }>;
  upvote_count: number;
  verification_count: number;
  comment_count: number;
  created_at: string;
};

export type AuthProvider = {
  key: "classic" | "google" | "facebook";
  label: string;
  kind: "classic" | "social";
  enabled: boolean;
  configuration_hint?: string;
  client_id?: string;
  ios_client_id?: string;
  android_client_id?: string;
  web_client_id?: string;
  authorize_url?: string;
  scopes?: string[];
  response_type?: string;
  exchange_path?: string;
  use_pkce?: boolean;
};

export type UserProfile = {
  id: number;
  email: string;
  full_name: string;
  gender?: string;
  role: string;
  civic_karma: number;
  created_at: string;
};

export type AppNotification = {
  id: number;
  type: string;
  title: string;
  body: string;
  link: string;
  metadata: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
};

export type AnalyticsOverview = {
  snapshot_key: string;
  total_issues: number;
  open_issues: number;
  resolved_issues: number;
  resolution_rate: string;
  average_resolution_hours: string;
  top_categories: Array<{
    category: string;
    count: number;
  }>;
  refreshed_at: string;
};

export type ConstituencyAnalytics = {
  constituency: number;
  constituency_name: string;
  total_issues: number;
  open_issues: number;
  resolved_issues: number;
  resolution_rate: string;
  average_resolution_hours: string;
  top_category: string;
  refreshed_at: string;
};

export type ConstituencyDirectoryItem = {
  id: number;
  name: string;
  code: string;
  district: number;
  district_name: string;
  state_name: string;
};

export type RepresentativeAnalytics = {
  representative: number;
  representative_name: string;
  total_issues: number;
  open_issues: number;
  resolved_issues: number;
  resolution_rate: string;
  average_resolution_hours: string;
  refreshed_at: string;
};

export type RepresentativeDirectoryItem = {
  id: number;
  name: string;
  role: string;
  party: string;
  constituency: number;
  constituency_name: string;
  district_name: string;
  state_name: string;
  term_start: string;
  term_end: string | null;
  is_active: boolean;
};

export type ReputationEvent = {
  id: number;
  event_type: string;
  delta: number;
  resulting_karma: number;
  metadata: Record<string, unknown>;
  actor_name: string;
  created_at: string;
};

export type UserBadge = {
  key: string;
  label: string;
  description: string;
  awarded_at: string;
};

export type ReputationProfile = {
  user: UserProfile;
  badges: UserBadge[];
  recent_events: ReputationEvent[];
};

export type IssueEvent = {
  id: number;
  event_type: string;
  from_status: string;
  to_status: string;
  payload: Record<string, unknown>;
  actor_name: string;
  created_at: string;
};

export type IssueComment = {
  id: number;
  issue: number;
  author_name: string;
  body: string;
  created_at: string;
};

export type IssueVerification = {
  id: number;
  issue: number;
  verifier_name: string;
  decision: "confirm" | "reject";
  note: string;
  created_at: string;
};

export type IssueResolution = {
  id: number;
  resolver_name: string;
  note: string;
  verification_confidence: string;
  created_at: string;
  images: Array<{
    id: number;
    image: string;
    created_at: string;
  }>;
};

export type IssueDetail = Issue & {
  events: IssueEvent[];
  comments: IssueComment[];
  verifications: IssueVerification[];
  resolutions: IssueResolution[];
};

export type IssueCreateInput = {
  title: string;
  description: string;
  category: string;
  latitude: number;
  longitude: number;
  address?: string;
  images: Array<{
    uri: string;
    name: string;
    type: string;
  }>;
};

export type IssueResolutionInput = {
  note?: string;
  images: Array<{
    uri: string;
    name: string;
    type: string;
  }>;
};
