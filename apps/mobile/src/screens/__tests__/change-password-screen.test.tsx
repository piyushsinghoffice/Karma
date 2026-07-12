import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClientProvider } from "@tanstack/react-query";

import { createTestQueryClient } from "@/test-utils/query-client";
import { ChangePasswordScreen } from "../change-password-screen";

const mockChangePassword = jest.fn().mockResolvedValue(undefined);

jest.mock("@/lib/api", () => ({
  changePassword: (...args: unknown[]) => mockChangePassword(...args),
}));

jest.mock("@/store/session-store", () => ({
  useSessionStore: (selector: (state: { token: string }) => unknown) => selector({ token: "session-token" }),
}));

describe("ChangePasswordScreen", () => {
  it("submits the authenticated password change form", async () => {
    const queryClient = createTestQueryClient();
    const navigation = { goBack: jest.fn() };
    const { getByPlaceholderText, getByText } = render(
      <QueryClientProvider client={queryClient}>
        <ChangePasswordScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.changeText(getByPlaceholderText("Current password"), "old-secret");
    fireEvent.changeText(getByPlaceholderText("New password"), "new-secret-123");
    fireEvent.changeText(getByPlaceholderText("Confirm new password"), "new-secret-123");
    fireEvent.press(getByText("Update password"));

    await waitFor(() => {
      expect(mockChangePassword).toHaveBeenCalledWith(
        "session-token",
        "old-secret",
        "new-secret-123",
        "new-secret-123",
      );
    });
  });
});
