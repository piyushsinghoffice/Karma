import { useQuery } from "@tanstack/react-query";

import {
  fetchAnalyticsOverview,
  fetchConstituencyAnalytics,
  fetchRepresentativeAnalytics,
  fetchRepresentatives,
} from "@/lib/api";

export function useCivicInsights() {
  const overview = useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: fetchAnalyticsOverview,
  });

  const constituencies = useQuery({
    queryKey: ["analytics", "constituencies"],
    queryFn: () => fetchConstituencyAnalytics(),
  });

  const representatives = useQuery({
    queryKey: ["analytics", "representatives"],
    queryFn: () => fetchRepresentativeAnalytics(),
  });

  const directory = useQuery({
    queryKey: ["representatives", "active"],
    queryFn: () => fetchRepresentatives({ is_active: true }),
  });

  return { overview, constituencies, representatives, directory };
}
