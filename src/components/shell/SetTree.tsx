import { useState } from "react";
import {
  Button,
  Input,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
} from "@fluentui/react-components";
import {
  AddRegular,
  ArrowImportRegular,
  ArrowUpRegular,
  ArrowDownRegular,
  DeleteRegular,
  FolderRegular,
  MailRegular,
  MoreHorizontalRegular,
  RenameRegular,
  SettingsRegular,
} from "@fluentui/react-icons";
import { Link, useLocation } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";
import { queryKeys } from "../../lib/queryKeys";
import { setErrorText } from "../../lib/setError";
import { getDraggedTodo, TODO_DND_MIME } from "../../lib/todoDrag";
import { useNotify } from "../../lib/toast";
import { useContextMenu } from "../../hooks/useContextMenu";
import type { TodoSet } from "../../types";
import { CreateSetDialog } from "../dialogs/CreateSetDialog";
import { SetTransferDialog } from "../dialogs/SetTransferDialog";
import { ImportSetDialog } from "../dialogs/ImportSetDialog";
import { ManageLinksDialog } from "../dialogs/ManageLinksDialog";
import { SetSettingsDialog } from "../dialogs/SetSettingsDialog";
import { useConfirm } from "@siiway/ui-react";

type DropHint = { setId: string; half: "top" | "bottom" } | null;

function insertPosition(event: React.DragEvent<HTMLElement>) {
  const { left, width } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left + width / 2 ? "top" : "bottom";
}

