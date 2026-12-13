export const ALL_ACTION_KEYS = [
  "add_before",
  "add_after",
  "add_subtodo",
  "edit",
  "complete",
  "assign_self",
  "assign",
  "comment",
  "move",
  "delete",
] as const;

export type ActionKey = (typeof ALL_ACTION_KEYS)[number];

export const BUILTIN_SITE_DEFAULT: ActionKey[] = [
  "add_after",
  "edit",
  "complete",
  "delete",
];

const WS_KEY = (spaceId: string) => `glint_action_bar_ws_${spaceId}`;

function isActionKey(value: unknown): value is ActionKey {
  return (
    typeof value === "string" &&
    (ALL_ACTION_KEYS as readonly string[]).includes(value)
  );
}

function parseKeys(raw: string | null): ActionKey[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.every(isActionKey)) {
      return parsed as ActionKey[];
    }
  } catch {
    // ignore
  }
  return null;
}

export function loadWorkspaceActionBar(spaceId: string): ActionKey[] | null {
  try {
    return parseKeys(localStorage.getItem(WS_KEY(spaceId)));
  } catch {
    return null;
  }
}

export function saveWorkspaceActionBar(spaceId: string, keys: ActionKey[]) {
  try {
    localStorage.setItem(WS_KEY(spaceId), JSON.stringify(keys));
  } catch {
    // ignore
  }
}

export function clearWorkspaceActionBar(spaceId: string) {
  try {
    localStorage.removeItem(WS_KEY(spaceId));
  } catch {
    // ignore
  }
}

/**
 * The action bar in effect for a workspace: the person's choice, then the
 * workspace's, then the site default.
 */
export function getEffectiveActions(
  spaceId: string,
  siteDefault: ActionKey[],
  userActionBar: string[] | null | undefined,
): ActionKey[] {
  if (Array.isArray(userActionBar)) {
    const valid = userActionBar.filter(isActionKey);
    if (valid.length === userActionBar.length) return valid;
  }
  return loadWorkspaceActionBar(spaceId) ?? siteDefault;
}
