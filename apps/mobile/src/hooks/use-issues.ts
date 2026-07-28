import { useQuery } from "@tanstack/react-query";

import { ENABLE_DEV_MOCK_DATA, getMockIssueDetail, getMockIssues } from "@/dev/mock-data";
import { fetchIssues, fetchJson } from "@/lib/api";
import { Issue, IssueDetail } from "@/types";

type PaginatedIssues = {
  count: number;
  results: Issue[];
};

export function useIssues() {
  return useQuery({
    queryKey: ["issues"],
    queryFn: async () => {
      if (ENABLE_DEV_MOCK_DATA) return getMockIssues();
      try {
        const data = await fetchIssues();
        return data;
      } catch (error) {
        throw error;
      }
    },
  });
}

export function useFilteredIssues(filters: { reporter?: number; verified_by?: number; status?: string }, enabled = true) {
  return useQuery({
    queryKey: ["issues", filters],
    queryFn: async () => {
      if (ENABLE_DEV_MOCK_DATA) return getMockIssues(filters);
      try {
        const data = await fetchIssues(filters);
        return data;
      } catch (error) {
        throw error;
      }
    },
    enabled,
  });
}

export function useIssueDetail(issueId: number) {
  return useQuery({
    queryKey: ["issue", issueId],
    queryFn: async () => {
      const mockIssue = ENABLE_DEV_MOCK_DATA ? getMockIssueDetail(issueId) : undefined;
      if (mockIssue) return mockIssue;
      return fetchJson<IssueDetail>(`/issues/${issueId}/`);
    },
  });
}
