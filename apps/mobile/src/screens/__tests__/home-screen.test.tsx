import { fireEvent, render } from "@testing-library/react-native";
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
          title: "Nearby pothole",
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
        {
          id: 2,
          title: "Resolved streetlight",
          description: "Fixed",
          category: "broken_streetlight",
          severity: "medium",
          status: "resolved",
          latitude: "28.6139",
          longitude: "77.2090",
          address: "New Delhi",
          community_confidence: "91.00",
          upvote_count: 1,
          verification_count: 1,
          comment_count: 0,
          created_at: "2026-06-05T00:00:00Z",
        },
      ],
    },
    isRefetching: false,
    refetch: jest.fn(),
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

    expect(getByText("12 tracked · 8 open · 4 resolved")).toBeTruthy();
    expect(getByText("Top reported categories")).toBeTruthy();
  });

  it("switches issue sections from the dropdown", () => {
    const queryClient = createTestQueryClient();
    const { getAllByText, getByLabelText, getByText, queryByText } = render(
      <QueryClientProvider client={queryClient}>
        <HomeScreen navigation={{ navigate: jest.fn() }} />
      </QueryClientProvider>,
    );

    expect(getAllByText("Nearby issues").length).toBeGreaterThan(1);
    expect(getByText("Nearby pothole")).toBeTruthy();
    expect(queryByText("Resolved streetlight")).toBeNull();

    fireEvent.press(getByLabelText("Home issue section"));
    fireEvent.press(getByText("Recently resolved"));

    expect(getAllByText("Recently resolved").length).toBeGreaterThan(1);
    expect(getByText("Resolved streetlight")).toBeTruthy();
    expect(queryByText("Nearby pothole")).toBeNull();
  });

  it("closes the issue section dropdown when tapping outside", () => {
    const queryClient = createTestQueryClient();
    const { getByLabelText, getByTestId, getByText, queryByText } = render(
      <QueryClientProvider client={queryClient}>
        <HomeScreen navigation={{ navigate: jest.fn() }} />
      </QueryClientProvider>,
    );

    fireEvent.press(getByLabelText("Home issue section"));
    expect(getByText("Recently resolved")).toBeTruthy();

    fireEvent.press(getByTestId("home-section-dropdown-backdrop"));
    expect(queryByText("Recently resolved")).toBeNull();
  });
});
