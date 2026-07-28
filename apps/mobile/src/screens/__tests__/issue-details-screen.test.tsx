import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClientProvider } from "@tanstack/react-query";
import { Share } from "react-native";

import { createTestQueryClient } from "@/test-utils/query-client";
import { IssueDetailsScreen } from "../issue-details-screen";

jest.mock("@/hooks/use-issues", () => ({
  useIssueDetail: () => ({
    data: {
      id: 11,
      title: "Broken streetlight",
      description: "The crossing goes fully dark after sunset.",
      category: "broken_streetlight",
      severity: "high",
      status: "in_progress",
      latitude: "28.6251",
      longitude: "77.2211",
      address: "Janpath Crossing, New Delhi",
      community_confidence: "90.00",
      constituency_id: 4,
      constituency_name: "New Delhi Central",
      ward_name: "Connaught Place Ward",
      state_name: "Delhi",
      images: [{ id: 91, image: "https://example.com/before.jpg", created_at: "2026-07-08T00:00:00Z" }],
      upvote_count: 6,
      verification_count: 2,
      comment_count: 1,
      created_at: "2026-07-08T00:00:00Z",
      comments: [
        {
          id: 1,
          issue: 11,
          author_name: "Nearby Resident",
          body: "Still dark at 9 pm.",
          created_at: "2026-07-08T01:00:00Z",
        },
      ],
      verifications: [
        {
          id: 2,
          issue: 11,
          verifier_name: "Trusted Volunteer",
          decision: "confirm",
          note: "Verified on site.",
          created_at: "2026-07-08T02:00:00Z",
        },
      ],
      resolutions: [
        {
          id: 3,
          resolver_name: "Moderator",
          note: "Replacement scheduled.",
          verification_confidence: "84.00",
          created_at: "2026-07-08T03:00:00Z",
          images: [{ id: 99, image: "https://example.com/after.jpg", created_at: "2026-07-08T03:00:00Z" }],
        },
      ],
      events: [
        {
          id: 4,
          event_type: "issue_resolved",
          from_status: "in_progress",
          to_status: "resolved",
          payload: {},
          actor_name: "Moderator",
          created_at: "2026-07-08T03:00:00Z",
        },
      ],
    },
    isLoading: false,
    isError: false,
    isRefetching: false,
    refetch: jest.fn().mockResolvedValue(undefined),
  }),
}));

jest.mock("@/store/session-store", () => ({
  useSessionStore: (selector: (state: { token: null; isAuthenticated: false; user: null }) => unknown) =>
    selector({ token: null, isAuthenticated: false, user: null }),
}));

describe("IssueDetailsScreen", () => {
  it("shares links and opens constituency details from issue context", async () => {
    const shareSpy = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" });
    const queryClient = createTestQueryClient();
    const navigation = { canGoBack: jest.fn(() => true), goBack: jest.fn(), navigate: jest.fn(), replace: jest.fn() };

    const { getByLabelText, getByText, queryByText } = render(
      <QueryClientProvider client={queryClient}>
        <IssueDetailsScreen navigation={navigation} route={{ params: { issueId: 11 } }} />
      </QueryClientProvider>,
    );

    fireEvent.press(getByLabelText("Go back"));
    fireEvent.press(getByText("New Delhi Central"));
    fireEvent.press(getByLabelText("Share"));

    expect(getByText("Comments")).toBeTruthy();
    expect(getByLabelText("More actions")).toBeTruthy();
    expect(getByLabelText("Verification stats")).toBeTruthy();
    expect(getByLabelText("Updates")).toBeTruthy();
    expect(getByText("The crossing goes fully dark after sunset.")).toBeTruthy();
    expect(getByText("Trusted Volunteer")).toBeTruthy();
    expect(queryByText("Comment")).toBeNull();
    expect(queryByText("Reopen this report")).toBeNull();

    await waitFor(() => {
      expect(navigation.goBack).toHaveBeenCalled();
      expect(navigation.navigate).toHaveBeenCalledWith("ConstituencyDetails", { constituencyId: 4 });
      expect(shareSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Broken streetlight",
          message: expect.stringContaining("karma://issues/11"),
          url: expect.stringContaining("/api/v1/issues/11/"),
        }),
      );
    });

    shareSpy.mockRestore();
  });
});
