import type { Context } from "hono";
import { PERMISSION_KEYS } from "../types";
import type {
  Bindings,
  Variables,
  PermissionKey,
  TeamRole,
  SessionData,
} from "../types";
import { getTeamRole } from "../auth";
import { hasPermission } from "../permissions";
import { broadcast } from "../realtime";

type Ctx = Context<{ Bindings: Bindings; Variables: Variables }>;

export type BatchAction = "complete" | "uncomplete" | "delete" | "move";

export type BatchBody = {
  action: BatchAction;
  ids: string[];
  setId?: string;
  targetSetId?: string;
  insertAt?: "top" | "bottom";
};

const MAX_BATCH = 200;

function parseIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  for (const value of raw) {
    if (typeof value === "string" && value) seen.add(value);
  }
  return [...seen];
}

function placeholders(count: number): string {
  return Array.from({ length: count }, () => "?").join(", ");
}

/**
 * The first todo under `rootId` the caller may not delete, if any. Deleting a
 * row cascades to its subtree, so this has to be checked before the delete.
 */
async function findUndeletableDescendant(
  db: D1Database,
  teamId: string,
  role: TeamRole,
  userId: string,
  rootId: string,
  setId: string,
): Promise<string | null> {
  const rows = await db
    .prepare(
      "SELECT id, user_id, parent_id FROM todos WHERE team_id = ? AND set_id = ?",
    )
    .bind(teamId, setId)
    .all<{ id: string; user_id: string; parent_id: string | null }>();

  const childrenByParent = new Map<string, { id: string; userId: string }[]>();
  for (const row of rows.results) {
    if (row.id === rootId) continue;
    const key = row.parent_id ?? "";
    const list = childrenByParent.get(key);
    if (list) list.push({ id: row.id, userId: row.user_id });
    else childrenByParent.set(key, [{ id: row.id, userId: row.user_id }]);
  }

  let mayDeleteOthers = false;
  const stack = [rootId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const child of childrenByParent.get(current) ?? []) {
      if (child.userId !== userId) {
        if (!mayDeleteOthers) {
          mayDeleteOthers = await hasPermission(
            db,
            teamId,
            role,
            "delete_any_todo",
            setId,
          );
        }
        if (!mayDeleteOthers) return child.id;
      }
      stack.push(child.id);
    }
  }
  return null;
}

export const listTodos = async (c: Ctx): Promise<Response> => {
  const teamId = c.req.param("teamId")!;
  const setId = c.req.param("setId")!;
  const session = c.get("session");
  const role = getTeamRole(session, teamId);
  if (!role) return c.json({ error: "Not a member of this team" }, 403);

  if (!(await hasPermission(c.env.DB, teamId, role, "view_todos", setId))) {
    return c.json({ error: "No permission to view todos in this set" }, 403);
  }

  const result = await c.env.DB.prepare(
    `SELECT id, user_id, parent_id, title, completed, sort_order, created_at, updated_at FROM todos WHERE set_id = ? AND team_id = ? ORDER BY sort_order ASC, created_at ASC`,
  )
    .bind(setId, teamId)
    .all();

  const commentCounts = await c.env.DB.prepare(
    "SELECT todo_id, COUNT(*) as count FROM comments WHERE todo_id IN (SELECT id FROM todos WHERE set_id = ? AND team_id = ?) GROUP BY todo_id",
  )
    .bind(setId, teamId)
    .all();
  const countMap: Record<string, number> = {};
  for (const r of commentCounts.results) {
    countMap[r.todo_id as string] = r.count as number;
  }

  const perms: Record<string, boolean> = {};
  for (const key of PERMISSION_KEYS) {
    perms[key] = await hasPermission(c.env.DB, teamId, role, key, setId);
  }

  return c.json({
    todos: result.results.map((row) => {
      const id = row.id as string;
      return {
        id,
        userId: row.user_id as string,
        parentId: (row.parent_id as string) || null,
        title: row.title as string,
        completed: row.completed === 1,
        sortOrder: row.sort_order as number,
        commentCount: countMap[id] ?? 0,
        createdAt: row.created_at as string,
        updatedAt: row.updated_at as string,
      };
    }),
    role,
    permissions: perms,
  });
};

