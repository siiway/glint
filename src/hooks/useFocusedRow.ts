import { useState } from "react";

/**
 * Keeps the focused row on a row that still exists. When the focused one goes
 * (deleted, moved away, or hidden by a collapse), the focus moves to the row
 * that took its place — the next one, or the previous when it was last.
 *
 * The row list and the focus are held together and reconciled during render,
 * like `useDraft`: a deletion is handled in the same pass that removes the row,
 * with no extra render and no stale focus in between.
 */
export function useFocusedRow(rows: string[]) {
  const [state, setState] = useState<{
    rows: string[];
    focused: string | null;
  }>({ rows, focused: null });

  if (state.rows !== rows) {
    const before = state.rows;
    const current = state.focused;
    let next = current;
    if (current && !rows.includes(current)) {
      const index = before.indexOf(current);
      if (index < 0) {
        next = null;
      } else {
        const forwards = before
          .slice(index + 1)
          .find((id) => rows.includes(id));
        const backwards = before
          .slice(0, index)
          .reverse()
          .find((id) => rows.includes(id));
        next = forwards ?? backwards ?? null;
      }
    }
    setState({ rows, focused: next });
  }

  const setFocused = (id: string | null) =>
    setState((prev) => ({ ...prev, focused: id }));

  return [state.focused, setFocused] as const;
}
