import { planPlacement, type Placement } from "../../shared/placement";
import { useCallback, useMemo } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { api } from "../lib/client";
import { queryKeys } from "../lib/queryKeys";
import type { Assignee, Todo, TodoListResponse, User } from "../types";

/** Ids of a todo and everything under it, so a subtree updates together. */
export function subtreeIds(todos: Todo[], rootId: string): Set<string> {
  const childrenByParent = new Map<string, string[]>();
  for (const todo of todos) {
    const key = todo.parentId ?? "";
    const list = childrenByParent.get(key);
    if (list) list.push(todo.id);
    else childrenByParent.set(key, [todo.id]);
  }
  const ids = new Set<string>();
  const stack = [rootId];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (ids.has(id)) continue;
    ids.add(id);
    for (const child of childrenByParent.get(id) ?? []) stack.push(child);
  }
  return ids;
}

export function sortByOrder(todos: Todo[]): Todo[] {
  return [...todos].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function childrenOf(todos: Todo[], parentId: string | null): Todo[] {
  return sortByOrder(todos.filter((todo) => todo.parentId === parentId));
}

type TodoKey = readonly unknown[];

function patchList(
  queryClient: QueryClient,
  key: TodoKey,
  updater: (list: TodoListResponse) => TodoListResponse,
) {
  queryClient.setQueryData<TodoListResponse>(key, (current) =>
    current ? updater(current) : current,
  );
}

export function useTodos(
  teamId: string | undefined,
  setId: string | undefined,
) {
  return useQuery({
    queryKey: queryKeys.todos(teamId ?? "", setId ?? ""),
    queryFn: () => api.listTodos(teamId!, setId!),
    enabled: !!teamId && !!setId,
    staleTime: 15_000,
    retry: false,
  });
}

export function useTodoMutations(
  teamId: string,
  setId: string,
  user: User | null | undefined,
  playCompletionSound: () => void,
) {
  const queryClient = useQueryClient();
  const key = useMemo(() => queryKeys.todos(teamId, setId), [teamId, setId]);

  const invalidate = useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: key }),
        queryClient.invalidateQueries({ queryKey: queryKeys.sets(teamId) }),
      ]),
    [queryClient, key, teamId],
  );

  /** Snapshot for rollback, taken before the cache is touched. */
  const snapshot = useCallback(async () => {
    await queryClient.cancelQueries({ queryKey: key });
    return queryClient.getQueryData<TodoListResponse>(key);
  }, [queryClient, key]);

  const restore = useCallback(
    (previous: TodoListResponse | undefined) => {
      if (previous) queryClient.setQueryData(key, previous);
    },
    [queryClient, key],
  );

  const create = useMutation({
    mutationFn: (body: { title: string; parentId?: string }) =>
      api.createTodo(teamId, setId, body),
    onSuccess: ({ todo }) => {
      patchList(queryClient, key, (list) => ({
        ...list,
        todos: list.todos.some((item) => item.id === todo.id)
          ? list.todos
          : [...list.todos, todo],
      }));
      void queryClient.invalidateQueries({ queryKey: queryKeys.sets(teamId) });
    },
  });

  const toggle = useMutation({
    mutationFn: (todo: Todo) =>
      api.patchTodo(teamId, todo.id, { completed: !todo.completed }),
    onMutate: async (todo) => {
      const previous = await snapshot();
      const completed = !todo.completed;
      patchList(queryClient, key, (list) => ({
        ...list,
        todos: list.todos.map((item) =>
          item.id === todo.id ? { ...item, completed } : item,
        ),
      }));
      return { previous };
    },
    onSuccess: (_, todo) => {
      if (!todo.completed) playCompletionSound();
    },
    onError: (_error, _todo, context) => restore(context?.previous),
    onSettled: () => void invalidate(),
  });

  const rename = useMutation({
    mutationFn: (body: { id: string; title: string }) =>
      api.patchTodo(teamId, body.id, { title: body.title }),
    onMutate: async ({ id, title }) => {
      const previous = await snapshot();
      patchList(queryClient, key, (list) => ({
        ...list,
        todos: list.todos.map((item) =>
          item.id === id ? { ...item, title } : item,
        ),
      }));
      return { previous };
    },
    onError: (_error, _body, context) => restore(context?.previous),
    onSettled: () => void invalidate(),
  });

  const remove = useMutation({
    mutationFn: (todo: Todo) => api.deleteTodo(teamId, todo.id),
    onMutate: async (todo) => {
      const previous = await snapshot();
      const ids = subtreeIds(previous?.todos ?? [], todo.id);
      patchList(queryClient, key, (list) => ({
        ...list,
        todos: list.todos.filter((item) => !ids.has(item.id)),
      }));
      return { previous };
    },
    onError: (_error, _todo, context) => restore(context?.previous),
    onSettled: () => void invalidate(),
  });

  const move = useMutation({
    mutationFn: (body: {
      todo: Todo;
      targetSetId: string;
      insertAt: "top" | "bottom";
    }) =>
      api.moveTodo(teamId, body.todo.id, {
        targetSetId: body.targetSetId,
        insertAt: body.insertAt,
      }),
    onMutate: async ({ todo, targetSetId }) => {
      const previous = await snapshot();
      if (targetSetId !== setId) {
        const ids = subtreeIds(previous?.todos ?? [], todo.id);
        patchList(queryClient, key, (list) => ({
          ...list,
          todos: list.todos.filter((item) => !ids.has(item.id)),
        }));
      }
      return { previous };
    },
    onError: (_error, _body, context) => restore(context?.previous),
    onSettled: () => void invalidate(),
  });

  const place = useMutation({
    mutationFn: (placement: Placement) =>
      api.placeTodo(teamId, setId, placement),
    onMutate: async (placement) => {
      const previous = await snapshot();
      patchList(queryClient, key, (list) => {
        const plan = planPlacement(list.todos, placement);
        if (plan.error) return list;
        const order = new Map(
          plan.items.map((item) => [item.id, item.sortOrder]),
        );
        return {
          ...list,
          todos: list.todos.map((item) =>
            order.has(item.id)
              ? {
                  ...item,
                  parentId: plan.parentId,
                  sortOrder: order.get(item.id)!,
                }
              : item,
          ),
        };
      });
      return { previous };
    },
    onError: (_error, _body, context) => restore(context?.previous),
    onSettled: () => void invalidate(),
  });

  const setAssignees = useMutation({
    mutationFn: (body: { todoId: string; userIds: string[] }) =>
      api.setAssignees(teamId, body.todoId, body.userIds),
    onMutate: async ({ todoId, userIds }) => {
      const previous = await snapshot();
      const current = previous?.todos.find((item) => item.id === todoId);
      const known = new Map(
        (current?.assignees ?? []).map((assignee) => [
          assignee.userId,
          assignee,
        ]),
      );
      const next: Assignee[] = userIds.map(
        (userId) =>
          known.get(userId) ??
          (user && user.id === userId
            ? {
                userId,
                name: user.displayName || user.username || null,
                username: user.username ?? null,
                avatarUrl: user.avatarUrl || null,
              }
            : {
                userId,
                name: null,
                username: null,
                avatarUrl: null,
              }),
      );
      patchList(queryClient, key, (list) => ({
        ...list,
        todos: list.todos.map((item) =>
          item.id === todoId ? { ...item, assignees: next } : item,
        ),
      }));
      return { previous };
    },
    onError: (_error, _body, context) => restore(context?.previous),
    onSuccess: (data, body) => {
      patchList(queryClient, key, (list) => ({
        ...list,
        todos: list.todos.map((item) =>
          item.id === body.todoId
            ? { ...item, assignees: data.assignees }
            : item,
        ),
      }));
    },
  });

  const batch = useMutation({
    mutationFn: (body: {
      action: "complete" | "uncomplete" | "delete" | "move";
      ids: string[];
      targetSetId?: string;
      insertAt?: "top" | "bottom";
    }) =>
      api.batchTodos(teamId, {
        action: body.action,
        ids: body.ids,
        setId,
        targetSetId: body.targetSetId,
        insertAt: body.insertAt,
      }),
    onMutate: async (body) => {
      const previous = await snapshot();
      const ids = new Set(body.ids);
      const leaving = new Set<string>();
      if (
        body.action === "delete" ||
        (body.action === "move" && body.targetSetId !== setId)
      ) {
        for (const id of body.ids) {
          for (const child of subtreeIds(previous?.todos ?? [], id)) {
            leaving.add(child);
          }
        }
      }
      patchList(queryClient, key, (list) => {
        if (leaving.size > 0) {
          return {
            ...list,
            todos: list.todos.filter((item) => !leaving.has(item.id)),
          };
        }
        if (body.action === "complete" || body.action === "uncomplete") {
          const completed = body.action === "complete";
          return {
            ...list,
            todos: list.todos.map((item) =>
              ids.has(item.id) ? { ...item, completed } : item,
            ),
          };
        }
        return list;
      });
      return { previous };
    },
    onSuccess: ({ updated, failed }, body, context) => {
      if (body.action !== "complete" || !updated) return;
      const ids = new Set(body.ids);
      for (const { id } of failed) ids.delete(id);
      if (
        context?.previous?.todos.some(
          (todo) => ids.has(todo.id) && !todo.completed,
        )
      )
        playCompletionSound();
    },
    onError: (_error, _body, context) => restore(context?.previous),
    onSettled: () => void invalidate(),
  });

  return {
    create: create.mutateAsync,
    createPending: create.isPending,
    toggle: (todo: Todo) => toggle.mutate(todo),
    rename: rename.mutateAsync,
    remove: remove.mutateAsync,
    move: move.mutateAsync,
    place: place.mutateAsync,
    setAssignees: setAssignees.mutateAsync,
    batch: batch.mutateAsync,
    batchPending: batch.isPending,
  };
}
