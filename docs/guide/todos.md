# Todos

Todos are the core unit of content in Glint. Each todo belongs to a set, can have a nested hierarchy of sub-todos, and supports comments and multi-select bulk actions.

---

## Creating Todos

Type in the input field at the top of the todo list and press **Enter** or click **Add**. New todos are appended at the end of the list with the next available `sortOrder`. Press `n` to focus this input; after creating at the top, focus stays in the input so you can keep typing (`focus_after_create`, on by default — turn it off to return to the list on the new todo). `focus_on_open` (off by default) focuses the input whenever you switch lists.

To create a sub-todo, see [Sub-Todos](#sub-todos) below.

A todo cannot share its title with a sibling at the same level: Glint shows a duplicate-title warning and keeps what you typed in the input so you can change it.

---

## Sub-Todos

Sub-todos are nested todos attached to a parent. They support the same actions (edit, complete, delete, comment) as top-level todos.

**To create a sub-todo:**

1. Right-click the todo, press `Shift+F10` or the menu key, or click its `...` button.
2. Choose **Add sub-todo**.
3. Type the title and press **Enter**.

Sub-todos appear indented below their parent. Use the chevron icon to collapse or expand a parent's sub-todo list.

::: warning
Deleting a parent todo also deletes all of its sub-todos and their comments. This is a cascading delete and cannot be undone.
:::

Requires: `add_subtodos` permission.

---

## Completing Todos

Click the checkbox to toggle completion. Completed todos display with a strikethrough style.

- You can always toggle your **own** todos.
- Toggling **others'** todos requires the `complete_any_todo` permission.

If the set has **Split Completed Todos** enabled, completed todos move to a collapsible "Completed" section at the bottom of the list, and the Incomplete and Completed sections can each be collapsed independently. Both stay visible even when their count is 0. The **Collapse completed** preference (off by default) starts the completed section collapsed.

---

## Assignment

Assignment lets you say "this is on these people." A todo can be assigned to
**multiple** team members at once, and each assignee's avatar is shown on the
todo row.

- Use **Assign…** (action bar, or the row menu via right-click, `...` or `Shift+F10`) to open the
  assignee picker — a search box over the team's members, with a checkmark on
  everyone currently assigned. Ticking a member assigns them; unticking removes them. Everyone
  currently assigned shows a check.
- Use **Assign to me** / **Unassign me** for the one-click self-assign shortcut.
  (This replaces the old "claim" feature; existing claims were migrated to
  self-assignments.)

Assignments sync in realtime via the `todo:assigned` event, so everyone viewing
the set sees the change instantly.

Requires: `assign_todos` permission.

---

## Assigned to me

A pinned **Assigned to me** category sits at the top of the sidebar, above your
todo lists. It gathers every incomplete todo assigned to you in the current
workspace, grouped by todo list. Each list group can be collapsed or expanded
(MS To Do style); the expand/collapse state is remembered per user in the
background.

You can complete a todo directly from this view. Completing it keeps the
assignment but removes it from the list (completed todos are hidden here).

Derived apps can read the same data across **all** your workspaces through the
cross-app [`GET /api/cross-app/assigned-to-me`](../api/cross-app#get-api-cross-app-assigned-to-me)
endpoint, which partitions results by workspace.

---

## Inline Editing

1. Open the row menu (right-click, `...` or `Shift+F10`) and click **Edit**.
2. The todo title becomes an editable input field, with the browser's own right-click menu.
3. Press **Enter** to save, or **Escape** to cancel without saving.

Requires: `edit_own_todos` for your own todos, `edit_any_todo` for others'.

---

## Reordering

On desktop, grab the grip handle on the left side of any todo and drag it to a new position. The order is saved immediately to the server.

Where you drop the todo on its target decides the result:

- Drop on the **top quarter** of another todo to place it **above** that todo as a sibling.
- Drop on the **bottom quarter** to place it **below** that todo as a sibling.
- Drop on the **middle** to make it the **last sub-todo** of that todo.

A todo always keeps its entire sub-todo subtree when it is moved.

- Drag-and-drop is not available on mobile.
- Dropping a todo inside one of its own sub-todos (which would create a cycle) is prevented.
- Sibling todos cannot share the same title; a move that would collide is rejected.

Requires: `reorder_todos` permission. Changing a todo's parent also requires permission to edit it (`edit_own_todos` / `edit_any_todo`) and to add todos at the destination (`add_subtodos` under a todo, `create_todos` at the top level).

---

## Moving Between Lists

A todo (together with all of its sub-todos) can be moved from one set to another. The moved todo becomes a top-level todo in the destination set.

There are two ways to move a todo:

- **Move dialog** — open the row menu (right-click, `...` or `Shift+F10`) and choose **Move to list**. A dialog opens where you pick the destination list, then click **Insert at top** or **Insert at bottom** (or **Cancel**).
- **Drag-and-drop (desktop only)** — drag a todo onto a set in the sidebar. While hovering over a set, two hints appear side by side: drop on the **left half** to insert at the top of that list, or the **right half** to insert at the bottom.

A todo cannot be moved into a list that already has a top-level todo with the same title.

Requires: permission to edit the todo in its current set (`edit_own_todos` / `edit_any_todo`) **and** `create_todos` in the destination set.

---

## Comments

Each todo has a threaded comment section:

1. Click the **Comments** button or the comment count badge on a todo.
2. The comments dialog opens, showing all comments with author, timestamp, and body.
3. Type a new comment and click **Send** (or press **Ctrl+Enter** / **Cmd+Enter**).
4. To delete a comment, click the trash icon (visible on your own comments, or on any comment if you have `delete_any_comment`).

Requires: `comment` to post; `delete_own_comments` or `delete_any_comment` to delete.

---

## Multi-Selection

Multi-select allows bulk actions across many todos at once.

**Entering selection mode:**

- Click the multi-select button at the top right of the list, `Ctrl`/`Cmd`+click a todo, `Shift+click` for a range, or press `Space` on a focused todo.

**Selecting items:**

- In selection mode, click any todo to toggle it selected / deselected.
- **Shift+click** to range-select all todos between the last-clicked and current.
- Click **Select All** in the selection bar to select every visible todo.
- Press `Escape` to leave selection mode.

**Bulk actions (via the selection bar):**

| Action              | Description                                                  |
| ------------------- | ------------------------------------------------------------ |
| **Mark Complete**   | Sets all selected todos to completed                         |
| **Mark Incomplete** | Clears completion on all selected todos                      |
| **Delete**          | Permanently deletes all selected todos (and their sub-todos) |
| **Clear**           | Exits selection mode without changes                         |

---

## Context Menu

Right-click a todo, press `Shift+F10` or the menu key while it is focused, or click its `...` button — all three open the same menu. It lists the available actions (add before / after / sub-todo, comment, edit, assign, assign to me, complete, move, delete), plus **Expand all** and **Collapse all** for nested todos and the completed section, filtered by your permissions (actions you lack are hidden).

Inside the inline title editor the browser's own menu is left alone.

---

## Keyboard Shortcuts

The list is keyboard-first. Press `?` anywhere outside a text field for the
shortcut sheet, where clicking a keycap records a different single key for a
list action (conflicts are flagged; **Save** keeps the custom list, **Reset**
restores defaults) and the search prefixes (`@`, `#`, `!`) can be changed — one
distinct ASCII punctuation character each — and turn the single-key bindings
off in **Settings → Preferences**.

The arrow keys, `Ctrl+K`, `/`, `?`, `Esc` and `Shift+F10` are fixed and cannot be remapped.

| Key                   | Action                               |
| --------------------- | ------------------------------------ |
| `j` / `↑`             | Previous todo                        |
| `k` / `↓`             | Next todo                            |
| `g` `g` / `G`         | Focus the first / last todo          |
| `←` / `→`             | Collapse / expand a sub-todo list    |
| `x`                   | Toggle completion                    |
| `e`                   | Rename the focused todo              |
| `n`                   | Focus the top quick-add input        |
| `o`                   | Add a todo below the focused one     |
| `Enter`               | Add a sub-todo under the focused one |
| `a`                   | Assign the focused todo              |
| `c`                   | Open its comments                    |
| `m`                   | Move it to another list              |
| `d`                   | Delete it (asks first)               |
| `Space`               | Select or deselect it                |
| `h` / `l`             | Previous / next list                 |
| `Ctrl+K` / `⌘K` / `/` | Search lists and actions             |
| `?`                   | Open this shortcut sheet             |
| `Esc`                 | Clear the selection and the focus    |

Clicking a row focuses it, so the keys act on what you can see. `Shift+click`
range-selects. In a text field, `Enter` submits and `Esc` cancels, and the
list keys stay out of the way.

**Quick add** understands `@username`: typing `@ada` offers the team's members
and picking one assigns the new todo as it is created.

**Search** (`Ctrl+K`, `⌘K` or `/`, outside a text field) opens the palette:
workspaces, lists in the current workspace and actions are grouped separately,
and the current workspace and current list are hidden. Actions include
**Assign to me**, toggle light/dark theme, **Settings** and **Keyboard
shortcuts**. Matching is case-insensitive and supports Chinese and English text.
Prefixes narrow the results: `@` workspaces, `#` lists, `!` actions; change them
in the `?` shortcut sheet or with the `search_prefixes` account setting (`{}`
restores defaults). Use `↑` `↓` and `Enter`.

---

## API Reference

See [Todos API](../api/todos) for the full endpoint reference, including field-level permission checks and cascade behavior.
