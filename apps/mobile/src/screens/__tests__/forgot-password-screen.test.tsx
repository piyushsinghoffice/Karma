import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClientProvider } from "@tanstack/react-query";

import { createTestQueryClient } from "@/test-utils/query-client";
import { ForgotPasswordScreen } from "../forgot-password-screen";

const mockRequestPasswordReset = jest.fn().mockResolvedValue(undefined);

jest.mock("@/lib/api", () => ({
  requestPasswordReset: (...args: unknown[]) => mockRequestPasswordReset(...args),
}));

describe("ForgotPasswordScreen", () => {
  it("requests a password reset email", async () => {
    const queryClient = createTestQueryClient();
    const navigation = { goBack: jest.fn() };
    const { getByPlaceholderText, getByText } = render(
      <QueryClientProvider client={queryClient}>
        <ForgotPasswordScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.changeText(getByPlaceholderText("Email"), "citizen@example.com");
    fireEvent.press(getByText("Send reset email"));

    await waitFor(() => {
      expect(mockRequestPasswordReset).toHaveBeenCalledWith("citizen@example.com");
    });
  });
});
