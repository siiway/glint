# Interface

Glint is keyboard-first: most of the work — moving, finishing, renaming,
filing — happens without reaching for the mouse. The same conventions apply
everywhere, from the todo list to the command palette.

---

## Layout

A workspace opens with three regions:

- **Sidebar**: the workspace switcher groups personal and team spaces. Assigned to me comes first, then a divider, then New list, Import list and the scrolling lists. Keyboard shortcuts and Settings stay above your account. Drag the edge or focus it and press `←` `→` to resize. At 960px and below the sidebar becomes a drawer.
- **Page** — the list you are in, or the settings section you opened.
- **Account menu** — theme (system / light / dark) and language, in the popover
  at the bottom of the sidebar.

Every workspace and list has its own URL (`/space/…/set/…`), so reloading,
bookmarking and the browser's back button all keep your place.

---

## Theme and appearance

Each workspace can set a name, a logo and an accent colour in
**Settings → Branding**; the accent drives buttons, links, focus rings and
selected states. The light/dark choice is yours, follows the OS setting by
default, and applies before the first paint, so there is no flash.

---

## Search

Click Search or press `Ctrl+K` / `⌘K` to filter lists in this workspace by
name. The same palette also lists a few actions — switch workspace, open
settings, and open this shortcut sheet — in their own group. It does not
search todos. Use `↑` `↓` to select and `Enter` to open.

---

## Keyboard

| Key             | Action                    |
| --------------- | ------------------------- |
| `j` / `↑`       | Previous todo             |
| `k` / `↓`       | Next todo                 |
| `g` `g` / `G`   | First / last todo         |
| `←` / `→`       | Collapse / expand         |
| `x`             | Toggle completion         |
| `e`             | Rename                    |
| `o`             | New todo below            |
| `Enter`         | New sub-todo              |
| `a`             | Assign                    |
| `c`             | Comments                  |
| `m`             | Move to another list      |
| `d` `d`         | Delete (confirms first)   |
| `Space`         | Select                    |
| `h` / `l`       | Previous / next list      |
| `Ctrl+K` / `⌘K` | Search lists and actions  |
| `?`             | Shortcut sheet            |
| `Esc`           | Clear selection and focus |

Single-key bindings can be turned off in **Settings → Preferences**; `Ctrl+K`
and `?` keep working. Inside a text field the list keys never fire, and
`Enter` submits while `Esc` cancels.

---

## Lists

List counts, assignees and comment counts sit at the right edge. Hover over the row to slide them left and reveal its actions. On touchscreens, tap the three dots to open the menu.
The set of quick actions is yours: **Settings → Quick actions** chooses which
ones show, per person and per workspace, with the site's defaults as the last
fallback.

A todo's row menu opens the same way from right-click, `Shift+F10` or the menu key, and its `...` button. It holds the quick actions plus **Expand all** and **Collapse all**; inside the inline title editor the browser's own menu is used.

A set's own menu (right-click the set, `Shift+F10`/menu key, or its `...` button) holds Rename, Options, Share links, Import and Delete. Import into the current list keeps format and insertion position independent. Export from the current list keeps the selected format. On HTTP, copying uses a browser fallback when available.

Drag a todo onto a set in the sidebar to move it there. While hovering, two hints appear side by side: drop on the **left half** to insert at the top of that list, or the **right half** to insert at the bottom.

Selecting several todos (`Shift+click`, `Space`, or the selection bar's
**select all**) shows the bulk bar: complete, reopen, delete. Bulk actions go
out as one request, so fifty todos cost the same as one.

---

## Realtime

Changes by teammates arrive live. The transport is a WebSocket with a
server-sent-events fallback; **Settings → Preferences** can pin either, or turn
live sync off entirely and use the refresh button.

---

## Settings

Personal workspaces omit team IDs, member list creation rules and permission settings. The workspace switcher uses your profile picture for your personal workspace and each team's avatar for its workspace.

When completion sounds are enabled, Glint preloads the audio after the page loads. Completing several todos in one batch plays it once.

Settings has its own section list on the left, each section its own URL:

| Section       | What lives there                                                                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Preferences   | Keyboard bindings on/off, status detail, favicon behaviour, completion sound (default `https://ghsrc.wyf9.top/dl/todo-ding.mp3`), realtime transport |
| Quick actions | The per-person and per-workspace quick-action rows                                                                                                   |
| Branding      | Name, logo, accent colour, default list name, team id                                                                                                |
| Permissions   | The role/permission matrix, global or per list                                                                                                       |
| Share links   | Every share link in the workspace, with copy and delete                                                                                              |
| App config    | Prism OAuth, access control, session and cache lifetimes, welcome message                                                                            |

Anything that edits a draft shows **Discard** and **Save changes** at the card's
foot, and a small toast at the top of the page confirms the save.
