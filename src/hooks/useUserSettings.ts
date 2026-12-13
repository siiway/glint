import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/client";
import { queryKeys } from "../lib/queryKeys";
import type { UserSettings } from "../types";

const CACHE_KEY = "glint_user_settings_cache";

export const DEFAULT_COMPLETE_SOUND_URL =
  "https://ghsrc.wyf9.top/dl/todo-ding.mp3";

function readCache(): UserSettings {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as UserSettings;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function writeCache(settings: UserSettings) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function useUserSettings() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.userSettings,
    queryFn: () => api.userSettings(),
    staleTime: 60_000,
    initialData: () => ({ settings: readCache() }),
    initialDataUpdatedAt: 0,
  });

  const mutation = useMutation({
    mutationFn: (patch: Partial<UserSettings>) => api.patchUserSettings(patch),
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.userSettings });
      const previous = queryClient.getQueryData<{ settings: UserSettings }>(
        queryKeys.userSettings,
      );
      const next = { ...(previous?.settings ?? {}), ...patch };
      queryClient.setQueryData(queryKeys.userSettings, { settings: next });
      writeCache(next);
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.userSettings, context.previous);
        writeCache(context.previous.settings);
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.userSettings, data);
      writeCache(data.settings);
    },
  });

  return {
    settings: query.data?.settings ?? {},
    loading: query.isPending,
    update: mutation.mutateAsync,
  };
}

export function getCachedUserSettings(): UserSettings {
  return readCache();
}
