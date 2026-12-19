import { useCallback, type MouseEvent } from "react";
import {
  Avatar,
  Button,
  Checkbox,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuDivider,
  Tooltip,
} from "@fluentui/react-components";
import {
  AddCircleRegular,
  ArrowDownRegular,
  ArrowMoveRegular,
  ArrowUpRegular,
  CheckmarkCircleRegular,
  ChevronDownRegular,
  ChevronUpRegular,
  ChevronRightRegular,
  CommentRegular,
  DeleteRegular,
  EditRegular,
  MoreHorizontalRegular,
  PeopleRegular,
  PersonAvailableRegular,
} from "@fluentui/react-icons";
import type { useContextMenu } from "../../hooks/useContextMenu";
import { useI18n } from "../../i18n";
import type { ActionKey } from "../../utils/actionBar";
import type { Todo } from "../../types";

export type TodoRowPermissions = {
  canToggle: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canMove: boolean;
  canAssign: boolean;
  canComment: boolean;
  canAddChild: boolean;
  canAddSibling: boolean;
};

export type TodoRowProps = {
  todo: Todo;
  depth: number;
  focused: boolean;
  selected: boolean;
  selectionMode: boolean;
  hasChildren: boolean;
  expanded: boolean;
  editing: boolean;
  editTitle: string;
  actions: ActionKey[];
  permissions: TodoRowPermissions;
  isAssignedToMe: boolean;
  draggable: boolean;
  dragging: boolean;
  dropHalf: "above" | "below" | "inside" | null;
  onFocus: () => void;
  onToggleSelected: (range: boolean) => void;
  onToggleExpand: () => void;
  onToggleComplete: () => void;
  onStartEdit: () => void;
  onEditTitle: (value: string) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onAction: (key: ActionKey, todo: Todo) => void;
  onOpenAssignees: () => void;
  onOpenComments: () => void;
  menu: ReturnType<typeof useContextMenu<string>>;
  onExpandAll?: () => void;
  onCollapseAll?: () => void;
  onDragStart: (event: React.DragEvent<HTMLElement>) => void;
  onDragEnd: () => void;
  onDragOver: (event: React.DragEvent<HTMLElement>) => void;
  onDrop: (event: React.DragEvent<HTMLElement>) => void;
  onDragLeave: () => void;
};

const INTERACTIVE = "button, input, a, [data-no-focus]";

function fromControl(event: MouseEvent): boolean {
  const target = event.target as Element | null;
  return !!target?.closest(INTERACTIVE);
}

