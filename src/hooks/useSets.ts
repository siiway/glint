import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/client";
import { queryKeys } from "../lib/queryKeys";

export function useSets(teamId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.sets(teamId ?? ""),
    queryFn: () => api.listSets(teamId!),
    enabled: !!teamId,
    staleTime: 30_000,
    retry: false,
  });
}
