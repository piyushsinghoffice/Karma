import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClientProvider } from "@tanstack/react-query";

import { createTestQueryClient } from "@/test-utils/query-client";
import { NotificationsScreen } from "../notifications-screen";

const mockMarkNotificationRead = jest.fn().mockResolvedValue({});

jest.mock("@/hooks/use-notifications", () => ({
  useNotifications: () => ({
    isLoading: false,
    data: {
      results: [
        {
          id: 7,
          type: "issue_status_changed",
          title: "Issue updated",
          body: "Your issue is now in progress.",
          link: "/issues/11",
          metadata: { issue_id: 11 },
          is_read: false,
          created_at: "2026-07-08T00:00:00Z",
          read_at: null,
        },
      ],
    },
  }),
}));

jest.mock("@/lib/api", () => ({
  markNotificationRead: (...args: unknown[]) => mockMarkNotificationRead(...args),
}));

jest.mock("@/store/session-store", () => ({
  useSessionStore: (selector: (state: { isAuthenticated: boolean; token: string }) => unknown) =>
    selector({ isAuthenticated: true, token: "session-token" }),
}));

describe("NotificationsScreen", () => {
  it("marks unread notifications and opens the linked issue", async () => {
    const queryClient = createTestQueryClient();
    const navigation = { canGoBack: jest.fn(() => true), goBack: jest.fn(), navigate: jest.fn(), replace: jest.fn() };
    const { getByText } = render(
      <QueryClientProvider client={queryClient}>
        <NotificationsScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.press(getByText("Issue updated"));

    await waitFor(() => {
      expect(mockMarkNotificationRead).toHaveBeenCalledWith(7, "session-token");
      expect(navigation.navigate).toHaveBeenCalledWith("IssueDetails", { issueId: 11 });
    });
  });

  it("goes back from the header action", () => {
    const queryClient = createTestQueryClient();
    const navigation = { canGoBack: jest.fn(() => true), goBack: jest.fn(), navigate: jest.fn(), replace: jest.fn() };
    const { getByLabelText } = render(
      <QueryClientProvider client={queryClient}>
        <NotificationsScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.press(getByLabelText("Go back"));

    expect(navigation.goBack).toHaveBeenCalled();
    expect(navigation.replace).not.toHaveBeenCalled();
  });
});
