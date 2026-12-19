import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { Button, Spinner } from "@fluentui/react-components";
import {
  ArrowExportRegular,
  ArrowImportRegular,
  ArrowSyncRegular,
  CheckmarkCircleRegular,
  ChevronDownRegular,
  ChevronRightRegular,
  FolderRegular,
  SelectAllOnRegular,
} from "@fluentui/react-icons";
import { useNavigate, useParams } from "react-router-dom";
import { PageHeader, useConfirm } from "@siiway/ui-react";
import { useI18n } from "../../i18n";
import { useAuth } from "../../lib/auth";
import { api } from "../../lib/client";
import { setErrorText } from "../../lib/setError";
import { useNotify } from "../../lib/toast";
import { setDraggedTodo, TODO_DND_MIME } from "../../lib/todoDrag";
import { usePermissions } from "../../hooks/usePermissions";
import { useRealtimeSync } from "../../hooks/useRealtimeSync";
import { useSets } from "../../hooks/useSets";
import { useTodoMutations, useTodos } from "../../hooks/useTodos";
import { useFocusedRow } from "../../hooks/useFocusedRow";
import { useUserSettings } from "../../hooks/useUserSettings";
import {
  BUILTIN_SITE_DEFAULT,
  getEffectiveActions,
} from "../../utils/actionBar";
import { dropHalf, type DropHalf } from "../../utils/drop";
import { planPlacement } from "../../../shared/placement";
import { bindingsFor } from "../../../shared/shortcuts";
import {
  EMPTY_KEY_STATE,
  isTypingTarget,
  rangeIds,
  resolveListKey,
  type KeyState,
} from "../../utils/listKeys";
import type { Todo } from "../../types";
import { TodoRow } from "./TodoRow";
import { QuickAdd, type InsertTarget } from "./QuickAdd";
import { SelectionBar } from "./SelectionBar";
import { useContextMenu } from "../../hooks/useContextMenu";
import { useShell } from "../shell/Shell";
import { SetTransferDialog } from "../dialogs/SetTransferDialog";
import { CreateSetDialog } from "../dialogs/CreateSetDialog";
import { CommentsDialog } from "../dialogs/CommentsDialog";
import { MoveTodoDialog } from "../dialogs/MoveTodoDialog";
import { AssigneePicker } from "../dialogs/AssigneePicker";

type DropTarget = { id: string; half: DropHalf };

export function TodoSetPage() {
  const { spaceId, setId } = useParams();
  return <TodoList key={JSON.stringify([spaceId, setId])} />;
}

