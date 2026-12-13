export type DropHalf = "above" | "below" | "inside";

const ABOVE = 0.25;
const BELOW = 0.75;

/**
 * Which part of a row a drag is over: the top quarter means "above it", the
 * bottom quarter "below it", and the middle "inside it" (as a child).
 */
export function dropHalf(
  clientY: number,
  rect: { top: number; height: number },
): DropHalf {
  if (rect.height <= 0) return "below";
  const offset = clientY - rect.top;
  if (offset < rect.height * ABOVE) return "above";
  if (offset > rect.height * BELOW) return "below";
  return "inside";
}

/**
 * Where a dragged row lands among its new siblings.
 *
 * `targetIndex` is the target's position in `siblings`, a list that already
 * excludes the dragged row. `inside` appends: the row becomes the last child.
 */
export function dropIndex(
  targetIndex: number,
  half: DropHalf,
  siblingCount: number,
): number {
  const bounded = Math.max(0, Math.min(siblingCount, targetIndex));
  if (half === "inside") return siblingCount;
  return half === "above" ? bounded : bounded + 1;
}

/** Moves one item and renumbers the list from 1. */
export function reorderItems<T extends { id: string }>(
  items: T[],
  from: number,
  to: number,
): { id: string; sortOrder: number }[] {
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved) next.splice(Math.max(0, Math.min(next.length, to)), 0, moved);
  return next.map((item, index) => ({ id: item.id, sortOrder: index + 1 }));
}