export function SetTree({
  spaceId,
  sets,
  selectedSetId,
  onOpenSet,
}: {
  spaceId: string;
  sets: TodoSet[];
  selectedSetId: string;
  onOpenSet: (setId: string) => void;
}) {
  const { t } = useI18n();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const { confirm, confirmDialog } = useConfirm();
  const location = useLocation();

  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importTargetSet, setImportTargetSet] = useState<string | null>(null);
  const [settingsSetId, setSettingsSetId] = useState<string | null>(null);
  const [linksSetId, setLinksSetId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropHint, setDropHint] = useState<DropHint>(null);
  const {
    active: menuAnchor,
    setActive: setMenuAnchor,
    menuId,
    list: menuList,
    invoke: invokeMenu,
    close: closeMenu,
  } = useContextMenu<TodoSet>();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.sets(spaceId) });

  const createSet = useMutation({
    mutationFn: (name: string) => api.createSet(spaceId, name),
    onSuccess: async ({ set }) => {
      await invalidate();
      onOpenSet(set.id);
    },
  });

  const patchSet = useMutation({
    mutationFn: (body: { id: string; patch: Partial<TodoSet> }) =>
      api.patchSet(spaceId, body.id, body.patch),
    onSuccess: () => void invalidate(),
  });

  const deleteSet = useMutation({
    mutationFn: (id: string) => api.deleteSet(spaceId, id),
    onSuccess: async () => {
      await invalidate();
    },
    onError: () => notify.error(t.deleteFailed),
  });

  const reorderSets = useMutation({
    mutationFn: (items: { id: string; sortOrder: number }[]) =>
      api.reorderSets(spaceId, items),
    onSuccess: () => void invalidate(),
    onError: () => notify.error(t.saveFailed),
  });

  const moveTodo = useMutation({
    mutationFn: (body: {
      todoId: string;
      targetSetId: string;
      insertAt: "top" | "bottom";
    }) =>
      api.moveTodo(spaceId, body.todoId, {
        targetSetId: body.targetSetId,
        insertAt: body.insertAt,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["todos", spaceId] });
      void invalidate();
    },
    onError: () => notify.error(t.moveFailedGeneric),
  });

  const settingsSet = settingsSetId
    ? (sets.find((set) => set.id === settingsSetId) ?? null)
    : null;
  const linksSet = linksSetId
    ? (sets.find((set) => set.id === linksSetId) ?? null)
    : null;

  const assignedActive =
    location.pathname === `/space/${encodeURIComponent(spaceId)}/assigned`;

  const handleDrop = (targetIndex: number) => {
    setDropHint(null);
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    const next = [...sets];
    const [moved] = next.splice(dragIndex, 1);
    if (!moved) return;
    next.splice(targetIndex, 0, moved);
    void reorderSets.mutateAsync(
      next.map((set, index) => ({ id: set.id, sortOrder: index + 1 })),
    );
    setDragIndex(null);
  };

  const startRename = (set: TodoSet) => {
    setRenamingId(set.id);
    setRenameValue(set.name);
  };

  const removeSet = async (set: TodoSet) => {
    const ok = await confirm({
      title: t.delete,
      body: t.confirmDeleteSet,
      confirmLabel: t.delete,
    });
    if (!ok) return;
    await deleteSet.mutateAsync(set.id).catch(() => undefined);
    requestAnimationFrame(() =>
      menuList.current?.focus({ preventScroll: true }),
    );
  };

  const openActions = (set: TodoSet) => (
    <>
      <MenuItem icon={<RenameRegular />} onClick={() => startRename(set)}>
        {t.rename}
      </MenuItem>
      <MenuItem
        icon={<SettingsRegular />}
        onClick={() => setSettingsSetId(set.id)}
      >
        {t.sidebarSetSettings}
      </MenuItem>
      <MenuItem icon={<FolderRegular />} onClick={() => setLinksSetId(set.id)}>
        {t.shareManageLinks}
      </MenuItem>
      <MenuItem
        icon={<ArrowImportRegular />}
        onClick={() => setImportTargetSet(set.id)}
      >
        {t.todoImport}
      </MenuItem>
      <MenuItem icon={<DeleteRegular />} onClick={() => void removeSet(set)}>
        {t.delete}
      </MenuItem>
    </>
  );

  return (
    <div className="glint-set-tree glint-nav-sets">
      <div className="glint-nav-pinned">
        <Link
          to={`/space/${encodeURIComponent(spaceId)}/assigned`}
          className={`glint-nav-item${assignedActive ? " is-active" : ""}`}
        >
          <MailRegular className="glint-nav-item-icon" />
          <span className="glint-nav-item-text">{t.assignedToMe}</span>
        </Link>
      </div>

      <div className="glint-nav-sets-actions">
        <Button
          appearance="subtle"
          size="small"
          icon={<AddRegular />}
          onClick={() => setCreateOpen(true)}
        >
          {t.sidebarNewSet}
        </Button>
        <Button
          appearance="subtle"
          size="small"
          icon={<ArrowImportRegular />}
          onClick={() => setImportOpen(true)}
        >
          {t.sidebarImportSet}
        </Button>
      </div>

      <div
        className="glint-nav-sets-scroll"
        role="list"
        ref={menuList}
        tabIndex={-1}
        onScroll={closeMenu}
      >
        {sets.map((set, index) => {
          const active = set.id === selectedSetId;
          const hint = dropHint?.setId === set.id ? dropHint.half : null;
          const pending = set.pending ?? 0;
          const open = menuAnchor?.row.id === set.id;
          return (
            <div
              key={set.id}
              role="listitem"
              tabIndex={0}
              aria-label={set.name}
              aria-haspopup="menu"
              aria-expanded={open}
              aria-controls={open ? menuId : undefined}
              className={[
                "glint-set",
                active && "is-active",
                open && "is-menu-open",
                dragIndex === index && "is-dragging",
                hint && "is-drop-target",
              ]
                .filter(Boolean)
                .join(" ")}
              draggable={renamingId !== set.id}
              onDragStart={() => {
                closeMenu();
                setDragIndex(index);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDropHint(null);
              }}
              onDragOver={(event) => {
                const todoId = getDraggedTodo();
                event.preventDefault();
                if (todoId) {
                  const half = insertPosition(event);
                  if (hint !== half) setDropHint({ setId: set.id, half });
                } else {
                  event.dataTransfer.dropEffect = "move";
                }
              }}
              onDragLeave={(event) => {
                const next = event.relatedTarget as Node | null;
                if (next && event.currentTarget.contains(next)) return;
                setDropHint((prev) => (prev?.setId === set.id ? null : prev));
              }}
              onDrop={(event) => {
                event.preventDefault();
                event.stopPropagation();
                const todoId =
                  getDraggedTodo() ??
                  event.dataTransfer.getData(TODO_DND_MIME) ??
                  null;
                if (todoId) {
                  const half = insertPosition(event);
                  setDropHint(null);
                  void moveTodo.mutateAsync({
                    todoId,
                    targetSetId: set.id,
                    insertAt: half,
                  });
                  return;
                }
                handleDrop(index);
              }}
              onContextMenu={(event) => void invokeMenu(event, set)}
              onKeyDown={(event) => {
                if (event.target === event.currentTarget) {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onOpenSet(set.id);
                    return;
                  }
                  if (event.key === "F2") {
                    event.preventDefault();
                    startRename(set);
                    return;
                  }
                }
                invokeMenu(event, set);
              }}
              onClick={(event) => {
                if (renamingId === set.id) return;
                if (
                  (event.target as Element).closest(
                    "input,a,button,[data-native]",
                  )
                )
                  return;
                onOpenSet(set.id);
              }}
              onDoubleClick={(event) => {
                if ((event.target as Element).closest("input,a,button")) return;
                startRename(set);
              }}
            >
              <FolderRegular className="glint-set-icon" />
              {renamingId === set.id ? (
                <Input
                  className="glint-input glint-set-rename"
                  value={renameValue}
                  autoFocus
                  onChange={(_, data) => setRenameValue(data.value)}
                  onClick={(event) => event.stopPropagation()}
                  onBlur={() => {
                    if (renameValue.trim() && renameValue.trim() !== set.name) {
                      void patchSet
                        .mutateAsync({
                          id: set.id,
                          patch: { name: renameValue.trim() },
                        })
                        .catch((error) => notify.error(setErrorText(error, t)));
                    }
                    setRenamingId(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.currentTarget.blur();
                    } else if (event.key === "Escape") {
                      setRenamingId(null);
                    }
                  }}
                />
              ) : (
                <span className="glint-set-name">{set.name}</span>
              )}

              <div className="glint-set-trailing">
                {pending > 0 && renamingId !== set.id && (
                  <span className="glint-set-count">{pending}</span>
                )}

                <div className="glint-set-controls">
                  <div className="glint-set-controls-inner">
                    <Button
                      appearance="transparent"
                      size="small"
                      className="glint-set-more"
                      icon={<MoreHorizontalRegular />}
                      aria-label={set.name}
                      aria-haspopup="menu"
                      aria-expanded={open}
                      aria-controls={open ? menuId : undefined}
                      disabled={renamingId === set.id}
                      onClick={(event) => {
                        event.stopPropagation();
                        const origin = event.currentTarget;
                        setMenuAnchor({ row: set, origin, target: origin });
                      }}
                    />
                  </div>
                </div>
              </div>

              {hint && (
                <span className="glint-set-drop" aria-hidden>
                  <span className={hint === "top" ? "is-active" : undefined}>
                    <ArrowUpRegular /> {t.transferInsertTop}
                  </span>
                  <span className={hint === "bottom" ? "is-active" : undefined}>
                    <ArrowDownRegular /> {t.transferInsertBottom}
                  </span>
                </span>
              )}
            </div>
          );
        })}
      </div>

      {menuAnchor && (
        <Menu
          key={menuAnchor.row.id}
          open
          closeOnScroll
          positioning={{
            target: menuAnchor.target,
            position: "below",
            align: "start",
          }}
          onOpenChange={(_, data) => {
            if (!data.open) closeMenu();
          }}
        >
          <MenuPopover style={{ boxShadow: "var(--shadow16)" }}>
            <MenuList id={menuId} aria-label={menuAnchor.row.name}>
              {openActions(menuAnchor.row)}
            </MenuList>
          </MenuPopover>
        </Menu>
      )}

      <CreateSetDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={async (name) => {
          await createSet.mutateAsync(name);
          setCreateOpen(false);
        }}
      />

      <ImportSetDialog
        open={importOpen}
        onClose={() => {
          setImportOpen(false);
          setImportTargetSet(null);
        }}
        teamId={spaceId}
        sets={sets}
        onImported={(set) => {
          void invalidate();
          onOpenSet(set.id);
        }}
      />

      {importTargetSet && (
        <SetTransferDialog
          open
          mode="import"
          teamId={spaceId}
          setId={importTargetSet}
          onClose={() => setImportTargetSet(null)}
          onImported={() => {
            void invalidate();
            void queryClient.invalidateQueries({
              queryKey: queryKeys.todos(spaceId, importTargetSet),
            });
          }}
        />
      )}
      {settingsSet && (
        <SetSettingsDialog
          open
          set={settingsSet}
          defaultTimezone="UTC"
          canEdit
          onClose={() => setSettingsSetId(null)}
          onUpdate={(patch) =>
            patchSet.mutate(
              { id: settingsSet.id, patch },
              { onError: (error) => notify.error(setErrorText(error, t)) },
            )
          }
        />
      )}

      {linksSet && (
        <ManageLinksDialog
          open
          onClose={() => setLinksSetId(null)}
          teamId={spaceId}
          setId={linksSet.id}
          setName={linksSet.name}
          canManage
        />
      )}

      {confirmDialog}
    </div>
  );
}
