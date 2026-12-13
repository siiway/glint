import type { Context } from "hono";
import { planPlacement, type Placement } from "../../shared/placement";
import { getTeamRole } from "../auth";
import { hasPermission } from "../permissions";
import { broadcast } from "../realtime";
import type { Bindings, Variables, PermissionKey } from "../types";

export async function placeTodo(
  c: Context<{ Bindings: Bindings; Variables: Variables }>,
) {
  const teamId = c.req.param("teamId")!;
  const sourceId = c.req.param("id")!;
  const session = c.get("session");
  const role = getTeamRole(session, teamId);
  if (!role) return c.json({ error: "not_a_member" }, 403);
  const body = await c.req
    .json<Partial<Placement> & { setId?: string }>()
    .catch(() => null);
  const { setId, targetId, position } = body ?? {};
  if (
    typeof setId !== "string" ||
    !setId ||
    typeof targetId !== "string" ||
    !targetId ||
    (position !== "inside" && position !== "above" && position !== "below")
  )
    return c.json({ error: "invalid_placement" }, 400);
  const db = c.env.DB;
  const can = (key: PermissionKey) =>
    hasPermission(db, teamId, role, key, setId);
  if (!(await can("view_todos")) || !(await can("reorder_todos")))
    return c.json({ error: "no_permission" }, 403);
  const { results } = await db
    .prepare(
      `SELECT id, parent_id AS parentId, sort_order AS sortOrder, title, user_id AS userId FROM todos WHERE team_id=? AND set_id=? ORDER BY sort_order,created_at`,
    )
    .bind(teamId, setId)
    .all<{
      id: string;
      parentId: string | null;
      sortOrder: number;
      title: string;
      userId: string;
    }>();
  const plan = planPlacement(results, { sourceId, targetId, position });
  if (plan.error)
    return c.json(
      { error: plan.error },
      plan.error === "not_found" ? 404 : 409,
    );
  const source = results.find((item) => item.id === sourceId)!;
  const target = results.find((item) => item.id === targetId)!;
  const { parentId, items } = plan;
  if (
    source.parentId !== parentId &&
    (!(await can(
      source.userId === session.userId ? "edit_own_todos" : "edit_any_todo",
    )) ||
      !(await can(parentId === null ? "create_todos" : "add_subtodos")))
  )
    return c.json({ error: "no_permission" }, 403);
  const result = await db
    .prepare(
      `WITH RECURSIVE ancestors(id,parent_id) AS (
      SELECT id,parent_id FROM todos WHERE team_id=?1 AND set_id=?2 AND id=?3 AND parent_id IS ?4
      UNION SELECT t.id,t.parent_id FROM todos t JOIN ancestors a ON a.parent_id=t.id
    ), positions AS (SELECT value AS id, key+1 AS ordinal FROM json_each(?5))
    UPDATE todos SET parent_id=?6,sort_order=positions.ordinal,updated_at=datetime('now')
    FROM positions WHERE todos.id=positions.id AND team_id=?1 AND set_id=?2
    AND (todos.id=?7 OR todos.parent_id IS ?6)
    AND EXISTS (SELECT 1 FROM ancestors) AND NOT EXISTS (SELECT 1 FROM ancestors WHERE id=?7)
    AND EXISTS (SELECT 1 FROM todos s WHERE s.id=?7 AND s.team_id=?1 AND s.set_id=?2 AND s.parent_id IS ?8)`,
    )
    .bind(
      teamId,
      setId,
      targetId,
      target.parentId,
      JSON.stringify(items.map((item) => item.id)),
      parentId,
      sourceId,
      source.parentId,
    )
    .run();
  if (!result.meta.changes) return c.json({ error: "placement_conflict" }, 409);
  c.executionCtx.waitUntil(
    broadcast(c.env, teamId, {
      type: "todo:updated",
      setId,
      todo: {
        id: sourceId,
        parentId,
        sortOrder: items.find((item) => item.id === sourceId)!.sortOrder,
      },
    }),
  );
  return c.json({ ok: true });
}
