import { useQuery } from "@tanstack/react-query";

import { fetchReputationProfile } from "@/lib/api";
import { useSessionStore } from "@/store/session-store";


export function useReputationProfile() {
  const user = useSessionStore((state) => state.user);

  return useQuery({
    queryKey: ["reputation", user?.id],
    queryFn: () => fetchReputationProfile(user!.id),
    enabled: Boolean(user?.id),
  });
}
