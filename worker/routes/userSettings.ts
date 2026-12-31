import { Hono } from "hono";
import type { Bindings, Variables, UserSettings } from "../types";
import { requireAuth } from "../auth";
import { DEFAULT_KEYS, validShortcuts } from "../../shared/shortcuts";
import { validPrefixes } from "../../shared/searchPrefixes";

const userSettings = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const KV_KEY = (userId: string) => `user_settings:${userId}`;

userSettings.get("/api/user/settings", requireAuth, async (c) => {
  const session = c.get("session");
  const settings =
    (await c.env.KV.get<UserSettings>(KV_KEY(session.userId), "json")) ?? {};
  return c.json({ settings });
});

userSettings.put("/api/user/settings", requireAuth, async (c) => {
  const session = c.get("session");
  const body = await c.req.json<Partial<UserSettings>>();
  if (
    "shortcuts" in body &&
    body.shortcuts &&
    typeof body.shortcuts === "object" &&
    !Array.isArray(body.shortcuts)
  ) {
    const cleaned: Record<string, unknown> = {};
    for (const [id, key] of Object.entries(body.shortcuts)) {
      if (Object.hasOwn(DEFAULT_KEYS, id)) cleaned[id] = key;
    }
    body.shortcuts = cleaned as typeof body.shortcuts;
  }
  const flags = [
    "collapse_completed",
    "focus_after_create",
    "focus_on_open",
    "add_todo_at_top",
    "search_all_sets",
  ] as const;
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    ("shortcuts" in body && !validShortcuts(body.shortcuts)) ||
    ("search_prefixes" in body && !validPrefixes(body.search_prefixes)) ||
    flags.some((key) => key in body && typeof body[key] !== "boolean")
  )
    return c.json({ error: "invalid_settings" }, 400);

  const existing =
    (await c.env.KV.get<UserSettings>(KV_KEY(session.userId), "json")) ?? {};

  const allowed: (keyof UserSettings)[] = [
    "action_bar",
    "realtime_transport",
    "workspace_favicon",
    "detailed_status",
    "personal_avatar_icon",
    "complete_sound_enabled",
    "complete_sound_url",
    "keyboard_nav",
    "shortcuts",
    "search_prefixes",
    ...flags,
  ];
  const patch: UserSettings = { ...existing };
  for (const key of allowed) {
    if (key in body) (patch as Record<string, unknown>)[key] = body[key];
  }

  await c.env.KV.put(KV_KEY(session.userId), JSON.stringify(patch));
  return c.json({ settings: patch });
});

export default userSettings;
