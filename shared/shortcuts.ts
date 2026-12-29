export const DEFAULT_KEYS = {
  prev: "j",
  next: "k",
  first: "gg",
  last: "G",
  toggle: "x",
  edit: "e",
  create: "n",
  addAfter: "o",
  addChild: "Enter",
  comment: "c",
  move: "m",
  delete: "d",
  select: " ",
  prevSet: "h",
  nextSet: "l",
} as const;
export type ShortcutId = keyof typeof DEFAULT_KEYS;
export type KeyBindings = Record<ShortcutId, string>;
export const shortcutIds = Object.keys(DEFAULT_KEYS) as ShortcutId[];

export function isAllowedKey(key: string) {
  return key === "Enter" || (/^[ -~]$/.test(key) && key !== "/" && key !== "?");
}

export function keyLabel(key: string) {
  if (key === " ") return "Space";
  if (key === "gg") return "g g";
  return /^[A-Z]$/.test(key) ? `Shift + ${key}` : key;
}

export function keyConflict(
  bindings: KeyBindings,
  id: ShortcutId,
  key: string,
) {
  return shortcutIds.find(
    (other) =>
      other !== id &&
      (bindings[other] === key ||
        (bindings[other] === "gg" && key === "g") ||
        (key === "gg" && bindings[other] === "g")),
  );
}

export function validShortcuts(value: unknown): value is Partial<KeyBindings> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  for (const [id, key] of Object.entries(value)) {
    if (
      !Object.hasOwn(DEFAULT_KEYS, id) ||
      typeof key !== "string" ||
      !(isAllowedKey(key) || (id === "first" && key === "gg"))
    )
      return false;
  }
  const bindings = { ...DEFAULT_KEYS, ...value };
  return shortcutIds.every((id) => !keyConflict(bindings, id, bindings[id]));
}

export function bindingsFor(overrides?: Partial<KeyBindings>): KeyBindings {
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides))
    return { ...DEFAULT_KEYS };
  const cleaned: Record<string, string> = {};
  for (const [id, key] of Object.entries(overrides)) {
    if (Object.hasOwn(DEFAULT_KEYS, id) && typeof key === "string") {
      cleaned[id] = key;
    }
  }
  return validShortcuts(cleaned)
    ? { ...DEFAULT_KEYS, ...cleaned }
    : { ...DEFAULT_KEYS };
}
