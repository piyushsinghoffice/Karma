import { useQuery } from "@tanstack/react-query";

import {
  fetchConstituencyAnalytics,
  fetchConstituencyById,
  fetchRepresentativeAnalytics,
  fetchRepresentativeById,
} from "@/lib/api";

export function useRepresentativeDetails(representativeId: number) {
  const directory = useQuery({
    queryKey: ["representative", representativeId],
    queryFn: () => fetchRepresentativeById(representativeId),
  });

  const analytics = useQuery({
    queryKey: ["analytics", "representatives", representativeId],
    queryFn: () => fetchRepresentativeAnalytics({ representative: representativeId }),
  });

  return { directory, analytics };
}

export function useConstituencyDetails(constituencyId: number) {
  const directory = useQuery({
    queryKey: ["constituency", constituencyId],
    queryFn: () => fetchConstituencyById(constituencyId),
  });

  const analytics = useQuery({
    queryKey: ["analytics", "constituencies", constituencyId],
    queryFn: () => fetchConstituencyAnalytics({ constituency: constituencyId }),
  });

  return { directory, analytics };
}
