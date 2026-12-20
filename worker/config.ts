import type { AppConfig, TeamSettings, SessionData } from "./types";
import { DEFAULT_APP_CONFIG, DEFAULT_SETTINGS } from "./types";

export function parseAllowedTeamIds(raw: string): string[] {
  return raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function canManageAppConfig(
  config: AppConfig,
  session: Pick<SessionData, "teams">,
  spaceId?: string,
) {
  const owners = parseAllowedTeamIds(config.owner_team_id || "");
  return session.teams.some(
    (team) =>
      team.role === "owner" &&
      (spaceId === undefined || team.id === spaceId) &&
      owners.includes(team.id),
  );
}

export async function getBranding(kv: KVNamespace, config: AppConfig) {
  const previous = parseAllowedTeamIds(config.allowed_team_id)[0];
  const legacy =
    previous &&
    (config.site_name === undefined || config.site_logo_url === undefined)
      ? await kv.get<Pick<AppConfig, "site_name" | "site_logo_url">>(
          `team_settings:${previous}`,
          "json",
        )
      : null;
  return {
    site_name: (config.site_name ?? legacy?.site_name)?.trim() || "Glint",
    site_logo_url:
      (config.site_logo_url ?? legacy?.site_logo_url)?.trim() || "",
  };
}

export async function getAppConfig(
  kv: KVNamespace,
  env?: { ALLOWED_TEAM_ID?: string },
): Promise<AppConfig> {
  const raw = await kv.get("config:app", "json");
  const base: AppConfig = {
    ...DEFAULT_APP_CONFIG,
    ...((raw as Partial<AppConfig> | null) ?? {}),
  };
  if (env?.ALLOWED_TEAM_ID?.trim()) {
    base.allowed_team_id = env.ALLOWED_TEAM_ID.trim();
    base.allowed_team_id_from_env = true;
  }
  return base;
}

export async function setAppConfig(
  kv: KVNamespace,
  patch: Partial<AppConfig>,
): Promise<AppConfig> {
  const current = await getAppConfig(kv);
  const updated = { ...current, ...patch };
  await kv.put("config:app", JSON.stringify(updated));
  return updated;
}

export async function getTeamSettings(
  kv: KVNamespace,
  teamId: string,
): Promise<TeamSettings> {
  return workspaceSettings(
    await kv.get<Partial<TeamSettings>>(`team_settings:${teamId}`, "json"),
  );
}

function workspaceSettings(raw: Partial<TeamSettings> | null): TeamSettings {
  const settings = { ...DEFAULT_SETTINGS, ...raw };
  return {
    accent_color: settings.accent_color,
    default_set_name: settings.default_set_name,
    allow_member_create_sets: settings.allow_member_create_sets,
    default_timezone: settings.default_timezone,
  };
}

export async function setTeamSettings(
  kv: KVNamespace,
  teamId: string,
  settings: Partial<TeamSettings>,
): Promise<TeamSettings> {
  const key = `team_settings:${teamId}`;
  const raw = await kv.get<Partial<TeamSettings>>(key, "json");
  const updated = { ...raw, ...settings };
  await kv.put(key, JSON.stringify(updated));
  return workspaceSettings(updated);
}

export async function ensureDefaultSet(
  db: D1Database,
  kv: KVNamespace,
  teamId: string,
  userId: string,
): Promise<void> {
  const settings = await getTeamSettings(kv, teamId);
  const name = settings.default_set_name || "Not Grouped";
  const existing = await db
    .prepare("SELECT id FROM todo_sets WHERE team_id = ? AND name = ? LIMIT 1")
    .bind(teamId, name)
    .first();
  if (existing) return;
  await db
    .prepare(
      "INSERT INTO todo_sets (id, team_id, user_id, name, sort_order) VALUES (?, ?, ?, ?, 0)",
    )
    .bind(crypto.randomUUID(), teamId, userId, name)
    .run();
}
