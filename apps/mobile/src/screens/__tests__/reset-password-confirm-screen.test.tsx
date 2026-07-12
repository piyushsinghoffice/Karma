import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClientProvider } from "@tanstack/react-query";

import { createTestQueryClient } from "@/test-utils/query-client";
import { ResetPasswordConfirmScreen } from "../reset-password-confirm-screen";

const mockConfirmPasswordReset = jest.fn().mockResolvedValue(undefined);

jest.mock("@/lib/api", () => ({
  confirmPasswordReset: (...args: unknown[]) => mockConfirmPasswordReset(...args),
}));

describe("ResetPasswordConfirmScreen", () => {
  it("submits the reset token with a new password", async () => {
    const queryClient = createTestQueryClient();
    const navigation = { navigate: jest.fn() };
    const { getByPlaceholderText, getByText } = render(
      <QueryClientProvider client={queryClient}>
        <ResetPasswordConfirmScreen navigation={navigation} route={{ params: { uid: "abc", token: "def" } }} />
      </QueryClientProvider>,
    );

    fireEvent.changeText(getByPlaceholderText("New password"), "new-secret-123");
    fireEvent.changeText(getByPlaceholderText("Confirm new password"), "new-secret-123");
    fireEvent.press(getByText("Update password"));

    await waitFor(() => {
      expect(mockConfirmPasswordReset).toHaveBeenCalledWith("abc", "def", "new-secret-123", "new-secret-123");
    });
  });
});
