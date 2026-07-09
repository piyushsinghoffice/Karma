import { render } from "@testing-library/react-native";

import { InsightsScreen } from "../insights-screen";

jest.mock("@/hooks/use-civic-insights", () => ({
  useCivicInsights: () => ({
    overview: {
      isLoading: false,
      data: {
        total_issues: 42,
        open_issues: 18,
        resolved_issues: 24,
        resolution_rate: "57.14",
        average_resolution_hours: "36.00",
      },
    },
    constituencies: {
      isLoading: false,
      data: {
        results: [
          {
            constituency: 1,
            constituency_name: "New Delhi",
            total_issues: 12,
            resolution_rate: "50.00",
            top_category: "pothole",
          },
        ],
      },
    },
    representatives: {
      isLoading: false,
      data: {
        results: [
          {
            representative: 10,
            representative_name: "Asha Verma",
            total_issues: 15,
            open_issues: 6,
            resolution_rate: "60.00",
            average_resolution_hours: "40.00",
          },
        ],
      },
    },
    directory: {
      isLoading: false,
      data: {
        results: [
          {
            id: 10,
            name: "Asha Verma",
            role: "MLA",
            party: "Independent",
            constituency: 1,
            constituency_name: "New Delhi",
            district_name: "New Delhi",
            state_name: "Delhi",
            term_start: "2024-01-01",
            term_end: null,
            is_active: true,
          },
        ],
      },
    },
  }),
}));

describe("InsightsScreen", () => {
  it("renders analytics and representative directory data", () => {
    const { getByText, getAllByText } = render(<InsightsScreen />);

    expect(getByText("42 tracked civic issues")).toBeTruthy();
    expect(getByText("Top constituencies")).toBeTruthy();
    expect(getAllByText("Asha Verma")).toHaveLength(2);
    expect(getByText("MLA • Independent")).toBeTruthy();
  });
});
