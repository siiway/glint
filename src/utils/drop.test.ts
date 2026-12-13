import { describe, expect, it } from "vitest";
import { dropHalf, dropIndex, reorderItems } from "./drop";
import { subtreeIds, childrenOf } from "../hooks/useTodos";
import type { Todo } from "../types";

describe("dropHalf", () => {
  const rect = { top: 100, height: 40 };

  it("splits a row into a quarter above, a half inside, a quarter below", () => {
    expect(dropHalf(105, rect)).toBe("above");
    expect(dropHalf(120, rect)).toBe("inside");
    expect(dropHalf(138, rect)).toBe("below");
  });

  it("falls back to below on a zero-height rect", () => {
    expect(dropHalf(100, { top: 100, height: 0 })).toBe("below");
  });
});

describe("dropIndex", () => {
  it("files above or below the target", () => {
    expect(dropIndex(2, "above", 5)).toBe(2);
    expect(dropIndex(2, "below", 5)).toBe(3);
  });

  it("appends when dropped inside a row", () => {
    expect(dropIndex(0, "inside", 4)).toBe(4);
  });

  it("clamps an out-of-range target", () => {
    expect(dropIndex(99, "above", 3)).toBe(3);
    expect(dropIndex(-4, "below", 3)).toBe(1);
  });
});

describe("reorderItems", () => {
  const rows = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];

  it("moves an item and renumbers from one", () => {
    expect(reorderItems(rows, 0, 2)).toEqual([
      { id: "b", sortOrder: 1 },
      { id: "c", sortOrder: 2 },
      { id: "a", sortOrder: 3 },
      { id: "d", sortOrder: 4 },
    ]);
  });

  it("keeps the numbering contiguous when moved to the end", () => {
    expect(reorderItems(rows, 1, 99).map((item) => item.id)).toEqual([
      "a",
      "c",
      "d",
      "b",
    ]);
  });

  it("is a no-op for an index that cannot be read", () => {
    expect(reorderItems(rows, 9, 0).map((item) => item.id)).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
  });
});

function todo(id: string, parentId: string | null, sortOrder: number): Todo {
  return {
    id,
    userId: "u",
    parentId,
    title: id,
    completed: false,
    sortOrder,
    commentCount: 0,
    assignees: [],
    createdAt: "",
    updatedAt: "",
  };
}

describe("childrenOf", () => {
  const todos = [
    todo("b", null, 2),
    todo("a", null, 1),
    todo("c", "a", 1),
    todo("d", "a", 2),
  ];

  it("returns one parent's children in sort order", () => {
    expect(childrenOf(todos, null).map((item) => item.id)).toEqual(["a", "b"]);
    expect(childrenOf(todos, "a").map((item) => item.id)).toEqual(["c", "d"]);
  });
});

describe("subtreeIds", () => {
  const todos = [
    todo("a", null, 1),
    todo("b", "a", 1),
    todo("c", "b", 1),
    todo("d", null, 2),
  ];

  it("collects a row and everything under it", () => {
    expect([...subtreeIds(todos, "a")].sort()).toEqual(["a", "b", "c"]);
    expect([...subtreeIds(todos, "d")]).toEqual(["d"]);
  });

  it("returns just the id when the row is unknown", () => {
    expect([...subtreeIds(todos, "zzz")]).toEqual(["zzz"]);
  });
});
