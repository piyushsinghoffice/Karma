import { render } from "@testing-library/react-native";
import { QueryClientProvider } from "@tanstack/react-query";

import { createTestQueryClient } from "@/test-utils/query-client";
import { HomeScreen } from "../home-screen";

jest.mock("@/hooks/use-analytics", () => ({
  useAnalyticsOverview: () => ({
    data: {
      snapshot_key: "global",
      total_issues: 12,
      open_issues: 8,
      resolved_issues: 4,
      resolution_rate: "33.33",
      average_resolution_hours: "48.00",
      top_categories: [
        { category: "pothole", count: 5 },
        { category: "garbage", count: 4 },
        { category: "drainage", count: 3 },
      ],
      refreshed_at: "2026-07-08T00:00:00Z",
    },
  }),
}));

jest.mock("@/hooks/use-issues", () => ({
  useIssues: () => ({
    data: {
      count: 1,
      results: [
        {
          id: 1,
          title: "Pothole",
          description: "Large pothole",
          category: "pothole",
          severity: "medium",
          status: "open",
          latitude: "28.6139",
          longitude: "77.2090",
          address: "New Delhi",
          community_confidence: "84.50",
          upvote_count: 3,
          verification_count: 2,
          comment_count: 1,
          created_at: "2026-06-04T00:00:00Z",
        },
      ],
    },
  }),
}));

describe("HomeScreen", () => {
  it("renders issue count", () => {
    const queryClient = createTestQueryClient();
    const { getByText } = render(
      <QueryClientProvider client={queryClient}>
        <HomeScreen navigation={{ navigate: jest.fn() }} />
      </QueryClientProvider>,
    );

    expect(getByText("12 tracked issues")).toBeTruthy();
    expect(getByText("8 open, 4 resolved")).toBeTruthy();
    expect(getByText("Top reported categories")).toBeTruthy();
  });
});
