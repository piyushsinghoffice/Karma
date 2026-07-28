import type {
  AnalyticsOverview,
  ConstituencyAnalytics,
  Issue,
  IssueDetail,
  RepresentativeAnalytics,
  RepresentativeDirectoryItem,
} from "@/types";

export const ENABLE_DEV_MOCK_DATA =
  typeof __DEV__ === "boolean"
    ? __DEV__
    : process.env.EXPO_PUBLIC_USE_MOCK_DATA !== "false";

const now = new Date("2026-07-13T08:30:00.000Z").toISOString();

const mockPhotos = {
  pothole: [
    "https://picsum.photos/seed/karma-pothole-road/1200/800",
    "https://picsum.photos/seed/karma-pothole-closeup/1200/800",
  ],
  garbage: [
    "https://picsum.photos/seed/karma-garbage-street/1200/800",
    "https://picsum.photos/seed/karma-garbage-bin/1200/800",
  ],
  streetlight: [
    "https://picsum.photos/seed/karma-streetlight-night/1200/800",
    "https://picsum.photos/seed/karma-streetlight-crossing/1200/800",
  ],
  water: [
    "https://picsum.photos/seed/karma-water-leak/1200/800",
    "https://picsum.photos/seed/karma-water-roadside/1200/800",
  ],
  drainage: [
    "https://picsum.photos/seed/karma-drainage-overflow/1200/800",
    "https://picsum.photos/seed/karma-drainage-lane/1200/800",
  ],
  resolution: "https://picsum.photos/seed/karma-resolution-after/1200/800",
};

export const mockIssues: Issue[] = [
  {
    id: -101,
    title: "Pothole outside Barakhamba Metro",
    description: "A deep pothole is forcing two-wheelers into the faster traffic lane during evening rush.",
    category: "pothole",
    severity: "high",
    status: "open",
    latitude: "28.6294",
    longitude: "77.2245",
    address: "Barakhamba Road, Connaught Place, New Delhi",
    community_confidence: "82.50",
    state_name: "Delhi",
    district_name: "New Delhi",
    constituency_name: "New Delhi",
    ward_name: "Ward 42",
    reporter_name: "Dev Citizen",
    upvote_count: 18,
    verification_count: 4,
    comment_count: 3,
    created_at: now,
    images: mockPhotos.pothole.map((image, index) => ({ id: -1001 - index, image, created_at: now })),
  },
  {
    id: -102,
    title: "Garbage piling near Central Park",
    description: "Overflowing bins and loose garbage have started spilling onto the pedestrian path.",
    category: "garbage",
    severity: "medium",
    status: "verified",
    latitude: "28.6328",
    longitude: "77.2197",
    address: "Outer Circle, Connaught Place, New Delhi",
    community_confidence: "88.00",
    state_name: "Delhi",
    district_name: "New Delhi",
    constituency_name: "New Delhi",
    ward_name: "Ward 42",
    reporter_name: "Nearby Resident",
    upvote_count: 24,
    verification_count: 6,
    comment_count: 5,
    created_at: now,
    images: mockPhotos.garbage.map((image, index) => ({ id: -1011 - index, image, created_at: now })),
  },
  {
    id: -103,
    title: "Streetlight outage at Janpath crossing",
    description: "The full corner goes dark after sunset and pedestrians are using phone torches to cross.",
    category: "broken_streetlight",
    severity: "high",
    status: "in_progress",
    latitude: "28.6251",
    longitude: "77.2211",
    address: "Janpath Crossing, New Delhi",
    community_confidence: "90.00",
    state_name: "Delhi",
    district_name: "New Delhi",
    constituency_name: "New Delhi",
    ward_name: "Ward 42",
    reporter_name: "Dev Citizen",
    upvote_count: 31,
    verification_count: 7,
    comment_count: 4,
    created_at: now,
    images: mockPhotos.streetlight.map((image, index) => ({ id: -1021 - index, image, created_at: now })),
  },
  {
    id: -104,
    title: "Water leakage beside Bengali Market",
    description: "A continuous roadside leak is flooding the curb and wasting potable water.",
    category: "water_leakage",
    severity: "medium",
    status: "resolved",
    latitude: "28.6290",
    longitude: "77.2328",
    address: "Bengali Market service lane, New Delhi",
    community_confidence: "86.25",
    state_name: "Delhi",
    district_name: "New Delhi",
    constituency_name: "New Delhi",
    ward_name: "Ward 42",
    reporter_name: "Trusted Volunteer",
    upvote_count: 15,
    verification_count: 5,
    comment_count: 2,
    created_at: now,
    images: mockPhotos.water.map((image, index) => ({ id: -1031 - index, image, created_at: now })),
  },
  {
    id: -105,
    title: "Drainage overflow behind Mandi House",
    description: "The drain was cleared once but foul water is still pooling after rainfall.",
    category: "drainage",
    severity: "critical",
    status: "reopened",
    latitude: "28.6259",
    longitude: "77.2342",
    address: "Copernicus Marg back lane, New Delhi",
    community_confidence: "79.75",
    state_name: "Delhi",
    district_name: "New Delhi",
    constituency_name: "New Delhi",
    ward_name: "Ward 42",
    reporter_name: "Nearby Resident",
    upvote_count: 22,
    verification_count: 4,
    comment_count: 6,
    created_at: now,
    images: mockPhotos.drainage.map((image, index) => ({ id: -1041 - index, image, created_at: now })),
  },
];

