import { useQuery } from "@tanstack/react-query";

import { fetchNotifications } from "@/lib/api";
import { useSessionStore } from "@/store/session-store";


export function useNotifications() {
  const token = useSessionStore((state) => state.token);

  return useQuery({
    queryKey: ["notifications"],
    queryFn: () => fetchNotifications(token as string),
    enabled: Boolean(token),
  });
}
