import { describe, expect, it } from "vitest";
import { planPlacement } from "../../shared/placement";

type Row = {
  id: string;
  parentId: string | null;
  sortOrder: number;
  title: string;
};

function row(
  id: string,
  parentId: string | null,
  sortOrder: number,
  title = id.toUpperCase(),
): Row {
  return { id, parentId, sortOrder, title };
}

/** a, b, c at the root; a1 and a2 under a; b1 under b. */
function tree(): Row[] {
  return [
    row("a", null, 1),
    row("b", null, 2),
    row("c", null, 3),
    row("a1", "a", 1),
    row("a2", "a", 2),
    row("b1", "b", 1),
  ];
}

const order = (items: { id: string; sortOrder: number }[]) =>
  items.map(({ id, sortOrder }) => `${id}=${sortOrder}`);

describe("planPlacement", () => {
  it("drops a root sibling in as the last child (inside)", () => {
    const result = planPlacement(tree(), {
      sourceId: "b",
      targetId: "a",
      position: "inside",
    });

    expect(result).toEqual({
      parentId: "a",
      items: [
        { id: "a1", sortOrder: 1 },
        { id: "a2", sortOrder: 2 },
        { id: "b", sortOrder: 3 },
      ],
    });
  });

  it("moves a child above its previous sibling within the same parent", () => {
    const result = planPlacement(tree(), {
      sourceId: "a2",
      targetId: "a1",
      position: "above",
    });

    expect(result).toEqual({
      parentId: "a",
      items: [
        { id: "a2", sortOrder: 1 },
        { id: "a1", sortOrder: 2 },
      ],
    });
  });

  it("promotes a child out of its parent to the root", () => {
    const result = planPlacement(tree(), {
      sourceId: "a2",
      targetId: "a",
      position: "above",
    });

    expect(result).toEqual({
      parentId: null,
      items: [
        { id: "a2", sortOrder: 1 },
        { id: "a", sortOrder: 2 },
        { id: "b", sortOrder: 3 },
        { id: "c", sortOrder: 4 },
      ],
    });
  });

  it("moves a child across parents, landing below the target", () => {
    const result = planPlacement(tree(), {
      sourceId: "b1",
      targetId: "a1",
      position: "below",
    });

    expect(result).toEqual({
      parentId: "a",
      items: [
        { id: "a1", sortOrder: 1 },
        { id: "b1", sortOrder: 2 },
        { id: "a2", sortOrder: 3 },
      ],
    });
  });

  it("moves a child across parents as the last child (inside)", () => {
    const result = planPlacement(tree(), {
      sourceId: "b1",
      targetId: "a",
      position: "inside",
    });

    expect(result).toEqual({
      parentId: "a",
      items: [
        { id: "a1", sortOrder: 1 },
        { id: "a2", sortOrder: 2 },
        { id: "b1", sortOrder: 3 },
      ],
    });
  });

  it("renumbers the destination from one and leaves other parents untouched", () => {
    const result = planPlacement(tree(), {
      sourceId: "b",
      targetId: "c",
      position: "below",
    });

    expect(result).not.toHaveProperty("error");
    if ("error" in result) throw new Error("expected a plan");

    expect(result.parentId).toBeNull();
    expect(order(result.items)).toEqual(["a=1", "c=2", "b=3"]);
    expect(result.items.map(({ id }) => id)).not.toContain("a1");
  });

  it("rejects a move onto a sibling that shares the source's title", () => {
    const rows = [
      row("a", null, 1),
      row("b", null, 2),
      row("a1", "a", 1, "Shared"),
      row("b1", "b", 1, "Shared"),
    ];

    const result = planPlacement(rows, {
      sourceId: "b1",
      targetId: "a1",
      position: "above",
    });

    expect(result).toEqual({ error: "duplicate_title" });
  });

  it("allows a move when the titles only clash in a different parent", () => {
    const rows = [
      row("a", null, 1),
      row("b", null, 2),
      row("a1", "a", 1, "Shared"),
      row("b1", "b", 1, "Shared"),
    ];

    const result = planPlacement(rows, {
      sourceId: "b1",
      targetId: "b",
      position: "inside",
    });

    expect(result).not.toHaveProperty("error");
  });

  it("refuses to drop a node inside its own descendant", () => {
    expect(
      planPlacement(tree(), {
        sourceId: "a",
        targetId: "a1",
        position: "inside",
      }),
    ).toEqual({ error: "invalid_parent" });
  });

  it("refuses to place a node beside its own descendant", () => {
    expect(
      planPlacement(tree(), {
        sourceId: "a",
        targetId: "a2",
        position: "above",
      }),
    ).toEqual({ error: "invalid_parent" });
  });

  it("refuses to move a node onto itself", () => {
    expect(
      planPlacement(tree(), {
        sourceId: "a",
        targetId: "a",
        position: "inside",
      }),
    ).toEqual({ error: "invalid_parent" });
  });

  it("refuses a cycle through a deeper subtree (grandchild)", () => {
    const rows = [
      row("a", null, 1),
      row("a1", "a", 1),
      row("a1x", "a1", 1),
      row("b", null, 2),
    ];

    expect(
      planPlacement(rows, {
        sourceId: "a",
        targetId: "a1x",
        position: "below",
      }),
    ).toEqual({ error: "invalid_parent" });
  });

  it("reports not_found for an unknown source or target", () => {
    expect(
      planPlacement(tree(), {
        sourceId: "missing",
        targetId: "a",
        position: "inside",
      }),
    ).toEqual({ error: "not_found" });

    expect(
      planPlacement(tree(), {
        sourceId: "b",
        targetId: "missing",
        position: "inside",
      }),
    ).toEqual({ error: "not_found" });
  });

  it("treats a dangling parent link above the target as invalid", () => {
    const rows = [row("a", null, 1), row("b", "ghost", 1)];

    expect(
      planPlacement(rows, {
        sourceId: "a",
        targetId: "b",
        position: "inside",
      }),
    ).toEqual({ error: "invalid_parent" });
  });
});
