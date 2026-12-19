import { describe, expect, it } from "vitest";
import {
  DEFAULT_KEYS,
  bindingsFor,
  isAllowedKey,
  keyConflict,
  keyLabel,
  validShortcuts,
  type KeyBindings,
} from "../../shared/shortcuts";
import {
  EMPTY_KEY_STATE,
  SEQUENCE_WINDOW_MS,
  resolveListKey,
  type KeyContext,
} from "./listKeys";

const rows = ["a", "b", "c", "d"];

function press(
  key: string,
  overrides: Partial<KeyContext> = {},
): ReturnType<typeof resolveListKey> {
  return resolveListKey({
    key,
    rows,
    focusedId: null,
    state: EMPTY_KEY_STATE,
    now: 1000,
    ...overrides,
  });
}

describe("shortcut bindings", () => {
  it("allows single printable keys and Enter", () => {
    expect(isAllowedKey("Enter")).toBe(true);
    expect(isAllowedKey("a")).toBe(true);
    expect(isAllowedKey("G")).toBe(true);
    expect(isAllowedKey(" ")).toBe(true);
    expect(isAllowedKey("~")).toBe(true);
    expect(isAllowedKey("/")).toBe(false);
    expect(isAllowedKey("?")).toBe(false);
    expect(isAllowedKey("gg")).toBe(false);
    expect(isAllowedKey("ArrowDown")).toBe(false);
    expect(isAllowedKey("Escape")).toBe(false);
    expect(isAllowedKey("F10")).toBe(false);
    expect(isAllowedKey("？")).toBe(false);
  });

  it("labels space, gg and uppercase keys", () => {
    expect(keyLabel(" ")).toBe("Space");
    expect(keyLabel("gg")).toBe("g g");
    expect(keyLabel("G")).toBe("Shift + G");
    expect(keyLabel("g")).toBe("g");
    expect(keyLabel("Enter")).toBe("Enter");
  });

  it("finds direct and gg conflicts while ignoring the current action", () => {
    expect(keyConflict(DEFAULT_KEYS, "toggle", "e")).toBe("edit");
    expect(keyConflict(DEFAULT_KEYS, "toggle", "t")).toBeUndefined();
    expect(keyConflict(DEFAULT_KEYS, "toggle", "x")).toBeUndefined();
    expect(keyConflict(DEFAULT_KEYS, "first", "z")).toBeUndefined();
    expect(keyConflict({ ...DEFAULT_KEYS, toggle: "g" }, "toggle", "g")).toBe(
      "first",
    );
    const customG = { ...DEFAULT_KEYS, first: "q", toggle: "g" } as KeyBindings;
    expect(keyConflict(customG, "edit", "gg")).toBe("toggle");
    expect(keyConflict(DEFAULT_KEYS, "first", "gg")).toBeUndefined();
  });

  it("accepts valid partial, swapped and first overrides", () => {
    expect(validShortcuts({})).toBe(true);
    expect(validShortcuts({ toggle: "t", delete: "y" })).toBe(true);
    expect(validShortcuts({ prev: "k", next: "j" })).toBe(true);
    expect(validShortcuts({ first: "gg" })).toBe(true);
    expect(validShortcuts({ first: "q" })).toBe(true);
    expect(validShortcuts({ addChild: "Enter" })).toBe(true);
  });

  it("rejects malformed values and unknown actions", () => {
    expect(validShortcuts(null)).toBe(false);
    expect(validShortcuts(undefined)).toBe(false);
    expect(validShortcuts("toggle")).toBe(false);
    expect(validShortcuts([])).toBe(false);
    expect(validShortcuts({ jump: "q" })).toBe(false);
    expect(validShortcuts({ toggle: 1 })).toBe(false);
  });

  it("rejects duplicate and gg conflicts", () => {
    expect(validShortcuts({ toggle: "e" })).toBe(false);
    expect(validShortcuts({ prev: "g", first: "gg" })).toBe(false);
    expect(validShortcuts({ toggle: "gg" })).toBe(false);
    expect(validShortcuts({ first: "/" })).toBe(false);
  });

  it("rejects fixed shortcut keys", () => {
    const fixed = [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Escape",
      "F10",
      "/",
      "?",
    ];
    for (const key of fixed) {
      expect(isAllowedKey(key)).toBe(false);
      expect(validShortcuts({ toggle: key })).toBe(false);
      expect(bindingsFor({ toggle: key })).toEqual(DEFAULT_KEYS);
    }
  });

  it("merges valid overrides and falls back to defaults on invalid ones", () => {
    const custom = bindingsFor({ toggle: "t", delete: "y" });
    expect(custom).toEqual({ ...DEFAULT_KEYS, toggle: "t", delete: "y" });
    expect(custom).not.toBe(DEFAULT_KEYS);
    expect(bindingsFor({ toggle: "e" })).toEqual(DEFAULT_KEYS);
    expect(bindingsFor({ toggle: "e" })).not.toBe(DEFAULT_KEYS);
    expect(bindingsFor()).toEqual(DEFAULT_KEYS);
  });
});

