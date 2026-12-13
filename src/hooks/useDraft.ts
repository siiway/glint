import { useState } from "react";

type DraftState<T> = { source: T | undefined; draft: T | null };

/**
 * Editable copy of a value that came from the server. The draft follows the
 * source whenever the source identity changes, computed during render so the
 * first paint after a load already holds the value — no effect, no flash.
 */
export function useDraft<T>(source: T | undefined): {
  draft: T | null;
  setDraft: (next: T) => void;
  reset: () => void;
  dirty: boolean;
} {
  const [state, setState] = useState<DraftState<T>>({
    source,
    draft: source ?? null,
  });

  if (source !== state.source) {
    setState({ source, draft: source ?? null });
  }

  return {
    draft: state.draft,
    setDraft: (next: T) => setState({ source: state.source, draft: next }),
    reset: () =>
      setState({ source: state.source, draft: state.source ?? null }),
    dirty:
      state.source !== undefined &&
      state.draft !== null &&
      !sameShape(state.draft as object, state.source as object),
  };
}

/** Shallow equality over the draft's own keys; values are primitives or small
 *  arrays, so one level is enough and key order no longer matters. */
function sameShape(a: object, b: object): boolean {
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    const x = left[key];
    const y = right[key];
    if (x === y) continue;
    if (Array.isArray(x) && Array.isArray(y)) {
      if (x.length !== y.length) return false;
      if (x.some((value, index) => value !== y[index])) return false;
      continue;
    }
    return false;
  }
  return true;
}