function TodoList() {
  const { t, tf, tp } = useI18n();
  const { user } = useAuth();
  const notify = useNotify();
  const navigate = useNavigate();
  const { confirm, confirmDialog } = useConfirm();
  const menu = useContextMenu<string>();
  const { list: menuList } = menu;
  const { spaceId = "", setId = "" } = useParams<{
    spaceId: string;
    setId: string;
  }>();
  const { settings } = useUserSettings();

  const { data: setsData, isLoading: setsLoading } = useSets(spaceId);
  const { data, isLoading, isError, refetch, isFetching } = useTodos(
    spaceId,
    setId,
  );
  const { data: permissionsData } = usePermissions(spaceId, setId);
  const { playCompletionSound } = useShell();
  const mutations = useTodoMutations(spaceId, setId, user, playCompletionSound);

  const sets = useMemo(() => setsData?.sets ?? [], [setsData]);
  const currentSet = sets.find((set) => set.id === setId) ?? null;
  const todos = useMemo(() => data?.todos ?? [], [data]);
  const role = data?.role ?? permissionsData?.role ?? "member";
  const permissions = useMemo(
    () => data?.permissions ?? permissionsData?.permissions ?? {},
    [data, permissionsData],
  );
  const me = user?.id ?? "";

  const hasPerm = useCallback(
    (key: string) =>
      role === "owner" || role === "co-owner" || (permissions[key] ?? false),
    [role, permissions],
  );
  const canToggle = useCallback(
    (todo: Todo) => todo.userId === me || hasPerm("complete_any_todo"),
    [me, hasPerm],
  );
  const canEdit = useCallback(
    (todo: Todo) =>
      todo.userId === me ? hasPerm("edit_own_todos") : hasPerm("edit_any_todo"),
    [me, hasPerm],
  );
  const canDelete = useCallback(
    (todo: Todo) =>
      todo.userId === me
        ? hasPerm("delete_own_todos")
        : hasPerm("delete_any_todo"),
    [me, hasPerm],
  );

  const actions = useMemo(
    () =>
      getEffectiveActions(spaceId, BUILTIN_SITE_DEFAULT, settings.action_bar),
    [spaceId, settings.action_bar],
  );

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [selecting, setSelecting] = useState(false);
  const selectionMode = selecting || selected.size > 0;
  const clearSelection = () => {
    setSelecting(false);
    setSelected(new Set());
  };
  const quickInput = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [insertTarget, setInsertTarget] = useState<InsertTarget | null>(null);
  const [commentTodoId, setCommentTodoId] = useState<string | null>(null);
  const [moveTodoId, setMoveTodoId] = useState<string | null>(null);
  const [assignTodoId, setAssignTodoId] = useState<string | null>(null);
  const [transferMode, setTransferMode] = useState<"import" | "export">(
    "import",
  );
  const [transferOpen, setTransferOpen] = useState(false);
  const [createSetOpen, setCreateSetOpen] = useState(false);
  const [collapsed, setCompletedCollapsed] = useState<boolean>();
  const [incompleteCollapsed, setIncompleteCollapsed] = useState(false);
  const completedCollapsed = collapsed ?? settings.collapse_completed ?? false;
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  const tree = useMemo(() => {
    const groups = new Map<string | null, Todo[]>();
    for (const item of todos) {
      const siblings = groups.get(item.parentId);
      if (siblings) siblings.push(item);
      else groups.set(item.parentId, [item]);
    }
    for (const siblings of groups.values())
      siblings.sort((a, b) => a.sortOrder - b.sortOrder);
    return groups;
  }, [todos]);
  const rootTodos = tree.get(null) ?? [];
  const incomplete = rootTodos.filter((todo) => !todo.completed);
  const completed = rootTodos.filter((todo) => todo.completed);
  const splitCompleted = currentSet?.splitCompleted ?? false;
  const rows = useMemo(() => {
    const list: string[] = [];
    const walk = (todo: Todo) => {
      list.push(todo.id);
      if (expanded.has(todo.id)) tree.get(todo.id)?.forEach(walk);
    };
    const roots = tree.get(null) ?? [];
    if (splitCompleted) {
      if (!incompleteCollapsed)
        roots.filter((item) => !item.completed).forEach(walk);
      if (!completedCollapsed)
        roots.filter((item) => item.completed).forEach(walk);
    } else roots.forEach(walk);
    return list;
  }, [tree, expanded, splitCompleted, incompleteCollapsed, completedCollapsed]);

  const [focusedId, setFocusedId] = useFocusedRow(rows);
  useEffect(() => {
    if (focusedId)
      document
        .querySelector<HTMLElement>(`[data-todo-id="${CSS.escape(focusedId)}"]`)
        ?.scrollIntoView({ block: "nearest" });
  }, [focusedId]);

  const onRealtime = useCallback(() => {
    void refetch();
  }, [refetch]);

  useRealtimeSync({
    teamId: spaceId,
    setId,
    enabled: !!spaceId && !!setId,
    transport: settings.realtime_transport ?? "auto",
    onEvent: onRealtime,
  });

  useEffect(() => {
    if (isError) navigate("/not-authorized", { replace: true });
  }, [isError, navigate]);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelected = (id: string, shiftKey = false) => {
    setSelected((prev) => {
      if (prev.has(id)) {
        const next = new Set(prev);
        next.delete(id);
        return next;
      }
      if (shiftKey && prev.size > 0) {
        const anchor = [...prev].pop() as string;
        return new Set([...prev, ...rangeIds(rows, anchor, id)]);
      }
      return new Set([...prev, id]);
    });
  };

  const startEdit = (todo: Todo) => {
    setEditingId(todo.id);
    setEditTitle(todo.title);
  };

  const requestDelete = async (todo: Todo) => {
    const ok = await confirm({
      title: t.delete,
      body: t.confirmDeleteTodo,
      confirmLabel: t.delete,
    });
    if (!ok) return;
    try {
      await mutations.remove(todo);
    } catch {
      notify.error(t.deleteFailed);
    }
  };

  const startInsert = useCallback(
    (todo: Todo | null | undefined, position: "before" | "after" | "child") => {
      if (!todo) {
        setInsertTarget({
          parentId: null,
          referenceId: null,
          position: "after",
        });
        return;
      }
      if (position === "child") {
        setExpanded((prev) => new Set(prev).add(todo.id));
        setInsertTarget({
          parentId: todo.id,
          referenceId: null,
          position: "after",
        });
        return;
      }
      setInsertTarget({
        parentId: todo.parentId,
        referenceId: todo.id,
        position,
      });
    },
    [],
  );

  const reportBatch = (
    result: { updated: number; failed: { id: string; code: string }[] },
    failedMessage: string,
  ) => {
    if (result.failed.length === 0) {
      notify.success(tf(t.batchUpdated, { count: result.updated }));
      return true;
    }
    notify.error(
      `${tf(t.batchPartial, {
        ok: result.updated,
        failed: result.failed.length,
      })} — ${failedMessage}`,
    );
    return false;
  };

  const batchComplete = async (done: boolean) => {
    const ids = [...selected];
    if (ids.length === 0) return;
    try {
      const result = await mutations.batch({
        action: done ? "complete" : "uncomplete",
        ids,
      });
      if (reportBatch(result, t.permissionsViewOnly)) clearSelection();
    } catch {
      notify.error(t.saveFailed);
    }
  };

  const batchDelete = async () => {
    const ids = [...selected];
    if (ids.length === 0) return;
    const ok = await confirm({
      title: t.delete,
      body: tf(t.confirmBulkDelete, { count: ids.length }),
      confirmLabel: t.delete,
    });
    if (!ok) return;
    try {
      const result = await mutations.batch({ action: "delete", ids });
      if (reportBatch(result, t.permissionsViewOnly)) clearSelection();
    } catch {
      notify.error(t.deleteFailed);
    }
  };

  const moveTodo = async (
    todoId: string,
    targetSetId: string,
    insertAt: "top" | "bottom",
  ) => {
    const todo = todos.find((item) => item.id === todoId);
    if (!todo) return { ok: false, error: t.moveFailedGeneric };
    try {
      await mutations.move({ todo, targetSetId, insertAt });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : t.moveFailedGeneric,
      };
    }
  };

  const handleDrop = async (sourceId: string, target: DropTarget | null) => {
    setDraggedTodo(null);
    setDraggingId(null);
    setDropTarget(null);
    const targetId = target?.id ?? rootTodos.at(-1)?.id;
    if (!targetId || sourceId === targetId) return;
    const placement = { sourceId, targetId, position: target?.half ?? "below" };
    const plan = planPlacement(todos, placement);
    if (plan.error) {
      notify.error(
        plan.error === "duplicate_title"
          ? t.duplicateSibling
          : t.moveFailedGeneric,
      );
      return;
    }
    const { parentId } = plan;
    if (parentId) setExpanded((prev) => new Set(prev).add(parentId));
    try {
      await mutations.place(placement);
    } catch {
      notify.error(t.moveFailedGeneric);
    }
  };

  const onRowsDragOver = (todo: Todo, event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    if (!draggingId || draggingId === todo.id) {
      setDropTarget(null);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    setDropTarget({ id: todo.id, half: dropHalf(event.clientY, rect) });
  };

  const keyboardEnabled = settings.keyboard_nav !== false;
  const keyStateRef = useRef<KeyState>(EMPTY_KEY_STATE);
  const bindings = useMemo(
    () => bindingsFor(settings.shortcuts),
    [settings.shortcuts],
  );
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (
      isTypingTarget(event.target) ||
      document.querySelector(
        '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]',
      ) ||
      (event.target instanceof Element &&
        event.target.closest('button,a,[role="button"],[role="separator"]') &&
        [
          "Enter",
          " ",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
        ].includes(event.key))
    ) {
      keyStateRef.current = EMPTY_KEY_STATE;
      return;
    }

    if (!keyboardEnabled && event.key !== "Escape") return;
    const result = resolveListKey({
      bindings,
      key: event.key,
      shiftKey: event.shiftKey,
      rows,
      focusedId:
        event.target instanceof Element &&
        event.target.closest(
          "aside, .glint-set, .glint-list-actions, .glint-selection",
        )
          ? null
          : focusedId,
      state: keyStateRef.current,
      now: Date.now(),
    });
    keyStateRef.current = result.state;
    if (!result.handled) return;
    event.preventDefault();

    const action = result.action;
    if (!action || (event.repeat && action.type !== "focus")) return;
    const todo = focusedId ? todos.find((item) => item.id === focusedId) : null;

    switch (action.type) {
      case "focus": {
        const id = rows[action.index];
        if (id) {
          setFocusedId(id);
          document
            .querySelector<HTMLElement>(`[data-todo-id="${CSS.escape(id)}"]`)
            ?.focus();
        }
        break;
      }
      case "toggle":
        if (todo && canToggle(todo)) mutations.toggle(todo);
        break;
      case "expand":
        if (todo) {
          setExpanded((prev) => new Set(prev).add(todo.id));
        }
        break;
      case "collapse":
        if (todo) {
          setExpanded((prev) => {
            if (!prev.has(todo.id)) return prev;
            const next = new Set(prev);
            next.delete(todo.id);
            return next;
          });
        }
        break;
      case "edit":
        if (todo && canEdit(todo)) startEdit(todo);
        break;
      case "create":
        setInsertTarget(null);
        quickInput.current?.focus();
        break;
      case "addAfter":
        if (hasPerm("create_todos")) startInsert(todo, "after");
        break;
      case "addChild":
        if (hasPerm("add_subtodos")) startInsert(todo, "child");
        break;
      case "assign":
        if (todo && hasPerm("assign_todos")) setAssignTodoId(todo.id);
        break;
      case "comment":
        if (todo && hasPerm("comment")) setCommentTodoId(todo.id);
        break;
      case "move":
        if (todo && sets.length > 1 && canEdit(todo) && hasPerm("create_todos"))
          setMoveTodoId(todo.id);
        break;
      case "delete":
        if (todo && canDelete(todo)) void requestDelete(todo);
        break;
      case "select":
        if (todo) toggleSelected(todo.id, event.shiftKey);
        break;
      case "nextSet":
      case "prevSet": {
        const index = sets.findIndex((set) => set.id === setId);
        const next =
          action.type === "nextSet"
            ? (sets[index + 1] ?? sets[0])
            : (sets[index - 1] ?? sets[sets.length - 1]);
        if (next)
          navigate(
            `/space/${encodeURIComponent(spaceId)}/set/${encodeURIComponent(next.id)}`,
          );
        break;
      }
      case "escape":
        clearSelection();
        setFocusedId(null);
        break;
    }
  });
  useEffect(() => {
    const handle = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);

  const onAction = (key: string, todo: Todo) => {
    switch (key) {
      case "add_before":
      case "add_after":
        startInsert(todo, key === "add_before" ? "before" : "after");
        break;
      case "add_subtodo":
        startInsert(todo, "child");
        break;
      case "edit":
        if (canEdit(todo)) startEdit(todo);
        break;
      case "complete":
        if (canToggle(todo)) mutations.toggle(todo);
        break;
      case "assign_self": {
        if (!user) break;
        const assigned = todo.assignees.some((a) => a.userId === user.id);
        const ids = assigned
          ? todo.assignees
              .filter((a) => a.userId !== user.id)
              .map((a) => a.userId)
          : [...todo.assignees.map((a) => a.userId), user.id];
        void mutations.setAssignees({ todoId: todo.id, userIds: ids });
        break;
      }
      case "assign":
        setAssignTodoId(todo.id);
        break;
      case "comment":
        setCommentTodoId(todo.id);
        break;
      case "move":
        setMoveTodoId(todo.id);
        break;
      case "delete":
        if (canDelete(todo)) void requestDelete(todo);
        break;
    }
  };

  const canExpand = tree.size > 1 || splitCompleted;
  const expandAll = () => {
    setExpanded(new Set([...tree.keys()].filter((id) => id !== null)));
    setCompletedCollapsed(false);
    setIncompleteCollapsed(false);
  };
  const collapseAll = () => {
    setExpanded(new Set());
    setCompletedCollapsed(true);
    setIncompleteCollapsed(true);
  };
  const renderRows = (list: Todo[], depth: number): React.ReactNode =>
    list.map((todo) => {
      const children = tree.get(todo.id) ?? [];
      const isExpanded = expanded.has(todo.id);
      return (
        <div key={todo.id} className="glint-todo-group">
          <TodoRow
            todo={todo}
            depth={depth}
            focused={focusedId === todo.id}
            selected={selected.has(todo.id)}
            selectionMode={selectionMode}
            hasChildren={children.length > 0}
            expanded={isExpanded}
            editing={editingId === todo.id}
            editTitle={editTitle}
            actions={actions}
            permissions={{
              canToggle: canToggle(todo),
              canEdit: canEdit(todo),
              canDelete: canDelete(todo),
              canMove:
                sets.length > 1 && canEdit(todo) && hasPerm("create_todos"),
              canAssign: hasPerm("assign_todos"),
              canComment: hasPerm("comment"),
              canAddChild: hasPerm("add_subtodos"),
              canAddSibling: hasPerm("create_todos"),
            }}
            isAssignedToMe={
              !!user && todo.assignees.some((a) => a.userId === user.id)
            }
            draggable={!selectionMode && hasPerm("reorder_todos")}
            dragging={draggingId === todo.id}
            dropHalf={dropTarget?.id === todo.id ? dropTarget.half : null}
            onFocus={() => setFocusedId(todo.id)}
            onToggleSelected={(range) => toggleSelected(todo.id, range)}
            onToggleExpand={() => toggleExpand(todo.id)}
            onToggleComplete={() => {
              if (canToggle(todo)) mutations.toggle(todo);
            }}
            onStartEdit={() => startEdit(todo)}
            onEditTitle={setEditTitle}
            onSaveEdit={() => {
              const title = editTitle.trim();
              setEditingId(null);
              if (title && title !== todo.title) {
                void mutations
                  .rename({ id: todo.id, title })
                  .catch(() => notify.error(t.saveFailed));
              }
            }}
            onCancelEdit={() => setEditingId(null)}
            onAction={onAction}
            onOpenAssignees={() => setAssignTodoId(todo.id)}
            onOpenComments={() => setCommentTodoId(todo.id)}
            menu={menu}
            onExpandAll={canExpand ? expandAll : undefined}
            onCollapseAll={canExpand ? collapseAll : undefined}
            onDragStart={(event) => {
              setDraggedTodo(todo.id);
              setDraggingId(todo.id);
              event.dataTransfer.setData(TODO_DND_MIME, todo.id);
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragEnd={() => {
              setDraggedTodo(null);
              setDraggingId(null);
              setDropTarget(null);
            }}
            onDragOver={(event) => onRowsDragOver(todo, event)}
            onDragLeave={() =>
              setDropTarget((prev) => (prev?.id === todo.id ? null : prev))
            }
            onDrop={(event) => {
              event.preventDefault();
              event.stopPropagation();
              const sourceId =
                draggingId ?? event.dataTransfer.getData(TODO_DND_MIME);
              if (sourceId)
                void handleDrop(sourceId, {
                  id: todo.id,
                  half: dropHalf(
                    event.clientY,
                    event.currentTarget.getBoundingClientRect(),
                  ),
                });
            }}
          />

          {insertTarget?.referenceId === todo.id &&
            insertTarget.position === "before" && (
              <QuickAdd
                inline
                target={insertTarget}
                onCancel={() => setInsertTarget(null)}
                onCreated={() => setInsertTarget(null)}
              />
            )}

          {children.length > 0 && isExpanded && renderRows(children, depth + 1)}

          {insertTarget?.referenceId === todo.id &&
            insertTarget.position === "after" && (
              <QuickAdd
                inline
                target={insertTarget}
                onCancel={() => setInsertTarget(null)}
                onCreated={() => setInsertTarget(null)}
              />
            )}

          {insertTarget?.parentId === todo.id &&
            insertTarget.referenceId === null && (
              <QuickAdd
                inline
                target={insertTarget}
                depth={depth + 1}
                onCancel={() => setInsertTarget(null)}
                onCreated={() => setInsertTarget(null)}
              />
            )}
        </div>
      );
    });

  const renderSection = (
    label: string,
    items: Todo[],
    isCollapsed: boolean,
    onToggle: () => void,
  ) => (
    <>
      <div className="glint-section-head">
        <Button
          appearance="transparent"
          size="small"
          icon={isCollapsed ? <ChevronRightRegular /> : <ChevronDownRegular />}
          aria-expanded={!isCollapsed}
          onClick={onToggle}
        >
          {tf(label, { count: items.length })}
        </Button>
      </div>
      {!isCollapsed && (
        <div role="list" className="glint-todos">
          {renderRows(items, 0)}
        </div>
      )}
    </>
  );

  if (setsLoading) {
    return (
      <div className="glint-center">
        <Spinner size="large" label={t.loading} labelPosition="below" />
      </div>
    );
  }

  if (sets.length === 0) {
    return (
      <div className="glint-page-inner">
        <div className="glint-empty">
          <FolderRegular className="glint-empty-icon" />
          <h2 className="glint-empty-title">{t.todoCreateSet}</h2>
          <Button appearance="primary" onClick={() => setCreateSetOpen(true)}>
            {t.sidebarNewSet}
          </Button>
        </div>
        <CreateSetDialog
          open={createSetOpen}
          onClose={() => setCreateSetOpen(false)}
          onCreate={async (name) => {
            const { set } = await api
              .createSet(spaceId, name)
              .catch((error) => {
                throw new Error(setErrorText(error, t));
              });
            setCreateSetOpen(false);
            navigate(
              `/space/${encodeURIComponent(spaceId)}/set/${encodeURIComponent(set.id)}`,
            );
          }}
        />
      </div>
    );
  }

  if (!currentSet) {
    return (
      <div className="glint-center">
        <Button
          appearance="primary"
          onClick={() => navigate(`/space/${encodeURIComponent(spaceId)}`)}
        >
          {t.todoSelectSet}
        </Button>
      </div>
    );
  }

  const subtitle = settings.detailed_status
    ? tp(t.todoItemCountDetailed, rootTodos.length, {
        completed: completed.length,
        incomplete: incomplete.length,
      })
    : tp(t.todoItemCount, rootTodos.length);

  const commentTodo = todos.find((todo) => todo.id === commentTodoId) ?? null;
  const moveTodoItem = todos.find((todo) => todo.id === moveTodoId) ?? null;
  const assignTodo = todos.find((todo) => todo.id === assignTodoId) ?? null;

  const allOnEmpty = (event: DragEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    setDropTarget(null);
  };

  return (
    <div className="glint-page-inner" ref={menuList} tabIndex={-1}>
      <PageHeader
        title={currentSet.name}
        subtitle={subtitle}
        actions={
          <div className="glint-row glint-list-actions">
            {isFetching && <Spinner size="extra-tiny" />}
            <Button
              appearance={selectionMode ? "primary" : "subtle"}
              icon={<SelectAllOnRegular />}
              aria-label={t.selectionMode}
              title={t.selectionMode}
              aria-pressed={selectionMode}
              onClick={() =>
                selectionMode ? clearSelection() : setSelecting(true)
              }
            />
            <Button
              appearance="subtle"
              icon={<ArrowSyncRegular />}
              aria-label={t.refreshList}
              onClick={() => void refetch()}
            />
            {hasPerm("create_todos") && (
              <Button
                appearance="subtle"
                icon={<ArrowImportRegular />}
                onClick={() => {
                  setTransferMode("import");
                  setTransferOpen(true);
                }}
              >
                {t.todoImport}
              </Button>
            )}
            {hasPerm("view_todos") && (
              <Button
                appearance="subtle"
                icon={<ArrowExportRegular />}
                onClick={() => {
                  setTransferMode("export");
                  setTransferOpen(true);
                }}
              >
                {t.todoExport}
              </Button>
            )}
          </div>
        }
      />

      {selected.size > 0 && (
        <SelectionBar
          count={selected.size}
          canComplete={todos.every(
            (todo) => !selected.has(todo.id) || canToggle(todo),
          )}
          canDelete={todos.every(
            (todo) => !selected.has(todo.id) || canDelete(todo),
          )}
          onSelectAll={() => setSelected(new Set(rows))}
          onMarkCompleted={() => void batchComplete(true)}
          onMarkIncomplete={() => void batchComplete(false)}
          onDelete={() => void batchDelete()}
          onClear={clearSelection}
        />
      )}

      {hasPerm("create_todos") && (
        <QuickAdd
          fieldRef={quickInput}
          autoFocus={settings.focus_on_open}
          target={{
            parentId: null,
            referenceId: null,
            position: "after",
          }}
          inline={false}
          onCancel={() => setInsertTarget(null)}
          onCreated={(todo) => {
            setInsertTarget(null);
            if (splitCompleted) setIncompleteCollapsed(false);
            if (settings.focus_after_create !== false)
              quickInput.current?.focus();
            else
              requestAnimationFrame(() =>
                menuList.current
                  ?.querySelector<HTMLElement>(
                    `[data-todo-id="${CSS.escape(todo.id)}"]`,
                  )
                  ?.focus(),
              );
          }}
        />
      )}

      {isLoading ? (
        <div className="glint-center">
          <Spinner size="medium" label={t.todoLoadingTodos} />
        </div>
      ) : rootTodos.length === 0 && !splitCompleted ? (
        <div className="glint-empty">
          <CheckmarkCircleRegular className="glint-empty-icon" />
          <h2 className="glint-empty-title">{t.todoEmpty}</h2>
        </div>
      ) : splitCompleted ? (
        <div className="glint-todos-block">
          {renderSection(
            t.incompleteSection,
            incomplete,
            incompleteCollapsed,
            () => setIncompleteCollapsed(!incompleteCollapsed),
          )}
          {renderSection(
            t.completedSection,
            completed,
            completedCollapsed,
            () => setCompletedCollapsed(!completedCollapsed),
          )}
        </div>
      ) : (
        <div
          role="list"
          className="glint-todos"
          onDragOver={allOnEmpty}
          onDrop={(event) => {
            if (event.target !== event.currentTarget) return;
            event.preventDefault();
            const sourceId =
              draggingId ?? event.dataTransfer.getData(TODO_DND_MIME);
            if (sourceId) void handleDrop(sourceId, null);
          }}
        >
          {renderRows(rootTodos, 0)}
        </div>
      )}

      <CommentsDialog
        open={!!commentTodo}
        onClose={() => setCommentTodoId(null)}
        todoTitle={commentTodo?.title}
        teamId={spaceId}
        todoId={commentTodoId}
        canDelete={(comment) =>
          comment.userId === me
            ? hasPerm("delete_own_comments")
            : hasPerm("delete_any_comment")
        }
      />

      {moveTodoItem && (
        <MoveTodoDialog
          open
          onClose={() => setMoveTodoId(null)}
          sets={sets}
          currentSetId={setId}
          todoTitle={moveTodoItem.title}
          onMove={(targetSetId, insertAt) =>
            moveTodo(moveTodoItem.id, targetSetId, insertAt)
          }
        />
      )}

      <AssigneePicker
        open={!!assignTodo}
        onClose={() => setAssignTodoId(null)}
        todoTitle={assignTodo?.title}
        teamId={spaceId}
        assignees={assignTodo?.assignees ?? []}
        onSave={async (userIds) => {
          if (!assignTodo) return;
          await mutations.setAssignees({ todoId: assignTodo.id, userIds });
        }}
      />

      <SetTransferDialog
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        mode={transferMode}
        teamId={spaceId}
        setId={setId}
        setName={currentSet.name}
        onImported={() => void refetch()}
      />

      {confirmDialog}
    </div>
  );
}
