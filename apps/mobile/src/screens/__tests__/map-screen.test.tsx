import { fireEvent, render } from "@testing-library/react-native";

import { MapScreen } from "../map-screen";

jest.mock("react-native-webview", () => ({
  WebView: "WebView",
}));

jest.mock("@/hooks/use-map-issues", () => ({
  useMapIssues: () => ({
    data: {
      results: [
        {
          id: 1,
          title: "Broken streetlight",
          description: "Dark lane",
          category: "broken_streetlight",
          severity: "medium",
          status: "open",
          latitude: "28.6139",
          longitude: "77.2090",
          address: "New Delhi",
          community_confidence: "80.00",
          upvote_count: 3,
          verification_count: 1,
          comment_count: 0,
          created_at: "2026-06-04T00:00:00Z",
        },
      ],
    },
    isRefetching: false,
    refetch: jest.fn(),
  }),
}));

describe("MapScreen", () => {
  it("closes an open filter dropdown when tapping outside", () => {
    const { getByLabelText, getByTestId, getByText, queryByText } = render(<MapScreen navigation={{ navigate: jest.fn() }} />);

    fireEvent.press(getByLabelText("Category filter"));
    expect(getByText("Open Manhole")).toBeTruthy();

    fireEvent.press(getByTestId("map-filter-dropdown-backdrop"));
    expect(queryByText("Open Manhole")).toBeNull();
  });

  it("switches directly between open filter dropdowns", () => {
    const { getByLabelText, getByText, queryByText } = render(<MapScreen navigation={{ navigate: jest.fn() }} />);

    fireEvent.press(getByLabelText("Category filter"));
    expect(getByText("Open Manhole")).toBeTruthy();

    fireEvent.press(getByLabelText("Status filter"));
    expect(queryByText("Open Manhole")).toBeNull();
    expect(getByText("Acknowledged")).toBeTruthy();
  });

  it("filters category options with the dropdown search", () => {
    const { getByLabelText, getByText, queryByText } = render(<MapScreen navigation={{ navigate: jest.fn() }} />);

    fireEvent.press(getByLabelText("Category filter"));
    fireEvent.changeText(getByLabelText("Category search"), "water");

    expect(getByText("Water Leakage")).toBeTruthy();
    expect(queryByText("Open Manhole")).toBeNull();
  });
});