describe("resolveListKey bindings", () => {
  it("routes custom keys and releases the old keys", () => {
    const bindings = bindingsFor({
      toggle: "t",
      edit: "r",
      delete: "y",
      next: "s",
      prev: "w",
    });
    expect(press("t", { bindings, focusedId: "a" }).action).toEqual({
      type: "toggle",
    });
    expect(press("x", { bindings, focusedId: "a" })).toEqual({
      handled: false,
      state: EMPTY_KEY_STATE,
    });
    expect(press("r", { bindings, focusedId: "a" }).action).toEqual({
      type: "edit",
    });
    expect(press("e", { bindings, focusedId: "a" })).toEqual({
      handled: false,
      state: EMPTY_KEY_STATE,
    });
    expect(press("y", { bindings, focusedId: "b" }).action).toEqual({
      type: "delete",
    });
    expect(press("d", { bindings, focusedId: "b" })).toEqual({
      handled: false,
      state: EMPTY_KEY_STATE,
    });
    expect(press("s", { bindings, focusedId: "a" }).action).toEqual({
      type: "focus",
      index: 1,
    });
    expect(press("w", { bindings, focusedId: "c" }).action).toEqual({
      type: "focus",
      index: 1,
    });
    expect(press("k", { bindings, focusedId: "a" }).handled).toBe(false);
    expect(press("j", { bindings, focusedId: "a" }).handled).toBe(false);
  });

  it("creates with n and deletes with one d", () => {
    expect(press("n")).toEqual({
      handled: true,
      state: EMPTY_KEY_STATE,
      action: { type: "create" },
    });
    const bindings = bindingsFor({ create: "q" });
    expect(press("q", { bindings })).toEqual({
      handled: true,
      state: EMPTY_KEY_STATE,
      action: { type: "create" },
    });
    expect(press("n", { bindings })).toEqual({
      handled: false,
      state: EMPTY_KEY_STATE,
    });
    expect(press("d", { focusedId: "b" })).toEqual({
      handled: true,
      state: EMPTY_KEY_STATE,
      action: { type: "delete" },
    });
    expect(press("d", { focusedId: "b" })).toEqual({
      handled: true,
      state: EMPTY_KEY_STATE,
      action: { type: "delete" },
    });
    expect(press("d")).toEqual({
      handled: false,
      state: EMPTY_KEY_STATE,
    });
  });

  it("handles fresh, stale and interrupted gg sequences", () => {
    const first = press("g", { focusedId: "c", now: 1000 });
    expect(first).toEqual({
      handled: true,
      state: { pending: "goto", at: 1000 },
    });
    expect(
      resolveListKey({
        key: "g",
        rows,
        focusedId: "c",
        state: first.state,
        now: 1100,
      }),
    ).toEqual({
      handled: true,
      state: EMPTY_KEY_STATE,
      action: { type: "focus", index: 0 },
    });
    const staleAt = 1000 + SEQUENCE_WINDOW_MS + 1;
    expect(
      resolveListKey({
        key: "g",
        rows,
        focusedId: "c",
        state: first.state,
        now: staleAt,
      }),
    ).toEqual({
      handled: true,
      state: { pending: "goto", at: staleAt },
    });
    const interrupted = resolveListKey({
      key: "k",
      rows,
      focusedId: "c",
      state: first.state,
      now: 1100,
    });
    expect(interrupted.action).toEqual({ type: "focus", index: 3 });
    expect(interrupted.state).toEqual(EMPTY_KEY_STATE);
  });

  it("uses a custom first key without a gg sequence", () => {
    const bindings = bindingsFor({ first: "q" });
    expect(press("q", { bindings, focusedId: "c" })).toEqual({
      handled: true,
      state: EMPTY_KEY_STATE,
      action: { type: "focus", index: 0 },
    });
    expect(press("g", { bindings, focusedId: "c" })).toEqual({
      handled: false,
      state: EMPTY_KEY_STATE,
    });
  });

  it("keeps fixed navigation keys working with custom bindings", () => {
    const bindings = bindingsFor({ next: "s", prev: "w", toggle: "t" });
    expect(press("ArrowDown", { bindings, focusedId: "a" }).action).toEqual({
      type: "focus",
      index: 1,
    });
    expect(press("ArrowUp", { bindings, focusedId: "b" }).action).toEqual({
      type: "focus",
      index: 0,
    });
    expect(press("ArrowRight", { bindings, focusedId: "a" }).action).toEqual({
      type: "expand",
    });
    expect(press("ArrowRight", { bindings })).toEqual({
      handled: false,
      state: EMPTY_KEY_STATE,
    });
    expect(press("ArrowLeft", { bindings, focusedId: "a" }).action).toEqual({
      type: "collapse",
    });
    expect(press("ArrowLeft", { bindings })).toEqual({
      handled: false,
      state: EMPTY_KEY_STATE,
    });
    expect(press("Escape", { bindings })).toEqual({
      handled: true,
      state: EMPTY_KEY_STATE,
      action: { type: "escape" },
    });
  });
});
