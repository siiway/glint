import {
  useCallback,
  useRef,
  useState,
  useEffect,
  type RefObject,
} from "react";
import { Button, Input } from "@fluentui/react-components";
import { AddRegular } from "@fluentui/react-icons";
import { useI18n } from "../../i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { api } from "../../lib/client";
import { ApiError } from "../../lib/http";
import { useNotify } from "../../lib/toast";
import { queryKeys } from "../../lib/queryKeys";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useUserSettings } from "../../hooks/useUserSettings";
import type { Todo } from "../../types";

export type InsertTarget = {
  parentId: string | null;
  referenceId: string | null;
  position: "before" | "after";
};

export function QuickAdd({
  fieldRef,
  autoFocus,
  target,
  inline,
  depth = 0,
  onCancel,
  onCreated,
}: {
  fieldRef?: RefObject<HTMLInputElement | null>;
  autoFocus?: boolean;
  target: InsertTarget;
  inline: boolean;
  depth?: number;
  onCancel: () => void;
  onCreated: (todo: Todo) => void;
}) {
  const { t } = useI18n();
  const notify = useNotify();
  const isMobile = useIsMobile();
  const { settings } = useUserSettings();
  const insertAtTop = settings.add_todo_at_top !== false;
  const { spaceId = "", setId = "" } = useParams<{
    spaceId: string;
    setId: string;
  }>();
  const queryClient = useQueryClient();
  const localRef = useRef<HTMLInputElement>(null);
  const inputRef = fieldRef ?? localRef;
  useEffect(() => {
    if (
      autoFocus &&
      (document.activeElement === document.body ||
        document.activeElement?.matches(".glint-set"))
    )
      inputRef.current?.focus();
  }, [autoFocus, inputRef]);
  const [value, setValue] = useState("");

  const create = useMutation({
    mutationFn: async (raw: string) => {
      const title = raw.trim();
      const created = await api.createTodo(spaceId, setId, {
        title,
        parentId: target.parentId ?? undefined,
        insertAt: target.parentId || !insertAtTop ? undefined : "top",
      });
      return created.todo;
    },
    onError: (error) => {
      const duplicate =
        error instanceof ApiError &&
        (error.code === "duplicate_title" ||
          error.code === "Todo item title already exists among sibling todos");
      notify.error(duplicate ? t.duplicateSibling : t.saveFailed);
    },
    onSuccess: (todo) => {
      setValue("");
      queryClient.setQueryData(
        queryKeys.todos(spaceId, setId),
        (current: { todos: Todo[] } | undefined) =>
          current
            ? {
                ...current,
                todos: current.todos.some((item) => item.id === todo.id)
                  ? current.todos
                  : [...current.todos, todo],
              }
            : current,
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.sets(spaceId),
      });
      onCreated(todo);
    },
  });

  const submit = useCallback(() => {
    if (!value.trim() || create.isPending) return;
    create.mutate(value);
  }, [value, create]);

  return (
    <div
      className={`glint-quickadd${inline ? " is-inline" : ""}`}
      style={inline ? { paddingLeft: `${depth * 22 + 30}px` } : undefined}
    >
      <Input
        ref={inputRef}
        className="glint-input"
        value={value}
        autoFocus={inline}
        placeholder={
          target.parentId ? t.todoSubTodoPlaceholder : t.todoPlaceholder
        }
        onChange={(_, data) => setValue(data.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            submit();
            return;
          }
          if (event.key === "Escape") {
            event.preventDefault();
            if (inline) onCancel();
            else {
              setValue("");
              inputRef.current?.blur();
            }
          }
        }}
      />

      {inline ? (
        <>
          <Button
            appearance="primary"
            size="small"
            icon={<AddRegular />}
            disabled={!value.trim() || create.isPending}
            onClick={submit}
          >
            {t.add}
          </Button>
          <Button appearance="subtle" size="small" onClick={onCancel}>
            {t.cancel}
          </Button>
        </>
      ) : (
        <Button
          appearance="primary"
          icon={<AddRegular />}
          aria-label={isMobile ? t.add : undefined}
          title={isMobile ? t.add : undefined}
          disabled={!value.trim() || create.isPending}
          onClick={submit}
        >
          {isMobile ? null : t.add}
        </Button>
      )}
    </div>
  );
}
