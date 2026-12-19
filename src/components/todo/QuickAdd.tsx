import {
  useCallback,
  useRef,
  useState,
  useEffect,
  type RefObject,
} from "react";
import {
  Button,
  Input,
  Popover,
  PopoverSurface,
} from "@fluentui/react-components";
import { AddRegular } from "@fluentui/react-icons";
import { useI18n } from "../../i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { api } from "../../lib/client";
import { ApiError } from "../../lib/http";
import { useNotify } from "../../lib/toast";
import { queryKeys } from "../../lib/queryKeys";
import { useTeamMembers } from "../dialogs/AssigneePicker";
import {
  activeMention,
  applyMention,
  matchMentions,
  parseQuickAdd,
} from "../../utils/quickAdd";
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
  const [caret, setCaret] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const { data: membersData } = useTeamMembers(spaceId, true);
  const members = (membersData?.members ?? []).map((member) => ({
    userId: member.userId,
    name: member.name,
    username: member.username,
  }));

  const mention = activeMention(value, caret);
  const suggestions = mention ? matchMentions(members, mention.query) : [];
  const showSuggestions =
    !!mention && suggestions.length > 0 && !dismissed && members.length > 0;

  const create = useMutation({
    mutationFn: async (raw: string) => {
      const parsed = parseQuickAdd(raw);
      const created = await api.createTodo(spaceId, setId, {
        title: parsed.title,
        parentId: target.parentId ?? undefined,
      });
      const ids: string[] = [];
      for (const handle of parsed.mentions) {
        const member = members.find(
          (candidate) =>
            candidate.username.toLowerCase() === handle ||
            candidate.name.toLowerCase() === handle,
        );
        if (member) ids.push(member.userId);
      }
      if (ids.length > 0) {
        await api.setAssignees(spaceId, created.todo.id, ids);
      }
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
      setCaret(0);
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
    const parsed = parseQuickAdd(value);
    if (!parsed.title || create.isPending) return;
    create.mutate(value);
  }, [value, create]);

  const pick = (username: string) => {
    if (!mention) return;
    const next = applyMention(value, mention.start, username);
    setValue(next);
    setCaret(next.length);
    setDismissed(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div
      className={`glint-quickadd${inline ? " is-inline" : ""}`}
      style={inline ? { paddingLeft: `${depth * 22 + 30}px` } : undefined}
    >
      <Popover
        open={showSuggestions}
        positioning={{ position: "below", align: "start" }}
      >
        <Input
          ref={inputRef}
          className="glint-input"
          value={value}
          autoFocus={inline}
          placeholder={
            target.parentId ? t.todoSubTodoPlaceholder : t.todoPlaceholder
          }
          onChange={(_, data) => {
            setValue(data.value);
            setCaret(inputRef.current?.selectionStart ?? data.value.length);
            setDismissed(false);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (showSuggestions && event.key === "Tab") {
              event.preventDefault();
              pick(suggestions[0]!.username);
              return;
            }
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              if (showSuggestions) {
                pick(suggestions[0]!.username);
                return;
              }
              submit();
              return;
            }
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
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
        <PopoverSurface className="glint-mention-panel">
          {suggestions.map((member) => (
            <button
              key={member.userId}
              type="button"
              className="glint-mention-row"
              onMouseDown={(event) => {
                event.preventDefault();
                pick(member.username);
              }}
            >
              <span className="glint-mention-name">{member.name}</span>
              <span className="glint-muted">@{member.username}</span>
            </button>
          ))}
        </PopoverSurface>
      </Popover>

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
          disabled={!value.trim() || create.isPending}
          onClick={submit}
        >
          {t.add}
        </Button>
      )}
    </div>
  );
}