export const createTodo = async (c: Ctx): Promise<Response> => {
  const teamId = c.req.param("teamId")!;
  const setId = c.req.param("setId")!;
  const session = c.get("session");
  const role = getTeamRole(session, teamId);
  if (!role) return c.json({ error: "Not a member of this team" }, 403);

  const { title, parentId, insertAt } = await c.req.json<{
    title: string;
    parentId?: string;
    insertAt?: "top" | "bottom";
  }>();
  const trimmedTitle = title?.trim();
  if (!trimmedTitle) return c.json({ error: "Title is required" }, 400);
  if (trimmedTitle.length > 10000)
    return c.json({ error: "Title is too long" }, 400);

  const permKey: PermissionKey = parentId ? "add_subtodos" : "create_todos";
  if (!(await hasPermission(c.env.DB, teamId, role, permKey, setId))) {
    return c.json({ error: `No permission: ${permKey}` }, 403);
  }

  const set = await c.env.DB.prepare(
    "SELECT id FROM todo_sets WHERE id = ? AND team_id = ?",
  )
    .bind(setId, teamId)
    .first();
  if (!set) return c.json({ error: "Set not found" }, 404);

  if (parentId) {
    const parent = await c.env.DB.prepare(
      "SELECT id FROM todos WHERE id = ? AND set_id = ? AND team_id = ?",
    )
      .bind(parentId, setId, teamId)
      .first();
    if (!parent) return c.json({ error: "Parent todo not found" }, 404);
  }

  const normalizedParentId = parentId ?? null;
  const duplicated = await c.env.DB.prepare(
    "SELECT id FROM todos WHERE set_id = ? AND team_id = ? AND title = ? AND ((parent_id IS NULL AND ? IS NULL) OR parent_id = ?)",
  )
    .bind(setId, teamId, trimmedTitle, normalizedParentId, normalizedParentId)
    .first<{ id: string }>();
  if (duplicated) {
    return c.json(
      { error: "Todo item title already exists among sibling todos" },
      409,
    );
  }

  const id = crypto.randomUUID();
  let sortOrder: number;
  if (insertAt === "top") {
    const scope = parentId
      ? "parent_id = ? AND team_id = ?"
      : "set_id = ? AND parent_id IS NULL AND team_id = ?";
    await c.env.DB.prepare(
      `UPDATE todos SET sort_order = sort_order + 1 WHERE ${scope}`,
    )
      .bind(parentId ?? setId, teamId)
      .run();
    sortOrder = 1;
  } else {
    const maxRow = await c.env.DB.prepare(
      `SELECT COALESCE(MAX(sort_order), 0) as m FROM todos WHERE ${
        parentId ? "parent_id = ?" : "set_id = ? AND parent_id IS NULL"
      } AND team_id = ?`,
    )
      .bind(parentId ?? setId, teamId)
      .first<{ m: number }>();
    sortOrder = (maxRow?.m ?? 0) + 1;
  }
  const now = new Date().toISOString();

  await c.env.DB.prepare(
    "INSERT INTO todos (id, set_id, team_id, user_id, parent_id, title, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(
      id,
      setId,
      teamId,
      session.userId,
      parentId ?? null,
      trimmedTitle,
      sortOrder,
      now,
      now,
    )
    .run();

  const newTodo = {
    id,
    userId: session.userId,
    parentId: parentId ?? null,
    title: trimmedTitle,
    completed: false,
    sortOrder,
    commentCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  c.executionCtx.waitUntil(
    broadcast(c.env, teamId, { type: "todo:created", setId, todo: newTodo }),
  );
  return c.json({ todo: newTodo }, 201);
};

export const patchTodo = async (c: Ctx): Promise<Response> => {
  const teamId = c.req.param("teamId")!;
  const todoId = (c.req.param("id") ?? c.req.param("todoId"))!;
  const session = c.get("session");
  const role = getTeamRole(session, teamId);
  if (!role) return c.json({ error: "Not a member of this team" }, 403);

  const existing = await c.env.DB.prepare(
    "SELECT id, user_id, set_id, parent_id FROM todos WHERE id = ? AND team_id = ?",
  )
    .bind(todoId, teamId)
    .first<{
      id: string;
      user_id: string;
      set_id: string;
      parent_id: string | null;
    }>();
  if (!existing) return c.json({ error: "Not found" }, 404);

  const isOwner = existing.user_id === session.userId;
  const body = await c.req.json<{
    title?: string;
    completed?: boolean;
    sortOrder?: number;
  }>();

  if (body.title !== undefined) {
    const perm: PermissionKey = isOwner ? "edit_own_todos" : "edit_any_todo";
    if (!(await hasPermission(c.env.DB, teamId, role, perm, existing.set_id))) {
      return c.json({ error: "No permission to edit" }, 403);
    }
  }
  if (body.completed !== undefined && !isOwner) {
    if (
      !(await hasPermission(
        c.env.DB,
        teamId,
        role,
        "complete_any_todo",
        existing.set_id,
      ))
    ) {
      return c.json({ error: "No permission to toggle completion" }, 403);
    }
  }
  if (body.sortOrder !== undefined) {
    if (
      !(await hasPermission(
        c.env.DB,
        teamId,
        role,
        "reorder_todos",
        existing.set_id,
      ))
    ) {
      return c.json({ error: "No permission to reorder" }, 403);
    }
  }

  const updates: string[] = [];
  const values: (string | number)[] = [];

  if (body.title !== undefined) {
    const trimmedTitle = body.title.trim();
    if (!trimmedTitle) return c.json({ error: "Title is required" }, 400);
    const normalizedParentId = existing.parent_id ?? null;
    const duplicated = await c.env.DB.prepare(
      "SELECT id FROM todos WHERE set_id = ? AND team_id = ? AND title = ? AND id != ? AND ((parent_id IS NULL AND ? IS NULL) OR parent_id = ?)",
    )
      .bind(
        existing.set_id,
        teamId,
        trimmedTitle,
        todoId,
        normalizedParentId,
        normalizedParentId,
      )
      .first<{ id: string }>();
    if (duplicated) {
      return c.json(
        { error: "Todo item title already exists among sibling todos" },
        409,
      );
    }
    updates.push("title = ?");
    values.push(trimmedTitle);
  }
  if (body.completed !== undefined) {
    updates.push("completed = ?");
    values.push(body.completed ? 1 : 0);
  }
  if (body.sortOrder !== undefined) {
    updates.push("sort_order = ?");
    values.push(body.sortOrder);
  }

  if (updates.length === 0) return c.json({ error: "No updates" }, 400);

  updates.push("updated_at = datetime('now')");
  values.push(todoId, teamId);

  await c.env.DB.prepare(
    `UPDATE todos SET ${updates.join(", ")} WHERE id = ? AND team_id = ?`,
  )
    .bind(...values)
    .run();

  c.executionCtx.waitUntil(
    broadcast(c.env, teamId, {
      type: "todo:updated",
      setId: existing.set_id,
      todo: { id: todoId, ...body },
    }),
  );

  return c.json({ ok: true });
};

export const reorderTodos = async (c: Ctx): Promise<Response> => {
  const teamId = c.req.param("teamId")!;
  const session = c.get("session");
  const role = getTeamRole(session, teamId);
  if (!role) return c.json({ error: "Not a member of this team" }, 403);

  const { items, setId: reorderSetId } = await c.req.json<{
    items: { id: string; sortOrder: number }[];
    setId?: string;
  }>();
  if (!items?.length) return c.json({ error: "No items" }, 400);

  if (
    !(await hasPermission(
      c.env.DB,
      teamId,
      role,
      "reorder_todos",
      reorderSetId,
    ))
  ) {
    return c.json({ error: "No permission to reorder" }, 403);
  }

  // The permission is per set, so the UPDATE must not reach rows of another
  // one: an id from a set the caller cannot reorder is refused, not numbered.
  if (reorderSetId) {
    const owned = await c.env.DB.prepare(
      `SELECT id FROM todos WHERE team_id = ? AND set_id = ? AND id IN (${placeholders(items.length)})`,
    )
      .bind(teamId, reorderSetId, ...items.map((item) => item.id))
      .all<{ id: string }>();
    if (owned.results.length !== items.length) {
      return c.json({ error: "todo_set_mismatch" }, 403);
    }
  }

  await c.env.DB.batch(
    items.map(({ id, sortOrder }) =>
      c.env.DB.prepare(
        reorderSetId
          ? "UPDATE todos SET sort_order = ?, updated_at = datetime('now') WHERE id = ? AND team_id = ? AND set_id = ?"
          : "UPDATE todos SET sort_order = ?, updated_at = datetime('now') WHERE id = ? AND team_id = ?",
      ).bind(
        ...(reorderSetId
          ? ([sortOrder, id, teamId, reorderSetId] as const)
          : ([sortOrder, id, teamId] as const)),
      ),
    ),
  );

  if (reorderSetId) {
    c.executionCtx.waitUntil(
      broadcast(c.env, teamId, {
        type: "todo:reordered",
        setId: reorderSetId,
        items,
      }),
    );
  }

  return c.json({ ok: true });
};

type MoveFailure = { status: 400 | 403 | 404 | 409; code: string };

type MoveOk = { ok: true; mutated: string[] };

export async function moveTodoCore(
  env: Bindings,
  teamId: string,
  session: SessionData,
  role: TeamRole,
  todoId: string,
  targetSetId: string,
  insertAt: "top" | "bottom",
): Promise<MoveOk | MoveFailure> {
  const existing = await env.DB.prepare(
    "SELECT id, user_id, set_id, parent_id, title FROM todos WHERE id = ? AND team_id = ?",
  )
    .bind(todoId, teamId)
    .first<{
      id: string;
      user_id: string;
      set_id: string;
      parent_id: string | null;
      title: string;
    }>();
  if (!existing) return { status: 404, code: "not_found" };

  const isOwner = existing.user_id === session.userId;
  const editPerm: PermissionKey = isOwner ? "edit_own_todos" : "edit_any_todo";
  if (!(await hasPermission(env.DB, teamId, role, editPerm, existing.set_id))) {
    return { status: 403, code: "no_permission_move_source" };
  }
  if (
    !(await hasPermission(env.DB, teamId, role, "create_todos", targetSetId))
  ) {
    return { status: 403, code: "no_permission_move_target" };
  }

  const targetSet = await env.DB.prepare(
    "SELECT id FROM todo_sets WHERE id = ? AND team_id = ?",
  )
    .bind(targetSetId, teamId)
    .first();
  if (!targetSet) return { status: 404, code: "set_not_found" };

  const duplicated = await env.DB.prepare(
    "SELECT id FROM todos WHERE set_id = ? AND team_id = ? AND parent_id IS NULL AND title = ? AND id != ?",
  )
    .bind(targetSetId, teamId, existing.title, todoId)
    .first<{ id: string }>();
  if (duplicated) return { status: 409, code: "duplicate_title" };

  const sourceRows = await env.DB.prepare(
    "SELECT id, parent_id FROM todos WHERE set_id = ? AND team_id = ?",
  )
    .bind(existing.set_id, teamId)
    .all();
  const childrenByParent = new Map<string, string[]>();
  for (const r of sourceRows.results) {
    const pid = (r.parent_id as string) || "";
    if (!childrenByParent.has(pid)) childrenByParent.set(pid, []);
    childrenByParent.get(pid)!.push(r.id as string);
  }
  const subtreeIds: string[] = [];
  const stack = [todoId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    subtreeIds.push(current);
    for (const childId of childrenByParent.get(current) ?? []) {
      stack.push(childId);
    }
  }

  let newSortOrder: number;
  if (insertAt === "top") {
    await env.DB.prepare(
      "UPDATE todos SET sort_order = sort_order + 1 WHERE set_id = ? AND team_id = ? AND parent_id IS NULL",
    )
      .bind(targetSetId, teamId)
      .run();
    newSortOrder = 1;
  } else {
    const maxRow = await env.DB.prepare(
      "SELECT COALESCE(MAX(sort_order), 0) as m FROM todos WHERE set_id = ? AND team_id = ? AND parent_id IS NULL",
    )
      .bind(targetSetId, teamId)
      .first<{ m: number }>();
    newSortOrder = (maxRow?.m ?? 0) + 1;
  }

  const statements = subtreeIds.map((id) =>
    env.DB.prepare(
      "UPDATE todos SET set_id = ?, updated_at = datetime('now') WHERE id = ? AND team_id = ?",
    ).bind(targetSetId, id, teamId),
  );
  statements.push(
    env.DB.prepare(
      "UPDATE todos SET parent_id = NULL, sort_order = ?, updated_at = datetime('now') WHERE id = ? AND team_id = ?",
    ).bind(newSortOrder, todoId, teamId),
  );
  await env.DB.batch(statements);

  return { ok: true, mutated: subtreeIds };
}

export const moveTodo = async (c: Ctx): Promise<Response> => {
  const teamId = c.req.param("teamId")!;
  const todoId = (c.req.param("id") ?? c.req.param("todoId"))!;
  const session = c.get("session");
  const role = getTeamRole(session, teamId);
  if (!role) return c.json({ error: "Not a member of this team" }, 403);

  const body = await c.req.json<{
    targetSetId: string;
    insertAt?: "top" | "bottom";
  }>();
  const targetSetId = body.targetSetId;
  const insertAt = body.insertAt === "top" ? "top" : "bottom";
  if (!targetSetId) return c.json({ error: "targetSetId is required" }, 400);

  const source = await c.env.DB.prepare(
    "SELECT set_id FROM todos WHERE id = ? AND team_id = ?",
  )
    .bind(todoId, teamId)
    .first<{ set_id: string }>();
  if (!source) return c.json({ error: "Not found" }, 404);

  const result = await moveTodoCore(
    c.env,
    teamId,
    session,
    role,
    todoId,
    targetSetId,
    insertAt,
  );
  if (!("ok" in result)) {
    return c.json({ error: result.code }, result.status);
  }

  c.executionCtx.waitUntil(
    broadcast(c.env, teamId, {
      type: "todo:moved",
      setId: source.set_id,
      id: todoId,
      fromSetId: source.set_id,
      toSetId: targetSetId,
    }),
  );
  if (source.set_id !== targetSetId) {
    c.executionCtx.waitUntil(
      broadcast(c.env, teamId, {
        type: "todo:moved",
        setId: targetSetId,
        id: todoId,
        fromSetId: source.set_id,
        toSetId: targetSetId,
      }),
    );
  }

  return c.json({ ok: true });
};

export const deleteTodo = async (c: Ctx): Promise<Response> => {
  const teamId = c.req.param("teamId")!;
  const todoId = (c.req.param("id") ?? c.req.param("todoId"))!;
  const session = c.get("session");
  const role = getTeamRole(session, teamId);
  if (!role) return c.json({ error: "Not a member of this team" }, 403);

  const existing = await c.env.DB.prepare(
    "SELECT user_id, set_id FROM todos WHERE id = ? AND team_id = ?",
  )
    .bind(todoId, teamId)
    .first<{ user_id: string; set_id: string }>();
  if (!existing) return c.json({ error: "Not found" }, 404);

  const isOwner = existing.user_id === session.userId;
  const perm: PermissionKey = isOwner ? "delete_own_todos" : "delete_any_todo";
  if (!(await hasPermission(c.env.DB, teamId, role, perm, existing.set_id))) {
    return c.json({ error: "No permission to delete" }, 403);
  }

  // The row cascades to its whole subtree, so every descendant has to be
  // deletable by the caller too — otherwise deleting a parent would take
  // teammates' sub-todos with it.
  const forbidden = await findUndeletableDescendant(
    c.env.DB,
    teamId,
    role,
    session.userId,
    todoId,
    existing.set_id,
  );
  if (forbidden) {
    return c.json(
      { error: "subtodo_not_deletable", params: { id: forbidden } },
      403,
    );
  }

  await c.env.DB.prepare("DELETE FROM todos WHERE id = ? AND team_id = ?")
    .bind(todoId, teamId)
    .run();

  c.executionCtx.waitUntil(
    broadcast(c.env, teamId, {
      type: "todo:deleted",
      setId: existing.set_id,
      id: todoId,
    }),
  );

  return c.json({ ok: true });
};

export const batchTodos = async (c: Ctx): Promise<Response> => {
  const teamId = c.req.param("teamId")!;
  const session = c.get("session");
  const role = getTeamRole(session, teamId);
  if (!role) return c.json({ error: "Not a member of this team" }, 403);

  const body = await c.req.json<BatchBody>().catch(() => null);
  if (!body) return c.json({ error: "invalid_json" }, 400);
  const ids = parseIds(body?.ids);
  if (ids.length === 0) return c.json({ error: "ids_required" }, 400);
  if (ids.length > MAX_BATCH) return c.json({ error: "batch_too_large" }, 400);

  const action = body.action;
  if (
    action !== "complete" &&
    action !== "uncomplete" &&
    action !== "delete" &&
    action !== "move"
  ) {
    return c.json({ error: "unknown_action" }, 400);
  }

  const failed: { id: string; code: string }[] = [];

  if (action === "move") {
    const targetSetId = body.targetSetId;
    if (!targetSetId) return c.json({ error: "target_set_required" }, 400);
    const insertAt = body.insertAt === "top" ? "top" : "bottom";

    // Resolve the source sets first: each broadcast carries only the ids that
    // actually left that set, and `top` lands the ids in the order given.
    const sources = new Map<string, string>();
    const movable: string[] = [];
    for (const id of ids) {
      const row = await c.env.DB.prepare(
        "SELECT set_id FROM todos WHERE id = ? AND team_id = ?",
      )
        .bind(id, teamId)
        .first<{ set_id: string }>();
      if (!row) {
        failed.push({ id, code: "not_found" });
        continue;
      }
      sources.set(id, row.set_id);
      movable.push(id);
    }

    const idsBySource = new Map<string, string[]>();
    let moved = 0;
    for (const id of [...movable].reverse()) {
      const result = await moveTodoCore(
        c.env,
        teamId,
        session,
        role,
        id,
        targetSetId,
        insertAt,
      );
      if (!("ok" in result)) {
        failed.push({ id, code: result.code });
        continue;
      }
      moved += 1;
      const from = sources.get(id)!;
      if (from === targetSetId) continue;
      const list = idsBySource.get(from);
      if (list) list.push(id);
      else idsBySource.set(from, [id]);
    }

    for (const [setId, movedIds] of idsBySource) {
      c.executionCtx.waitUntil(
        broadcast(c.env, teamId, {
          type: "todo:batch",
          setId,
          action: "move",
          ids: movedIds,
          toSetId: targetSetId,
        }),
      );
    }
    const landed = movable.filter(
      (id) =>
        sources.get(id) !== targetSetId &&
        !failed.some((entry) => entry.id === id),
    );
    if (landed.length > 0) {
      c.executionCtx.waitUntil(
        broadcast(c.env, teamId, {
          type: "todo:batch",
          setId: targetSetId,
          action: "move",
          ids: landed,
        }),
      );
    }
    return c.json({ updated: moved, failed });
  }

  const setId = body.setId;
  if (!setId) return c.json({ error: "set_required" }, 400);

  const rows = await c.env.DB.prepare(
    `SELECT id, user_id, set_id FROM todos WHERE team_id = ? AND set_id = ? AND id IN (${placeholders(
      ids.length,
    )})`,
  )
    .bind(teamId, setId, ...ids)
    .all<{ id: string; user_id: string; set_id: string }>();

  const byId = new Map(rows.results.map((row) => [row.id, row]));
  for (const id of ids) {
    if (!byId.has(id)) failed.push({ id, code: "not_found" });
  }

  const ownIds: string[] = [];
  const otherIds: string[] = [];
  for (const [id, row] of byId) {
    if (row.user_id === session.userId) ownIds.push(id);
    else otherIds.push(id);
  }

  const statements: D1PreparedStatement[] = [];

  if (action === "complete" || action === "uncomplete") {
    const completed = action === "complete" ? 1 : 0;
    for (const id of ownIds) {
      statements.push(
        c.env.DB.prepare(
          "UPDATE todos SET completed = ?, updated_at = datetime('now') WHERE id = ? AND team_id = ?",
        ).bind(completed, id, teamId),
      );
    }
    if (otherIds.length > 0) {
      const allowed = await hasPermission(
        c.env.DB,
        teamId,
        role,
        "complete_any_todo",
        setId,
      );
      if (!allowed) {
        for (const id of otherIds) failed.push({ id, code: "no_permission" });
      } else {
        for (const id of otherIds) {
          statements.push(
            c.env.DB.prepare(
              "UPDATE todos SET completed = ?, updated_at = datetime('now') WHERE id = ? AND team_id = ?",
            ).bind(completed, id, teamId),
          );
        }
      }
    }
  } else {
    for (const id of ownIds) {
      const allowed = await hasPermission(
        c.env.DB,
        teamId,
        role,
        "delete_own_todos",
        setId,
      );
      if (!allowed) {
        failed.push({ id, code: "no_permission" });
        continue;
      }
      statements.push(
        c.env.DB.prepare("DELETE FROM todos WHERE id = ? AND team_id = ?").bind(
          id,
          teamId,
        ),
      );
    }
    if (otherIds.length > 0) {
      const allowed = await hasPermission(
        c.env.DB,
        teamId,
        role,
        "delete_any_todo",
        setId,
      );
      if (!allowed) {
        for (const id of otherIds) failed.push({ id, code: "no_permission" });
      } else {
        for (const id of otherIds) {
          statements.push(
            c.env.DB.prepare(
              "DELETE FROM todos WHERE id = ? AND team_id = ?",
            ).bind(id, teamId),
          );
        }
      }
    }
  }

  if (statements.length > 0) await c.env.DB.batch(statements);

  c.executionCtx.waitUntil(
    broadcast(c.env, teamId, {
      type: "todo:batch",
      setId,
      action,
      ids,
    }),
  );

  return c.json({ updated: statements.length, failed });
};
