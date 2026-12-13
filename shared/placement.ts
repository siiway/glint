export type Placement = {
  sourceId: string;
  targetId: string;
  position: "above" | "below" | "inside";
};
type Row = {
  id: string;
  parentId: string | null;
  sortOrder: number;
  title: string;
};

export function planPlacement(
  rows: Row[],
  { sourceId, targetId, position }: Placement,
) {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const source = byId.get(sourceId);
  const target = byId.get(targetId);
  if (!source || !target) return { error: "not_found" } as const;
  const parentId = position === "inside" ? target.id : target.parentId;
  const seen = new Set([sourceId]);
  let cursor: string | null = targetId;
  while (cursor !== null) {
    if (seen.has(cursor)) return { error: "invalid_parent" } as const;
    seen.add(cursor);
    const node = byId.get(cursor);
    if (!node) return { error: "invalid_parent" } as const;
    cursor = node.parentId;
  }
  const siblings = rows
    .filter((row) => row.parentId === parentId && row.id !== sourceId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  if (siblings.some((row) => row.title === source.title))
    return { error: "duplicate_title" } as const;
  const at =
    position === "inside"
      ? siblings.length
      : siblings.indexOf(target) + Number(position === "below");
  siblings.splice(at, 0, source);
  return {
    parentId,
    items: siblings.map(({ id }, i) => ({ id, sortOrder: i + 1 })),
  };
}
