import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Checkbox, Spinner } from "@fluentui/react-components";
import {
  CheckmarkCircleRegular,
  ChevronDownRegular,
  ChevronRightRegular,
  MailRegular,
} from "@fluentui/react-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@siiway/ui-react";
import { useNavigate, useParams } from "react-router-dom";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";
import { queryKeys } from "../../lib/queryKeys";
import { useAuth } from "../../lib/auth";

import { useNotify } from "../../lib/toast";
import { usePermissions } from "../../hooks/usePermissions";
import { useShell } from "../shell/Shell";

export function AssignedPage() {
  const { playCompletionSound } = useShell();
  const { t, tf } = useI18n();
  const notify = useNotify();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { spaceId = "" } = useParams<{ spaceId: string }>();
  const { user } = useAuth();
  const { data: permissionsData } = usePermissions(spaceId);
  const me = user?.id ?? "";
  const role = permissionsData?.role ?? "member";
  const canCompleteOthers =
    role === "owner" ||
    role === "co-owner" ||
    (permissionsData?.permissions.complete_any_todo ?? false);

  const key = queryKeys.assigned(spaceId);
  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => api.assignedToMe(spaceId),
    enabled: !!spaceId,
    staleTime: 15_000,
  });

  const groups = useMemo(() => data?.groups ?? [], [data]);
  // A list is expanded unless the person collapsed it; the server keeps that
  // per list, so the default matches MS To Do's behaviour.
  const [collapsed, setCollapsed] = useState<Set<string>>(
    () =>
      new Set(
        Object.entries(data?.expand ?? {})
          .filter(([, expanded]) => !expanded)
          .map(([setId]) => setId),
      ),
  );

  const total = groups.reduce((sum, group) => sum + group.todos.length, 0);

  const complete = useMutation({
    onSuccess: playCompletionSound,
    mutationFn: (body: { todoId: string; setId: string }) =>
      api.patchTodo(spaceId, body.todoId, { completed: true }),
    onMutate: async ({ todoId, setId }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      queryClient.setQueryData(key, (current: typeof data) =>
        current
          ? {
              ...current,
              groups: current.groups
                .map((group) =>
                  group.setId === setId
                    ? {
                        ...group,
                        todos: group.todos.filter((todo) => todo.id !== todoId),
                      }
                    : group,
                )
                .filter((group) => group.todos.length > 0),
            }
          : current,
      );
      return { previous };
    },
    onError: (_error, _body, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      notify.error(t.saveFailed);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key }),
  });

  const toggleGroup = useCallback(
    (setId: string) => {
      setCollapsed((prev) => {
        const next = new Set(prev);
        const collapsing = !next.has(setId);
        if (collapsing) next.add(setId);
        else next.delete(setId);
        void api
          .persistAssignedExpand(spaceId, setId, !collapsing)
          .catch(() => undefined);
        return next;
      });
    },
    [spaceId],
  );

  useEffect(() => {
    if (!spaceId) navigate("/", { replace: true });
  }, [spaceId, navigate]);

  if (isLoading) {
    return (
      <div className="glint-center">
        <Spinner
          size="large"
          label={t.todoLoadingTodos}
          labelPosition="below"
        />
      </div>
    );
  }

  return (
    <div className="glint-page-inner">
      <PageHeader
        title={t.assignedToMe}
        subtitle={tf(t.assignedToMeCount, { count: total })}
      />

      {total === 0 ? (
        <div className="glint-empty">
          <CheckmarkCircleRegular className="glint-empty-icon" />
          <h2 className="glint-empty-title">{t.assignedToMeEmpty}</h2>
          <p className="glint-muted">{t.assignedToMeEmptyDesc}</p>
        </div>
      ) : (
        <div className="glint-assigned">
          {groups.map((group) => {
            const open = !collapsed.has(group.setId);
            return (
              <section key={group.setId} className="glint-assigned-group">
                <header className="glint-assigned-head">
                  <Button
                    appearance="transparent"
                    size="small"
                    icon={
                      open ? <ChevronDownRegular /> : <ChevronRightRegular />
                    }
                    aria-expanded={open}
                    aria-label={t.keyboardCollapse}
                    onClick={() => toggleGroup(group.setId)}
                  />
                  <MailRegular className="glint-muted" />
                  <span className="glint-assigned-name">
                    {group.setName ?? t.assignedToMeUnknownList}
                  </span>
                  <span className="glint-set-count">{group.todos.length}</span>
                  <Button
                    appearance="subtle"
                    size="small"
                    onClick={() =>
                      navigate(
                        `/space/${encodeURIComponent(spaceId)}/set/${encodeURIComponent(group.setId)}`,
                      )
                    }
                  >
                    {t.assignedToMeOpenList}
                  </Button>
                </header>
                {open && (
                  <div role="list" className="glint-todos">
                    {group.todos.map((todo) => (
                      <div
                        key={todo.id}
                        role="listitem"
                        className="glint-todo glint-assigned-row"
                      >
                        <Checkbox
                          checked={false}
                          aria-label={todo.title}
                          disabled={todo.userId !== me && !canCompleteOthers}
                          onChange={() =>
                            complete.mutate({
                              todoId: todo.id,
                              setId: group.setId,
                            })
                          }
                        />
                        <span className="glint-todo-title">{todo.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
