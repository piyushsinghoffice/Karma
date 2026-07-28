import { useQuery } from "@tanstack/react-query";

import {
  ENABLE_DEV_MOCK_DATA,
  mockAnalyticsOverview,
  mockConstituencyAnalytics,
  mockRepresentativeAnalytics,
  mockRepresentatives,
} from "@/dev/mock-data";
import {
  fetchAnalyticsOverview,
  fetchConstituencyAnalytics,
  fetchRepresentativeAnalytics,
  fetchRepresentatives,
} from "@/lib/api";

export function useCivicInsights() {
  const overview = useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: async () => {
      if (ENABLE_DEV_MOCK_DATA) return mockAnalyticsOverview;
      try {
        const data = await fetchAnalyticsOverview();
        return data;
      } catch (error) {
        throw error;
      }
    },
  });

  const constituencies = useQuery({
    queryKey: ["analytics", "constituencies"],
    queryFn: async () => {
      if (ENABLE_DEV_MOCK_DATA) return mockConstituencyAnalytics;
      try {
        const data = await fetchConstituencyAnalytics();
        return data;
      } catch (error) {
        throw error;
      }
    },
  });

  const representatives = useQuery({
    queryKey: ["analytics", "representatives"],
    queryFn: async () => {
      if (ENABLE_DEV_MOCK_DATA) return mockRepresentativeAnalytics;
      try {
        const data = await fetchRepresentativeAnalytics();
        return data;
      } catch (error) {
        throw error;
      }
    },
  });

  const directory = useQuery({
    queryKey: ["representatives", "active"],
    queryFn: async () => {
      if (ENABLE_DEV_MOCK_DATA) return mockRepresentatives;
      try {
        const data = await fetchRepresentatives({ is_active: true });
        return data;
      } catch (error) {
        throw error;
      }
    },
  });

  return { overview, constituencies, representatives, directory };
}
