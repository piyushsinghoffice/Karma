import { useQuery } from "@tanstack/react-query";

import { fetchIssues, fetchJson } from "@/lib/api";
import { Issue, IssueDetail } from "@/types";

type PaginatedIssues = {
  count: number;
  results: Issue[];
};

export function useIssues() {
  return useQuery({
    queryKey: ["issues"],
    queryFn: () => fetchIssues(),
  });
}

export function useFilteredIssues(filters: { reporter?: number; verified_by?: number; status?: string }, enabled = true) {
  return useQuery({
    queryKey: ["issues", filters],
    queryFn: () => fetchIssues(filters),
    enabled,
  });
}

export function useIssueDetail(issueId: number) {
  return useQuery({
    queryKey: ["issue", issueId],
    queryFn: () => fetchJson<IssueDetail>(`/issues/${issueId}/`),
  });
}
