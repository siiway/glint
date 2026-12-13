import { useMemo, useRef, useState } from "react";
import {
  Avatar,
  Dialog,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Input,
  Spinner,
} from "@fluentui/react-components";
import { CheckmarkRegular, SearchRegular } from "@fluentui/react-icons";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";
import { queryKeys } from "../../lib/queryKeys";
import type { Assignee, TeamMember } from "../../types";

// eslint-disable-next-line react-refresh/only-export-components
export function useTeamMembers(teamId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.members(teamId),
    queryFn: () => api.listMembers(teamId),
    enabled: !!teamId && enabled,
    staleTime: 60_000,
  });
}

function MemberList({
  teamId,
  assignees,
  onSave,
}: {
  teamId: string;
  assignees: Assignee[];
  onSave: (userIds: string[]) => Promise<void>;
}) {
  const { t } = useI18n();
  const { data, isLoading } = useTeamMembers(teamId, true);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<string[]>(
    assignees.map((assignee) => assignee.userId),
  );
  const [busy, setBusy] = useState(false);
  const pending = useRef<Promise<void> | null>(null);

  const members: TeamMember[] = useMemo(() => data?.members ?? [], [data]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return members;
    return members.filter(
      (member) =>
        member.name.toLowerCase().includes(needle) ||
        member.username.toLowerCase().includes(needle),
    );
  }, [members, query]);

  const toggle = async (userId: string) => {
    const next = draft.includes(userId)
      ? draft.filter((id) => id !== userId)
      : [...draft, userId];
    // One write at a time: a second tick waits for the first, so the stored set
    // is never a mix of two drafts.
    setDraft(next);
    setBusy(true);
    pending.current = (pending.current ?? Promise.resolve())
      .catch(() => undefined)
      .then(() => onSave(next));
    try {
      await pending.current;
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Input
        className="glint-input"
        value={query}
        autoFocus
        placeholder={t.assignSearchPlaceholder}
        contentBefore={<SearchRegular />}
        onChange={(_, value) => setQuery(value.value)}
      />
      <div
        className="glint-assign-list"
        role="listbox"
        aria-label={t.assignTitle}
      >
        {isLoading ? (
          <div className="glint-assign-empty">
            <Spinner size="tiny" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="glint-assign-empty">{t.assignNoMembers}</div>
        ) : (
          filtered.map((member) => {
            const checked = draft.includes(member.userId);
            return (
              <button
                key={member.userId}
                type="button"
                role="option"
                aria-selected={checked}
                className={`glint-assign-row${checked ? " is-checked" : ""}`}
                onClick={() => void toggle(member.userId)}
              >
                <Avatar
                  size={24}
                  name={member.name}
                  image={
                    member.avatarUrl ? { src: member.avatarUrl } : undefined
                  }
                />
                <span className="glint-assign-name">{member.name}</span>
                {checked && <CheckmarkRegular aria-hidden />}
              </button>
            );
          })
        )}
      </div>
      {busy && <p className="glint-hint">{t.saving}</p>}
    </>
  );
}

/** Which team members a todo is assigned to: a search box and a checkable
 *  list, each tick written straight away. */
export function AssigneePicker({
  open,
  onClose,
  todoTitle,
  teamId,
  assignees,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  todoTitle?: string;
  teamId: string;
  assignees: Assignee[];
  onSave: (userIds: string[]) => Promise<void>;
}) {
  const { t } = useI18n();

  return (
    <Dialog open={open} onOpenChange={(_, data) => !data.open && onClose()}>
      <DialogSurface style={{ maxWidth: 420 }}>
        <DialogBody>
          <DialogTitle>
            {t.assignTitle}
            {todoTitle ? ` — ${todoTitle}` : ""}
          </DialogTitle>
          <DialogContent>
            <div className="glint-assign-panel">
              {open && (
                <MemberList
                  teamId={teamId}
                  assignees={assignees}
                  onSave={onSave}
                />
              )}
            </div>
          </DialogContent>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
