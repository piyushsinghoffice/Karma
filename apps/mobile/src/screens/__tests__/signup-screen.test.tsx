import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClientProvider } from "@tanstack/react-query";

import { createTestQueryClient } from "@/test-utils/query-client";
import { SignupScreen } from "../signup-screen";

const mockFetchAuthProviders = jest.fn().mockResolvedValue({
  providers: [
    { key: "google", label: "Google", kind: "social", enabled: true },
    { key: "facebook", label: "Facebook", kind: "social", enabled: false },
  ],
});
const mockSignupWithEmail = jest.fn().mockResolvedValue("signup-token");
const mockFetchCurrentUser = jest.fn().mockResolvedValue({
  id: 5,
  email: "newuser@example.com",
  full_name: "New User",
  role: "citizen",
  civic_karma: 100,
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
    signupWithEmail: (...args: unknown[]) => mockSignupWithEmail(...args),
    loginWithEmail: jest.fn(),
    fetchCurrentUser: (...args: unknown[]) => mockFetchCurrentUser(...args),
  };
});

jest.mock("@/store/session-store", () => ({
  useSessionStore: (selector: (state: { setSession: typeof mockSetSession }) => unknown) =>
    selector({ setSession: mockSetSession }),
}));

describe("SignupScreen", () => {
  beforeEach(() => {
    mockFetchAuthProviders.mockClear();
    mockSignupWithEmail.mockClear();
    mockFetchCurrentUser.mockClear();
    mockSetSession.mockClear();
  });

  it("creates an account with email and stores the session", async () => {
    const queryClient = createTestQueryClient();
    const navigation = { canGoBack: jest.fn(() => true), goBack: jest.fn(), replace: jest.fn() };
    const { getByPlaceholderText, getByText } = render(
      <QueryClientProvider client={queryClient}>
        <SignupScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.changeText(getByPlaceholderText("Full name"), "New User");
    fireEvent.changeText(getByPlaceholderText("Email"), "newuser@example.com");
    fireEvent.changeText(getByPlaceholderText("Password"), "secret123");
    fireEvent.press(getByText("Create account with email"));

    await waitFor(() => {
      expect(mockSignupWithEmail).toHaveBeenCalledWith({
        full_name: "New User",
        email: "newuser@example.com",
        password: "secret123",
      });
      expect(mockFetchCurrentUser).toHaveBeenCalledWith("signup-token");
      expect(mockSetSession).toHaveBeenCalledWith("signup-token", expect.objectContaining({ id: 5 }));
      expect(navigation.replace).toHaveBeenCalledWith("Main");
    });
  });

  it("goes back from the header action", async () => {
    const queryClient = createTestQueryClient();
    const navigation = { canGoBack: jest.fn(() => true), goBack: jest.fn(), replace: jest.fn() };
    const { getByLabelText } = render(
      <QueryClientProvider client={queryClient}>
        <SignupScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.press(getByLabelText("Go back"));

    expect(navigation.goBack).toHaveBeenCalled();
    expect(navigation.replace).not.toHaveBeenCalled();
  });
});
