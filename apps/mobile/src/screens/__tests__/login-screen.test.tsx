import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClientProvider } from "@tanstack/react-query";

import { createTestQueryClient } from "@/test-utils/query-client";
import { LoginScreen } from "../login-screen";

const mockFetchAuthProviders = jest.fn().mockResolvedValue({
  providers: [
    { key: "google", label: "Google", kind: "social", enabled: true },
    { key: "facebook", label: "Facebook", kind: "social", enabled: false },
  ],
});
const mockLoginWithEmail = jest.fn().mockResolvedValue("session-token");
const mockFetchCurrentUser = jest.fn().mockResolvedValue({
  id: 3,
  email: "citizen@example.com",
  full_name: "Test Citizen",
  role: "citizen",
  civic_karma: 120,
  created_at: "2026-07-08T00:00:00Z",
});
const mockSetSession = jest.fn();

jest.mock("@/lib/api", () => {
  class MockApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  }

  return {
    ApiError: MockApiError,
    fetchAuthProviders: () =>
      mockFetchAuthProviders().then(
        (payload: { providers: Array<{ key: string; label: string; kind: string; enabled: boolean }> }) =>
          payload.providers,
      ),
    loginWithEmail: (...args: unknown[]) => mockLoginWithEmail(...args),
    fetchCurrentUser: (...args: unknown[]) => mockFetchCurrentUser(...args),
  };
});

jest.mock("@/store/session-store", () => ({
  useSessionStore: (
    selector: (state: { setSession: typeof mockSetSession }) => unknown,
  ) => selector({ setSession: mockSetSession }),
}));

describe("LoginScreen", () => {
  beforeEach(() => {
    mockFetchAuthProviders.mockClear();
    mockLoginWithEmail.mockClear();
    mockFetchCurrentUser.mockClear();
    mockSetSession.mockClear();
  });

  it("signs in with email credentials and stores the session", async () => {
    const queryClient = createTestQueryClient();
    const navigation = { canGoBack: jest.fn(() => true), goBack: jest.fn(), navigate: jest.fn(), replace: jest.fn() };
    const { getByPlaceholderText, getByText } = render(
      <QueryClientProvider client={queryClient}>
        <LoginScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.changeText(getByPlaceholderText("Email"), "citizen@example.com");
    fireEvent.changeText(getByPlaceholderText("Password"), "secret123");
    fireEvent.press(getByText("Sign in with email"));

    await waitFor(() => {
      expect(mockLoginWithEmail).toHaveBeenCalledWith("citizen@example.com", "secret123");
      expect(mockFetchCurrentUser).toHaveBeenCalledWith("session-token");
      expect(mockSetSession).toHaveBeenCalledWith("session-token", expect.objectContaining({ id: 3 }));
      expect(navigation.replace).toHaveBeenCalledWith("Main");
    });
  });

  it("goes back from the header action", async () => {
    const queryClient = createTestQueryClient();
    const navigation = { canGoBack: jest.fn(() => true), goBack: jest.fn(), navigate: jest.fn(), replace: jest.fn() };
    const { getByLabelText } = render(
      <QueryClientProvider client={queryClient}>
        <LoginScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.press(getByLabelText("Go back"));

    expect(navigation.goBack).toHaveBeenCalled();
    expect(navigation.replace).not.toHaveBeenCalled();
  });
});
