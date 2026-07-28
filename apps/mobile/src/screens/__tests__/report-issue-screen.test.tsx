import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { QueryClientProvider } from "@tanstack/react-query";

import { createTestQueryClient } from "@/test-utils/query-client";
import { ReportIssueScreen } from "../report-issue-screen";

const mockCreateIssue = jest.fn().mockResolvedValue({ id: 42 });
const mockLaunchCameraAsync = jest.fn().mockResolvedValue({
  canceled: false,
  assets: [
    {
      uri: "file:///issue.jpg",
      fileName: "issue.jpg",
      mimeType: "image/jpeg",
    },
  ],
});
const mockRequestCameraPermissionsAsync = jest.fn().mockResolvedValue({ status: "granted" });
const mockRequestMediaLibraryPermissionsAsync = jest.fn().mockResolvedValue({ status: "granted" });
const mockRequestForegroundPermissionsAsync = jest.fn().mockResolvedValue({ status: "granted" });
const mockGetCurrentPositionAsync = jest.fn().mockResolvedValue({
  coords: { latitude: 28.6139, longitude: 77.209 },
});
const mockReverseGeocodeAsync = jest.fn().mockResolvedValue([
  {
    name: "Connaught Place",
    street: "Outer Circle",
    city: "New Delhi",
    region: "Delhi",
  },
]);

jest.mock("expo-image-picker", () => ({
  MediaTypeOptions: { Images: "Images" },
  launchCameraAsync: (...args: unknown[]) => mockLaunchCameraAsync(...args),
  launchImageLibraryAsync: jest.fn(),
  requestCameraPermissionsAsync: (...args: unknown[]) => mockRequestCameraPermissionsAsync(...args),
  requestMediaLibraryPermissionsAsync: (...args: unknown[]) => mockRequestMediaLibraryPermissionsAsync(...args),
}));

jest.mock("expo-location", () => ({
  Accuracy: { Balanced: "balanced" },
  requestForegroundPermissionsAsync: (...args: unknown[]) => mockRequestForegroundPermissionsAsync(...args),
  getCurrentPositionAsync: (...args: unknown[]) => mockGetCurrentPositionAsync(...args),
  reverseGeocodeAsync: (...args: unknown[]) => mockReverseGeocodeAsync(...args),
}));

jest.mock("@/lib/api", () => ({
  createIssue: (...args: unknown[]) => mockCreateIssue(...args),
}));

jest.mock("@/store/session-store", () => ({
  useSessionStore: (
    selector: (state: { isAuthenticated: boolean; token: string }) => unknown,
  ) => selector({ isAuthenticated: true, token: "session-token" }),
}));

describe("ReportIssueScreen", () => {
  beforeEach(() => {
    mockCreateIssue.mockClear();
    mockLaunchCameraAsync.mockClear();
    mockRequestCameraPermissionsAsync.mockClear();
    mockRequestMediaLibraryPermissionsAsync.mockClear();
    mockRequestForegroundPermissionsAsync.mockClear();
    mockGetCurrentPositionAsync.mockClear();
    mockReverseGeocodeAsync.mockClear();
  });

  it("submits an issue after capturing photo and GPS location", async () => {
    const queryClient = createTestQueryClient();
    const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
    const navigation = { canGoBack: jest.fn(() => true), goBack: jest.fn(), navigate: jest.fn(), replace: jest.fn() };
    const { getByPlaceholderText, getByText } = render(
      <QueryClientProvider client={queryClient}>
        <ReportIssueScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.changeText(getByPlaceholderText("Short title"), "Massive pothole");
    fireEvent.changeText(getByPlaceholderText("Describe what happened"), "It is forcing traffic into the next lane.");
    fireEvent.press(getByText("Capture photo"));
    fireEvent.press(getByText("Capture GPS location"));

    await waitFor(() => {
      expect(getByText("1 photo selected")).toBeTruthy();
      expect(getByText("GPS captured")).toBeTruthy();
    });

    fireEvent.press(getByText("Submit issue"));

    await waitFor(() => {
      expect(mockCreateIssue).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Massive pothole",
          description: "It is forcing traffic into the next lane.",
          category: "pothole",
          latitude: 28.6139,
          longitude: 77.209,
          address: "Connaught Place, Outer Circle, New Delhi, Delhi",
          images: [
            {
              uri: "file:///issue.jpg",
              name: "issue.jpg",
              type: "image/jpeg",
            },
          ],
        }),
        "session-token",
      );
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["issues"] });
      expect(navigation.navigate).toHaveBeenCalledWith("IssueDetails", { issueId: 42 });
    });
  });

  it("submits the selected dropdown category", async () => {
    const queryClient = createTestQueryClient();
    const navigation = { canGoBack: jest.fn(() => true), goBack: jest.fn(), navigate: jest.fn(), replace: jest.fn() };
    const { getByLabelText, getByPlaceholderText, getByText } = render(
      <QueryClientProvider client={queryClient}>
        <ReportIssueScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.changeText(getByPlaceholderText("Short title"), "Signal failure");
    fireEvent.changeText(getByPlaceholderText("Describe what happened"), "The traffic signal is not working.");
    fireEvent.press(getByLabelText("Issue category"));
    fireEvent.press(getByText("Traffic Signal"));
    fireEvent.press(getByText("Capture photo"));
    fireEvent.press(getByText("Capture GPS location"));

    await waitFor(() => {
      expect(getByText("1 photo selected")).toBeTruthy();
      expect(getByText("GPS captured")).toBeTruthy();
    });

    fireEvent.press(getByText("Submit issue"));

    await waitFor(() => {
      expect(mockCreateIssue).toHaveBeenCalledWith(
        expect.objectContaining({
          category: "traffic_signal",
        }),
        "session-token",
      );
    });
  });

  it("filters report categories with dropdown search", () => {
    const queryClient = createTestQueryClient();
    const navigation = { canGoBack: jest.fn(() => true), goBack: jest.fn(), navigate: jest.fn(), replace: jest.fn() };
    const { getByLabelText, getByText, queryByText } = render(
      <QueryClientProvider client={queryClient}>
        <ReportIssueScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.press(getByLabelText("Issue category"));
    fireEvent.changeText(getByLabelText("Category search"), "water");

    expect(getByText("Water Leakage")).toBeTruthy();
    expect(queryByText("Open Manhole")).toBeNull();
  });

  it("goes back from the header action", () => {
    const queryClient = createTestQueryClient();
    const navigation = { canGoBack: jest.fn(() => true), goBack: jest.fn(), navigate: jest.fn(), replace: jest.fn() };
    const { getByLabelText } = render(
      <QueryClientProvider client={queryClient}>
        <ReportIssueScreen navigation={navigation} />
      </QueryClientProvider>,
    );

    fireEvent.press(getByLabelText("Go back"));

    expect(navigation.goBack).toHaveBeenCalled();
    expect(navigation.replace).not.toHaveBeenCalled();
  });
});
