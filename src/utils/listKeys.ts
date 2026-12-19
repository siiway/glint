export type KeyState = {
  pending: "delete" | "goto" | null;
  at: number;
};

export const EMPTY_KEY_STATE: KeyState = { pending: null, at: 0 };

/** A `dd` or `gg` sequence has to arrive within this window. */
export const SEQUENCE_WINDOW_MS = 700;

export type KeyAction =
  | { type: "focus"; index: number }
  | { type: "toggle" }
  | { type: "expand" }
  | { type: "collapse" }
  | { type: "edit" }
  | { type: "addAfter" }
  | { type: "addChild" }
  | { type: "assign" }
  | { type: "comment" }
  | { type: "move" }
  | { type: "delete" }
  | { type: "select" }
  | { type: "nextSet" }
  | { type: "prevSet" }
  | { type: "escape" };

export type KeyResult = {
  handled: boolean;
  state: KeyState;
  action?: KeyAction;
};

export type KeyContext = {
  key: string;
  shiftKey?: boolean;
  rows: string[];
  focusedId: string | null;
  state: KeyState;
  now: number;
};

function focusAt(ctx: KeyContext, index: number): KeyResult {
  if (ctx.rows.length === 0) return { handled: true, state: EMPTY_KEY_STATE };
  const bounded = Math.max(0, Math.min(ctx.rows.length - 1, index));
  return {
    handled: true,
    state: EMPTY_KEY_STATE,
    action: { type: "focus", index: bounded },
  };
}

function pending(ctx: KeyContext, next: KeyState["pending"]): KeyResult {
  return { handled: true, state: { pending: next, at: ctx.now } };
}

function act(action: KeyAction, state: KeyState = EMPTY_KEY_STATE): KeyResult {
  return { handled: true, state, action };
}

/**
 * Turns a key press into an intent. Pure: the same press always gives the
 * same result for the same state, which is what the tests pin down.
 */
export function resolveListKey(ctx: KeyContext): KeyResult {
  const index = ctx.focusedId ? ctx.rows.indexOf(ctx.focusedId) : -1;
  const hasFocus = index >= 0;
  const stale =
    ctx.state.pending !== null && ctx.now - ctx.state.at > SEQUENCE_WINDOW_MS;
  const state = stale ? EMPTY_KEY_STATE : ctx.state;

  if (state.pending === "delete") {
    if (ctx.key === "d") {
      return hasFocus
        ? act({ type: "delete" })
        : { handled: true, state: EMPTY_KEY_STATE };
    }
    if (ctx.key === "Escape") return { handled: true, state: EMPTY_KEY_STATE };
  }

  if (state.pending === "goto") {
    if (ctx.key === "g") return focusAt(ctx, 0);
    if (ctx.key === "Escape") return { handled: true, state: EMPTY_KEY_STATE };
  }

  switch (ctx.key) {
    case "ArrowDown":
    case "k":
      return focusAt(ctx, hasFocus ? index + 1 : 0);
    case "ArrowUp":
    case "j":
      return focusAt(ctx, hasFocus ? index - 1 : ctx.rows.length - 1);
    case "G":
      return focusAt(ctx, ctx.rows.length - 1);
    case "g":
      return pending(ctx, "goto");
    case "x":
      return hasFocus ? act({ type: "toggle" }) : { handled: false, state };
    case "Enter":
      return hasFocus ? act({ type: "addChild" }) : { handled: false, state };
    case "e":
      return hasFocus ? act({ type: "edit" }) : { handled: false, state };
    case "o":
      return hasFocus ? act({ type: "addAfter" }) : { handled: false, state };
    case "a":
      return hasFocus ? act({ type: "assign" }) : { handled: false, state };
    case "c":
      return hasFocus ? act({ type: "comment" }) : { handled: false, state };
    case "m":
      return hasFocus ? act({ type: "move" }) : { handled: false, state };
    case "d":
      return hasFocus ? pending(ctx, "delete") : { handled: false, state };
    case "ArrowRight":
      return hasFocus ? act({ type: "expand" }) : { handled: false, state };
    case "ArrowLeft":
      return hasFocus ? act({ type: "collapse" }) : { handled: false, state };
    case "l":
      return act({ type: "nextSet" });
    case "h":
      return act({ type: "prevSet" });
    case " ":
      return hasFocus ? act({ type: "select" }) : { handled: false, state };
    case "Escape":
      return act({ type: "escape" });
    default:
      return { handled: false, state: EMPTY_KEY_STATE };
  }
}

/** Whether a key event belongs to a field the person is typing in. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return !!target.closest("[contenteditable='true']");
}

export function isHelpShortcut(event: KeyboardEvent) {
  return (
    (event.key === "?" || event.key === "？") &&
    !event.defaultPrevented &&
    !event.isComposing &&
    !event.repeat &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !isTypingTarget(event.target)
  );
}

/** The id the arrow keys land on for a Shift+click range. */
export function rangeIds(
  rows: string[],
  fromId: string | null,
  toId: string,
): string[] {
  if (!fromId) return [toId];
  const from = rows.indexOf(fromId);
  const to = rows.indexOf(toId);
  if (from < 0 || to < 0) return [toId];
  const [start, end] = from <= to ? [from, to] : [to, from];
  return rows.slice(start, end + 1);
}
