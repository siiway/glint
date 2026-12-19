import { describe, expect, it } from "vitest";
import {
  EMPTY_KEY_STATE,
  SEQUENCE_WINDOW_MS,
  isHelpShortcut,
  isTypingTarget,
  rangeIds,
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

describe("resolveListKey", () => {
  it("k from nowhere goes to the first row", () => {
    expect(press("k").action).toEqual({ type: "focus", index: 0 });
  });

  it("k moves down and clamps at the last row", () => {
    expect(press("k", { focusedId: "b" }).action).toEqual({
      type: "focus",
      index: 2,
    });
    expect(press("k", { focusedId: "d" }).action).toEqual({
      type: "focus",
      index: 3,
    });
  });

  it("j from nowhere goes to the last row, then moves up", () => {
    expect(press("j").action).toEqual({ type: "focus", index: 3 });
    expect(press("j", { focusedId: "b" }).action).toEqual({
      type: "focus",
      index: 0,
    });
  });

  it.each([
    ["ArrowUp", 0],
    ["ArrowDown", 2],
  ] as const)("%s navigates the visible rows", (key, index) => {
    expect(press(key, { focusedId: "b" }).action).toEqual({
      type: "focus",
      index,
    });
    expect(press(key, { rows: [] }).action).toBeUndefined();
  });

  it("G jumps to the end and gg to the start", () => {
    expect(press("G", { focusedId: "a" }).action).toEqual({
      type: "focus",
      index: 3,
    });
    const first = press("g", { focusedId: "c" });
    expect(first.state.pending).toBe("goto");
    const second = resolveListKey({
      key: "g",
      rows,
      focusedId: "c",
      state: first.state,
      now: first.state.at + 100,
    });
    expect(second.action).toEqual({ type: "focus", index: 0 });
  });

  it("a stale gg sequence is not chained", () => {
    const state = { pending: "goto" as const, at: 0 };
    const result = resolveListKey({
      key: "g",
      rows,
      focusedId: "c",
      state,
      now: SEQUENCE_WINDOW_MS + 1,
    });
    expect(result.action).toBeUndefined();
    expect(result.state.pending).toBe("goto");
  });

  it("row actions need a focused row", () => {
    expect(press("x").handled).toBe(false);
    expect(press("e").handled).toBe(false);
    expect(press("d").handled).toBe(false);
    expect(press("x", { focusedId: "a" }).action).toEqual({ type: "toggle" });
    expect(press("e", { focusedId: "a" }).action).toEqual({ type: "edit" });
  });

  it("dd deletes, d then another key does not", () => {
    const first = press("d", { focusedId: "b" });
    expect(first.state.pending).toBe("delete");
    const second = resolveListKey({
      key: "d",
      rows,
      focusedId: "b",
      state: first.state,
      now: first.state.at + 100,
    });
    expect(second.action).toEqual({ type: "delete" });
    const other = resolveListKey({
      key: "k",
      rows,
      focusedId: "b",
      state: first.state,
      now: first.state.at + 100,
    });
    expect(other.action).toEqual({ type: "focus", index: 2 });
  });

  it("single keys map to their intents", () => {
    const at = { focusedId: "a" };
    expect(press("Enter", at).action).toEqual({ type: "addChild" });
    expect(press("o", at).action).toEqual({ type: "addAfter" });
    expect(press("a", at).action).toEqual({ type: "assign" });
    expect(press("c", at).action).toEqual({ type: "comment" });
    expect(press("m", at).action).toEqual({ type: "move" });
    expect(press(" ", at).action).toEqual({ type: "select" });
  });

  it("set and global navigation keys work without focus", () => {
    expect(press("h").action).toEqual({ type: "prevSet" });
    expect(press("l").action).toEqual({ type: "nextSet" });
    expect(press("Escape").action).toEqual({ type: "escape" });
  });

  it("unbound keys are not handled", () => {
    const result = press("z");
    expect(result.handled).toBe(false);
    expect(result.action).toBeUndefined();
  });
});

describe("isTypingTarget", () => {
  it("treats inputs, textareas and contenteditable as typing", () => {
    const input = document.createElement("input");
    const textarea = document.createElement("textarea");
    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    expect(isTypingTarget(input)).toBe(true);
    expect(isTypingTarget(textarea)).toBe(true);
    expect(isTypingTarget(editable)).toBe(true);
    expect(isTypingTarget(document.createElement("div"))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe("isHelpShortcut", () => {
  it.each(["?", "？"])("accepts %s with or without Shift", (key) => {
    expect(isHelpShortcut(new KeyboardEvent("keydown", { key }))).toBe(true);
    expect(
      isHelpShortcut(new KeyboardEvent("keydown", { key, shiftKey: true })),
    ).toBe(true);
  });

  it.each(["/", "h", "F1", "Escape"])("ignores %s", (key) => {
    expect(isHelpShortcut(new KeyboardEvent("keydown", { key }))).toBe(false);
  });

  it.each([
    { ctrlKey: true },
    { metaKey: true },
    { altKey: true },
    { isComposing: true },
    { repeat: true },
  ])("ignores modified, composing or repeated keys: %j", (options) => {
    const event = new KeyboardEvent("keydown", { key: "?", ...options });
    expect(isHelpShortcut(event)).toBe(false);
  });

  it("ignores an already prevented key", () => {
    const event = new KeyboardEvent("keydown", {
      key: "?",
      cancelable: true,
    });
    event.preventDefault();
    expect(isHelpShortcut(event)).toBe(false);
  });

  it.each(["input", "textarea", "select"])(
    "leaves question marks in %s fields untouched",
    (tag) => {
      const target = document.createElement(tag);
      const event = new KeyboardEvent("keydown", { key: "?" });
      target.dispatchEvent(event);
      expect(isHelpShortcut(event)).toBe(false);
      expect(event.defaultPrevented).toBe(false);
    },
  );

  it("leaves nested contenteditable targets untouched", () => {
    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    const child = document.createElement("span");
    editable.append(child);
    const event = new KeyboardEvent("keydown", { key: "？" });
    child.dispatchEvent(event);
    expect(isHelpShortcut(event)).toBe(false);
  });

  it("accepts question marks on non-editable controls without consuming them", () => {
    const button = document.createElement("button");
    const event = new KeyboardEvent("keydown", {
      key: "?",
      cancelable: true,
    });
    button.dispatchEvent(event);
    expect(isHelpShortcut(event)).toBe(true);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe("rangeIds", () => {
  it("returns the slice between the two rows, either way", () => {
    expect(rangeIds(rows, "b", "d")).toEqual(["b", "c", "d"]);
    expect(rangeIds(rows, "d", "b")).toEqual(["b", "c", "d"]);
  });

  it("falls back to the row itself with no anchor", () => {
    expect(rangeIds(rows, null, "c")).toEqual(["c"]);
  });
});
