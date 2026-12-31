# Interface

Glint is keyboard-first: most of the work — moving, finishing, renaming,
filing — happens without reaching for the mouse. The same conventions apply
everywhere, from the todo list to the command palette.

---

## Layout

A workspace opens with three regions:

- **Sidebar**: the workspace switcher groups personal and team spaces. New list, Import list and the scrolling lists come first. Keyboard shortcuts and Settings stay above your account. Drag the edge or focus it and press `←` `→` to resize. At 960px and below the sidebar becomes a drawer.
- **Page** — the list you are in, or the settings section you opened.
- **Account menu** — theme (system / light / dark) and language, in the popover
  at the bottom of the sidebar.

Every workspace and list has its own URL (`/space/…/set/…`), so reloading,
bookmarking and the browser's back button all keep your place.

---

## Theme and appearance

The site-wide name and logo are set in **Settings → App Config**. Each workspace sets its accent colour in
**Settings → Branding**; the accent drives buttons, links, focus rings and
selected states. The light/dark choice is yours, follows the OS setting by
default, and applies before the first paint, so there is no flash.

---

## Search

Click Search or press `Ctrl+K` / `⌘K`, or `/` outside a text field, to open the palette. It groups workspaces, lists (in the current workspace, plus lists from other workspaces when **Search lists from other workspaces** is enabled), and actions separately, and hides the current workspace and the current list from the results. A personal workspace carries a badge in the workspace list. Lists from other workspaces show as folder icon, workspace avatar, `Workspace Name / List Name` (the slash is muted). Actions include toggle light/dark theme, **Settings** and **Keyboard shortcuts**. Matching is case-insensitive and works with Chinese and English text. Use `↑` `↓` to select and `Enter` to open.

Prefix filters narrow the palette: `@` for workspaces, `#` for lists, `!` for actions. Change them in the shortcut sheet (`?`) — each is a single distinct ASCII punctuation character — or with the `search_prefixes` account setting; `{}` restores the defaults `@`, `#`, `!`.

---

## Keyboard

| Key                   | Action                        |
| --------------------- | ----------------------------- |
| `j` / `↑`             | Previous todo                 |
| `k` / `↓`             | Next todo                     |
| `g` `g` / `G`         | First / last todo             |
| `←` / `→`             | Collapse / expand             |
| `x`                   | Toggle completion             |
| `e`                   | Rename                        |
| `n`                   | Focus the top quick-add input |
| `o`                   | New todo below                |
| `Enter`               | New sub-todo                  |
| `c`                   | Comments                      |
| `m`                   | Move to another list          |
| `d`                   | Delete (confirms first)       |
| `Space`               | Select                        |
| `h` / `l`             | Previous / next list          |
| `Ctrl+K` / `⌘K` / `/` | Search lists and actions      |
| `?`                   | Shortcut sheet                |
| `Esc`                 | Clear selection and focus     |

In the shortcut sheet (`?`), click a keycap to record a different single key for a list action, and change the search prefixes (`@`, `#`, `!`). A conflict with another action or a fixed key is flagged; **Save** keeps the custom list and **Reset** restores defaults.

The arrow keys, `Ctrl+K`, `/`, `?`, `Esc` and `Shift+F10` are fixed and cannot be remapped. Single-key bindings can be turned off in **Settings → Preferences**; the fixed keys keep working. Inside a text field the list keys never fire, and `Enter` submits while `Esc` cancels.

---

## Lists

List counts and comment counts sit at the right edge. Hover over the row to slide them left and reveal its actions. On touchscreens, tap the three dots to open the menu.
The set of quick actions is yours: **Settings → Quick actions** chooses which
ones show, per person and per workspace, with the site's defaults as the last
fallback.

A todo's row menu opens the same way from right-click, `Shift+F10` or the menu key, and its `...` button. It holds the quick actions plus **Expand all** and **Collapse all**; inside the inline title editor the browser's own menu is used.

A set's own menu (right-click the set, `Shift+F10`/menu key, or its `...` button) holds Rename, Options, Share links, Import and Delete. Import into the current list keeps format and insertion position independent. Export from the current list keeps the selected format. On HTTP, copying uses a browser fallback when available.

Drag a todo onto a set in the sidebar to move it there. While hovering, two hints appear side by side: drop on the **left half** to insert at the top of that list, or the **right half** to insert at the bottom.

Selecting several todos (the multi-select button at the top right of the list,
`Ctrl`/`Cmd`+click, `Shift+click` for a range, `Space`, or the selection bar's
**select all**) shows the bulk bar: complete, reopen, delete. In selection
mode a plain click toggles the row, and `Escape` leaves selection mode. Bulk
actions go out as one request, so fifty todos cost the same as one.

---

## Realtime

Changes by teammates arrive live. The transport is a WebSocket with a
server-sent-events fallback; **Settings → Preferences** can pin either, or turn
live sync off entirely and use the refresh button.

---

## Settings

Personal workspaces omit team IDs, member list creation rules and permission settings. The workspace switcher uses your profile picture for your personal workspace and each team's avatar for its workspace.

When completion sounds are enabled, Glint preloads the audio after the page loads. Completing several todos in one batch plays it once.

**Collapse completed** (off by default) starts the Split Completed Todos sections collapsed. **Add new todos at the top** (on by default) inserts quick-added top-level todos at the top of the list instead of the bottom. **Focus after create** (on by default) keeps the cursor in the top quick-add input after creating a todo; turn it off to return focus to the new todo in the list. **Focus on open** (off by default) focuses the quick-add input whenever you switch lists. Custom shortcut keys and search prefixes are recorded in the shortcut sheet and saved in your account settings (`shortcuts`, `search_prefixes`; `{}` restores defaults).

Settings has its own section list on the left, each section its own URL:

| Section       | What lives there                                                                                                                                                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Preferences   | Keyboard bindings on/off, custom shortcuts and search prefixes, collapse completed, add new todos at the top, focus after create, focus on open, search lists from other workspaces, status detail, favicon behaviour, completion sound (default `https://ghsrc.wyf9.top/dl/todo-ding.mp3`), realtime transport |
| Quick actions | The per-person and per-workspace quick-action rows                                                                                                                                                                                                |
| Branding      | Accent colour, default list name, read-only team ID                                                                                                                                                                                               |
| Permissions   | The role/permission matrix, global or per list                                                                                                                                                                                                    |
| Share links   | Every share link in the workspace, with copy and delete                                                                                                                                                                                           |
| App config    | Prism OAuth, access control, session and cache lifetimes, welcome message, site-wide name and logo                                                                                                                                                |

Anything that edits a draft shows **Discard** and **Save changes** at the card's
foot, and a small toast at the top of the page confirms the save.
