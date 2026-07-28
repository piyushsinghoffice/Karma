import { useQuery } from "@tanstack/react-query";

import { ENABLE_DEV_MOCK_DATA, mockReputationProfile } from "@/dev/mock-data";
import { fetchReputationProfile } from "@/lib/api";
import { useSessionStore } from "@/store/session-store";


export function useReputationProfile() {
  const user = useSessionStore((state) => state.user);

  return useQuery({
    queryKey: ["reputation", user?.id],
    queryFn: () => {
      if (ENABLE_DEV_MOCK_DATA) return mockReputationProfile;
      return fetchReputationProfile(user!.id);
    },
    enabled: Boolean(user?.id),
  });
}
