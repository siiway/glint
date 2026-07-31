import { useState, useEffect, useCallback } from "react";

export type UserSettings = {
  action_bar?: string[] | null;
  realtime_transport?: "ws" | "sse" | "auto" | "none";
  workspace_favicon?: boolean;
  detailed_status?: boolean;
  personal_avatar_icon?: boolean;
  complete_sound_enabled?: boolean;
  complete_sound_url?: string;
};

/** Default completion sound used when the user has not set a custom URL. */
export const DEFAULT_COMPLETE_SOUND_URL =
  "https://ghsrc.wyf9.top/dl/todo-ding.mp3";

const LS_KEY = "glint_user_settings_cache";

function readCache(): UserSettings {
  try {
    const v = localStorage.getItem(LS_KEY);
    if (v) {
      const parsed = JSON.parse(v);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
        return parsed as UserSettings;
    }
  } catch (error) {
    void error;
  }
  return {};
}

function writeCache(s: UserSettings) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(s));
  } catch (error) {
    void error;
  }
}

export function useUserSettings() {
  const [settings, setSettings] = useState<UserSettings>(readCache);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/user/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { settings: UserSettings } | null) => {
        if (data) {
          setSettings(data.settings);
          writeCache(data.settings);
        }
      })
      .catch((error: unknown) => {
        void error;
      })
      .finally(() => setLoading(false));
  }, []);

  const update = useCallback(async (patch: Partial<UserSettings>) => {
    let previous: UserSettings | null = null;
    setSettings((prev) => {
      previous = prev;
      const next = { ...prev, ...patch };
      writeCache(next);
      return next;
    });

    const res = await fetch("/api/user/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });

    if (!res.ok) {
      if (previous) {
        setSettings(previous);
        writeCache(previous);
      }
      let message = `HTTP ${res.status}`;
      try {
        const data = (await res.json()) as { error?: string };
        if (data.error) message = data.error;
      } catch (error) {
        void error;
      }
      throw new Error(message);
    }
  }, []);

  return { settings, loading, update };
}
