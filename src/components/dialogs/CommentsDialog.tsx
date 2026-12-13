import { useState } from "react";
import {
  Avatar,
  Button,
  Caption1,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Divider,
  Spinner,
  Textarea,
} from "@fluentui/react-components";
import { DeleteRegular, SendRegular } from "@fluentui/react-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useConfirm } from "@siiway/ui-react";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";
import { queryKeys } from "../../lib/queryKeys";
import type { Comment } from "../../types";

export function CommentsDialog({
  open,
  onClose,
  todoTitle,
  teamId,
  todoId,
  canDelete,
}: {
  open: boolean;
  onClose: () => void;
  todoTitle?: string;
  teamId: string;
  todoId: string | null;
  canDelete: (comment: Comment) => boolean;
}) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { confirm, confirmDialog } = useConfirm();
  const [draft, setDraft] = useState("");

  const key = queryKeys.comments(teamId, todoId ?? "");
  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => api.listComments(teamId, todoId!),
    enabled: !!todoId && open,
    staleTime: 10_000,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.todos(teamId, ""),
      predicate: (query) =>
        query.queryKey[1] === teamId && query.queryKey.length === 3,
    });
  };

  const add = useMutation({
    mutationFn: (body: string) => api.createComment(teamId, todoId!, body),
    onSuccess: ({ comment }) => {
      queryClient.setQueryData<{ comments: Comment[] }>(key, (current) => ({
        comments: [...(current?.comments ?? []), comment],
      }));
      setDraft("");
      invalidate();
    },
  });

  const remove = useMutation({
    mutationFn: (commentId: string) =>
      api.deleteComment(teamId, todoId!, commentId),
    onSuccess: (_result, commentId) => {
      queryClient.setQueryData<{ comments: Comment[] }>(key, (current) => ({
        comments: (current?.comments ?? []).filter(
          (comment) => comment.id !== commentId,
        ),
      }));
      invalidate();
    },
  });

  const comments = data?.comments ?? [];

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(_, info) => {
          if (!info.open) {
            setDraft("");
            onClose();
          }
        }}
      >
        <DialogSurface style={{ maxWidth: 620 }}>
          <DialogBody>
            <DialogTitle>
              {t.commentsTitle}
              {todoTitle ? ` — ${todoTitle}` : ""}
            </DialogTitle>
            <DialogContent>
              <div className="glint-comments">
                {isLoading ? (
                  <div className="glint-center">
                    <Spinner size="small" label={t.commentsLoading} />
                  </div>
                ) : comments.length === 0 ? (
                  <p className="glint-muted">{t.commentsEmpty}</p>
                ) : (
                  comments.map((comment) => (
                    <article key={comment.id} className="glint-comment">
                      <Avatar
                        size={24}
                        name={comment.displayName || comment.username}
                        image={
                          comment.avatarUrl
                            ? { src: comment.avatarUrl }
                            : undefined
                        }
                      />
                      <div className="glint-comment-body">
                        <div className="glint-comment-head">
                          <span className="glint-comment-author">
                            {comment.displayName || comment.username}
                          </span>
                          <Caption1 className="glint-muted">
                            @{comment.username} ·{" "}
                            {new Date(comment.createdAt).toLocaleString()}
                          </Caption1>
                        </div>
                        <p className="glint-comment-text">{comment.body}</p>
                      </div>
                      {canDelete(comment) && (
                        <Button
                          appearance="transparent"
                          size="small"
                          icon={<DeleteRegular />}
                          aria-label={t.delete}
                          onClick={() => {
                            void (async () => {
                              const ok = await confirm({
                                title: t.delete,
                                body: t.confirmDeleteComment,
                                confirmLabel: t.delete,
                              });
                              if (ok) remove.mutate(comment.id);
                            })();
                          }}
                        />
                      )}
                    </article>
                  ))
                )}
              </div>

              <Divider className="glint-divider" />

              <div className="glint-comment-input">
                <Textarea
                  className="glint-textarea"
                  resize="vertical"
                  rows={3}
                  placeholder={t.commentsPlaceholder}
                  value={draft}
                  onChange={(_, info) => setDraft(info.value)}
                  onKeyDown={(event) => {
                    if (event.nativeEvent.isComposing) return;
                    if (
                      event.key === "Enter" &&
                      (event.ctrlKey || event.metaKey)
                    ) {
                      event.preventDefault();
                      if (draft.trim()) add.mutate(draft.trim());
                    }
                  }}
                />
                <Button
                  appearance="primary"
                  icon={<SendRegular />}
                  disabled={!draft.trim() || add.isPending}
                  onClick={() => {
                    if (draft.trim()) add.mutate(draft.trim());
                  }}
                >
                  {t.add}
                </Button>
              </div>
              <p className="glint-hint">{t.commentSendHint}</p>
            </DialogContent>
            <DialogActions>
              <Button appearance="secondary" onClick={onClose}>
                {t.close}
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
      {confirmDialog}
    </>
  );
}
