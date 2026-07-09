import { useQuery } from "@tanstack/react-query";

import { fetchMapIssues } from "@/lib/api";


export function useMapIssues(filters: { category: string; status: string }) {
  return useQuery({
    queryKey: ["map-issues", filters.category, filters.status],
    queryFn: () => fetchMapIssues(filters),
  });
}