export const mockAnalyticsOverview: AnalyticsOverview = {
  snapshot_key: "dev-mock",
  total_issues: mockIssues.length,
  open_issues: mockIssues.filter((issue) => !["resolved", "closed"].includes(issue.status)).length,
  resolved_issues: mockIssues.filter((issue) => ["resolved", "closed"].includes(issue.status)).length,
  resolution_rate: "20.00",
  average_resolution_hours: "42.00",
  top_categories: [
    { category: "pothole", count: 1 },
    { category: "garbage", count: 1 },
    { category: "drainage", count: 1 },
  ],
  refreshed_at: now,
};

export const mockConstituencyAnalytics: { count: number; results: ConstituencyAnalytics[] } = {
  count: 1,
  results: [
    {
      constituency: -1,
      constituency_name: "New Delhi",
      total_issues: mockIssues.length,
      open_issues: mockAnalyticsOverview.open_issues,
      resolved_issues: mockAnalyticsOverview.resolved_issues,
      resolution_rate: mockAnalyticsOverview.resolution_rate,
      average_resolution_hours: mockAnalyticsOverview.average_resolution_hours,
      top_category: "pothole",
      refreshed_at: now,
    },
  ],
};

export const mockRepresentativeAnalytics: { count: number; results: RepresentativeAnalytics[] } = {
  count: 1,
  results: [
    {
      representative: -1,
      representative_name: "Dev Representative",
      total_issues: mockIssues.length,
      open_issues: mockAnalyticsOverview.open_issues,
      resolved_issues: mockAnalyticsOverview.resolved_issues,
      resolution_rate: mockAnalyticsOverview.resolution_rate,
      average_resolution_hours: mockAnalyticsOverview.average_resolution_hours,
      refreshed_at: now,
    },
  ],
};

export const mockRepresentatives: { count: number; results: RepresentativeDirectoryItem[] } = {
  count: 1,
  results: [
    {
      id: -1,
      name: "Dev Representative",
      role: "MLA",
      party: "Independent",
      constituency: -1,
      constituency_name: "New Delhi",
      district_name: "New Delhi",
      state_name: "Delhi",
      term_start: "2025-01-01",
      term_end: null,
      is_active: true,
    },
  ],
};

export const mockUserProfile = {
  id: -1,
  email: "dev.citizen@karma.local",
  full_name: "Dev Citizen",
  gender: "Prefer not to say",
  role: "citizen",
  civic_karma: 100,
  created_at: now,
};

export const mockReputationProfile = {
  user: mockUserProfile,
  badges: [
    {
      key: "early-reporter",
      label: "Early Reporter",
      description: "Reported one of the first civic issues in the dev feed.",
      awarded_at: now,
    },
    {
      key: "trusted-checker",
      label: "Trusted Checker",
      description: "Verified reports on the public ledger.",
      awarded_at: now,
    },
  ],
  recent_events: [
    {
      id: -1,
      event_type: "ISSUE_CREATED",
      delta: 10,
      resulting_karma: 110,
      metadata: { source: "dev_mock" },
      actor_name: "System",
      created_at: now,
    },
    {
      id: -2,
      event_type: "ISSUE_VERIFIED",
      delta: 5,
      resulting_karma: 115,
      metadata: { source: "dev_mock" },
      actor_name: "Trusted Volunteer",
      created_at: now,
    },
  ],
};

export function getMockIssues(params?: { category?: string; status?: string; reporter?: number; verified_by?: number }) {
  const results = mockIssues.filter((issue) => {
    if (params?.category && params.category !== "all" && issue.category !== params.category) return false;
    if (params?.status && params.status !== "all" && issue.status !== params.status) return false;
    if (params?.reporter || params?.verified_by) return false;
    return true;
  });
  return { count: results.length, results };
}

export function getMockIssueDetail(issueId: number): IssueDetail | undefined {
  const issue = mockIssues.find((item) => item.id === issueId);
  if (!issue) return undefined;

  return {
    ...issue,
    events: [
      {
        id: issue.id * 10,
        event_type: "ISSUE_CREATED",
        from_status: "",
        to_status: "open",
        payload: { source: "dev_mock" },
        actor_name: issue.reporter_name ?? "Dev Citizen",
        created_at: issue.created_at,
      },
      {
        id: issue.id * 10 - 1,
        event_type: "ISSUE_VERIFIED",
        from_status: "open",
        to_status: "verified",
        payload: { source: "dev_mock" },
        actor_name: "Trusted Volunteer",
        created_at: issue.created_at,
      },
    ],
    comments: [
      {
        id: issue.id * 100,
        issue: issue.id,
        author_name: "Nearby Resident",
        body: "Visible from the bus stop too. Needs attention before peak hours.",
        created_at: issue.created_at,
      },
    ],
    verifications: [
      {
        id: issue.id * 200,
        issue: issue.id,
        verifier_name: "Trusted Volunteer",
        decision: "confirm",
        note: "Verified on site during the development mock walkthrough.",
        created_at: issue.created_at,
      },
    ],
    resolutions:
      issue.status === "resolved"
        ? [
            {
              id: issue.id * 300,
              resolver_name: "Municipal Crew",
              note: "Repair team completed the primary fix and uploaded after evidence.",
              verification_confidence: "84.00",
              created_at: issue.created_at,
              images: [{ id: issue.id * 400, image: mockPhotos.resolution, created_at: issue.created_at }],
            },
          ]
        : [],
  };
}