export function TodoRow(props: TodoRowProps) {
  const { t } = useI18n();

  const { todo, permissions, menu } = props;
  const anchor = menu.active?.row === todo.id ? menu.active : null;

  const className = [
    "glint-todo",
    props.focused && "is-focused",
    props.selected && "is-selected",
    todo.completed && "is-completed",
    props.dragging && "is-dragging",
    props.dropHalf && `is-drop-${props.dropHalf}`,
    anchor && "is-menu-open",
  ]
    .filter(Boolean)
    .join(" ");

  const labelOf = useCallback(
    (key: ActionKey): string => {
      switch (key) {
        case "add_before":
          return t.actionAddBefore;
        case "add_after":
          return t.actionAddAfter;
        case "add_subtodo":
          return t.actionAddSubTodo;
        case "edit":
          return t.edit;
        case "complete":
          return todo.completed ? t.actionMarkIncomplete : t.actionMarkComplete;
        case "assign_self":
          return props.isAssignedToMe
            ? t.actionUnassignSelf
            : t.actionAssignSelf;
        case "assign":
          return t.actionAssign;
        case "comment":
          return t.actionComments;
        case "move":
          return t.actionMove;
        default:
          return t.delete;
      }
    },
    [t, todo.completed, props.isAssignedToMe],
  );

  const allowed = useCallback(
    (key: ActionKey): boolean => {
      switch (key) {
        case "add_before":
        case "add_after":
          return permissions.canAddSibling;
        case "add_subtodo":
          return permissions.canAddChild;
        case "edit":
          return permissions.canEdit;
        case "complete":
          return permissions.canToggle;
        case "assign_self":
        case "assign":
          return permissions.canAssign;
        case "comment":
          return permissions.canComment;
        case "move":
          return permissions.canMove;
        default:
          return permissions.canDelete;
      }
    },
    [permissions],
  );

  const available =
    !props.editing && (ALL_MENU_ITEMS.some(allowed) || !!props.onExpandAll);
  const invoke = (
    event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>,
  ) => {
    if (available && menu.invoke(event, todo.id)) props.onFocus();
  };
  const trailingPad = props.editing
    ? 0
    : (props.actions.filter((key) => allowed(key)).length +
        (available ? 1 : 0)) *
        24 +
      (available || props.actions.some((key) => allowed(key)) ? 6 : 0);
  return (
    <>
      <div
        className={className}
        style={{ paddingLeft: `${props.depth * 22 + 4}px` }}
        role="listitem"
        tabIndex={0}
        aria-haspopup={available ? "menu" : undefined}
        aria-expanded={available ? !!anchor : undefined}
        aria-controls={anchor ? menu.menuId : undefined}
        aria-label={todo.title}
        data-todo-id={todo.id}
        data-focused={props.focused ? "true" : undefined}
        onFocus={(event) => {
          if (event.target === event.currentTarget) props.onFocus();
        }}
        onMouseDown={(event) => {
          if (!fromControl(event)) props.onFocus();
        }}
        onClick={(event) => {
          if (fromControl(event)) return;
          if (
            props.selectionMode ||
            event.shiftKey ||
            event.ctrlKey ||
            event.metaKey
          )
            props.onToggleSelected(event.shiftKey);
        }}
        onDoubleClick={(event) => {
          if (fromControl(event)) return;
          if (!props.selectionMode && permissions.canEdit) props.onStartEdit();
        }}
        onContextMenu={invoke}
        onKeyDown={invoke}
        draggable={props.draggable && !props.editing}
        onDragStart={(event) => {
          menu.close();
          props.onDragStart(event);
        }}
        onDragEnd={props.onDragEnd}
        onDragOver={props.onDragOver}
        onDrop={props.onDrop}
        onDragLeave={props.onDragLeave}
      >
        <div className="glint-todo-main">
          {props.hasChildren ? (
            <Button
              appearance="transparent"
              size="small"
              className="glint-icon-button"
              icon={
                props.expanded ? (
                  <ChevronDownRegular />
                ) : (
                  <ChevronRightRegular />
                )
              }
              aria-label={t.keyboardCollapse}
              aria-expanded={props.expanded}
              onClick={(event) => {
                event.stopPropagation();
                props.onToggleExpand();
              }}
            />
          ) : (
            <span className="glint-todo-expand-placeholder" aria-hidden />
          )}

          <Checkbox
            checked={props.selectionMode ? props.selected : todo.completed}
            disabled={!props.selectionMode && !permissions.canToggle}
            aria-label={
              props.selectionMode
                ? `${t.keyboardSelect}: ${todo.title}`
                : todo.completed
                  ? `${t.actionMarkIncomplete}: ${todo.title}`
                  : `${t.actionMarkComplete}: ${todo.title}`
            }
            onChange={(event) => {
              event.stopPropagation();
              if (props.selectionMode) props.onToggleSelected(false);
              else props.onToggleComplete();
            }}
            onClick={(event) => event.stopPropagation()}
          />

          {props.editing ? (
            <input
              className="glint-todo-edit glint-inline-input"
              value={props.editTitle}
              autoFocus
              onChange={(event) => props.onEditTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Enter") {
                  event.preventDefault();
                  props.onSaveEdit();
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  props.onCancelEdit();
                }
              }}
              onBlur={props.onSaveEdit}
              onClick={(event) => event.stopPropagation()}
            />
          ) : (
            <span className="glint-todo-title">{todo.title}</span>
          )}
        </div>

        <div
          className="glint-todo-trailing"
          style={
            {
              "--glint-todo-pad": `${trailingPad}px`,
              "--glint-todo-touch-pad": available ? "30px" : "0px",
            } as React.CSSProperties
          }
        >
          <div className="glint-todo-meta">
            {!props.editing && todo.assignees.length > 0 && (
              <button
                type="button"
                className="glint-assignees"
                data-no-focus
                aria-label={t.actionAssign}
                onClick={(event) => {
                  event.stopPropagation();
                  props.onOpenAssignees();
                }}
              >
                {todo.assignees.slice(0, 3).map((assignee) => (
                  <Avatar
                    key={assignee.userId}
                    size={20}
                    className="glint-assignee"
                    name={assignee.name || assignee.username || undefined}
                    image={
                      assignee.avatarUrl
                        ? { src: assignee.avatarUrl }
                        : undefined
                    }
                  />
                ))}
                {todo.assignees.length > 3 && (
                  <span className="glint-assignee-more">
                    +{todo.assignees.length - 3}
                  </span>
                )}
              </button>
            )}

            {!props.editing && todo.commentCount > 0 && (
              <button
                type="button"
                className="glint-comment-count"
                data-no-focus
                aria-label={`${t.actionComments} (${todo.commentCount})`}
                onClick={(event) => {
                  event.stopPropagation();
                  props.onOpenComments();
                }}
              >
                <CommentRegular />
                {todo.commentCount}
              </button>
            )}
          </div>

          <div className="glint-todo-controls">
            <div className="glint-todo-controls-inner">
              <div className="glint-todo-actions">
                {!props.editing &&
                  props.actions.map((key) =>
                    allowed(key) ? (
                      <Tooltip
                        key={key}
                        content={labelOf(key)}
                        relationship="label"
                      >
                        <Button
                          appearance="transparent"
                          size="small"
                          className="glint-icon-button"
                          icon={iconOf(key)}
                          data-no-focus
                          onClick={(event) => {
                            event.stopPropagation();
                            props.onAction(key, todo);
                          }}
                        />
                      </Tooltip>
                    ) : null,
                  )}
              </div>

              {available && (
                <Button
                  appearance="transparent"
                  size="small"
                  className="glint-icon-button glint-todo-more"
                  icon={<MoreHorizontalRegular />}
                  aria-label={`${t.actionBarTitle}: ${todo.title}`}
                  aria-haspopup="menu"
                  aria-expanded={!!anchor}
                  aria-controls={anchor ? menu.menuId : undefined}
                  onClick={invoke}
                />
              )}
            </div>
          </div>
        </div>
      </div>
      {available && anchor && (
        <Menu
          open
          closeOnScroll
          positioning={{
            target: anchor.target,
            position: "below",
            align: "start",
          }}
          onOpenChange={(_, data) => {
            if (!data.open) menu.close();
          }}
        >
          <MenuPopover>
            <MenuList
              id={menu.menuId}
              aria-label={`${t.actionBarTitle}: ${todo.title}`}
            >
              {ALL_MENU_ITEMS.filter(allowed).map((key) => (
                <MenuItem
                  key={key}
                  icon={iconOf(key)}
                  onClick={() => {
                    menu.close();
                    props.onAction(key, todo);
                  }}
                >
                  {labelOf(key)}
                </MenuItem>
              ))}
              {props.onExpandAll && (
                <>
                  {ALL_MENU_ITEMS.some(allowed) && <MenuDivider />}
                  <MenuItem
                    icon={<ChevronDownRegular />}
                    onClick={() => {
                      menu.close();
                      props.onExpandAll?.();
                    }}
                  >
                    {t.cmdExpandAll}
                  </MenuItem>
                  <MenuItem
                    icon={<ChevronUpRegular />}
                    onClick={() => {
                      menu.close();
                      props.onCollapseAll?.();
                    }}
                  >
                    {t.cmdCollapseAll}
                  </MenuItem>
                </>
              )}
            </MenuList>
          </MenuPopover>
        </Menu>
      )}
    </>
  );
}

const ALL_MENU_ITEMS: ActionKey[] = [
  "add_before",
  "add_after",
  "add_subtodo",
  "comment",
  "edit",
  "assign_self",
  "assign",
  "complete",
  "move",
  "delete",
];

function iconOf(key: ActionKey) {
  switch (key) {
    case "add_before":
      return <ArrowUpRegular />;
    case "add_after":
      return <ArrowDownRegular />;
    case "add_subtodo":
      return <AddCircleRegular />;
    case "edit":
      return <EditRegular />;
    case "complete":
      return <CheckmarkCircleRegular />;
    case "assign_self":
      return <PersonAvailableRegular />;
    case "assign":
      return <PeopleRegular />;
    case "comment":
      return <CommentRegular />;
    case "move":
      return <ArrowMoveRegular />;
    default:
      return <DeleteRegular />;
  }
}
