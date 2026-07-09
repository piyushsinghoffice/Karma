import { useQuery } from "@tanstack/react-query";

import { fetchAnalyticsOverview } from "@/lib/api";

export function useAnalyticsOverview() {
  return useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: fetchAnalyticsOverview,
  });
}
