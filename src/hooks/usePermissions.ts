import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/client";
import { queryKeys } from "../lib/queryKeys";

export function usePermissions(teamId: string | undefined, setId?: string) {
  return useQuery({
    queryKey: queryKeys.effectivePermissions(teamId ?? "", setId),
    queryFn: () => api.permissionsMe(teamId!, setId),
    enabled: !!teamId,
    staleTime: 60_000,
    retry: false,
  });
}
