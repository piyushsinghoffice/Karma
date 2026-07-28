import { useQuery } from "@tanstack/react-query";

import { ENABLE_DEV_MOCK_DATA, mockAnalyticsOverview } from "@/dev/mock-data";
import { fetchAnalyticsOverview } from "@/lib/api";

export function useAnalyticsOverview() {
  return useQuery({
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
}
