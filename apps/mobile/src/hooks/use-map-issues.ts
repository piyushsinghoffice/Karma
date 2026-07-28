import { useQuery } from "@tanstack/react-query";

import { ENABLE_DEV_MOCK_DATA, getMockIssues } from "@/dev/mock-data";
import { fetchMapIssues } from "@/lib/api";


export function useMapIssues(filters: { category: string; status: string }) {
  return useQuery({
    queryKey: ["map-issues", filters.category, filters.status],
    queryFn: async () => {
      if (ENABLE_DEV_MOCK_DATA) return getMockIssues(filters);
      try {
        const data = await fetchMapIssues(filters);
        return data;
      } catch (error) {
        throw error;
      }
    },
  });
}
