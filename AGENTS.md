# AGENTS

## Package Manager

Use Bun for all package and script commands in this repository.

- Install deps: `bun install`
- Run scripts: `bun run <script>`
- Generate Cloudflare worker types: `bun run cf-typegen`
- Add deps: `bun add <package>`
- Add dev deps: `bun add -d <package>`

Avoid npm, pnpm, and yarn unless the user explicitly asks for them.

## Design system

The look comes from `@siiway/ui-react` (the `UiProvider`, `AppShell`,
`SideNav`, `PageHeader`, `SettingsCard`, `CommandPalette`, …) and its tokens in
`@siiway/ui-core`. Do not add a second theme, a second provider, or a component
that duplicates one the library already ships — check
`node_modules/@siiway/ui-react/dist/index.d.ts` first.

- Borders are hairlines (`colorNeutralStroke1` for containers,
  `colorNeutralStroke2` for rows and floating surfaces), never 2px.
- Only floating surfaces carry a shadow. Cards and lists are flat.
- Icon-only buttons need an `aria-label`; Fluent's `Tooltip` with
  `relationship="label"` counts.
- `src/index.css` holds only what the library can't express: the sidebar, todo
  row, settings and dialog internals, all through the Fluent CSS variables.

## Data

Everything goes through `src/lib/client.ts`'s `api` object — no bare `fetch`
in components (the shared-link page is the one exception, it talks to a
different, token-scoped API). Reads and writes are TanStack Query hooks in
`src/hooks/`; optimistic writes roll back from the `previous` snapshot in
`onError` and invalidate on `onSettled`.

Server errors are `{ error: "<code>", params? }`; the client turns them into
`ApiError` and compares `code`.

## Keyboard

The list's key handling is a pure reducer (`src/utils/listKeys.ts`) with tests.
Add a key there, then wire the action in `TodoSetPage` — never read keys in a
component's own handler unless the text field owns them. Every shortcut must
also appear in `src/components/todo/KeyboardHelp.tsx` and in
`docs/guide/interface.md` + `docs/zh/guide/interface.md`.

## Todo actions

A per-todo action (e.g. edit, complete, assign, move, delete) is surfaced in
**three** places that must always be updated together:

1. **Right-click / context** — the row's menu in
   `src/components/todo/TodoRow.tsx` (`ALL_MENU_ITEMS`).
2. **Three-dot (`...`) menu** — the same `ALL_MENU_ITEMS` list and its
   `onClick` routing.
3. **Action-bar quick actions & preferences** — `iconOf`/`allowed`/`labelOf` in
   `TodoRow.tsx`, the `ActionKey` list in `src/utils/actionBar.ts`, and
   `src/components/settings/ActionBarSection.tsx`.

When you add, rename, or remove a todo action, change all three in the same
edit so they stay consistent.

## Assignment model

Todos are assigned to team members via the `todo_assignees` join table (a todo
can have multiple assignees). The old single-user "claim" (`todos.claimed_by` +
`claim_todos` permission) was replaced by assignment (`assign_todos` permission,
`PUT /todos/:id/assignees`, `todo:assigned` realtime event). "Assign to me" is a
self-assign shortcut. Runtime feature detection lives in `worker/assignees.ts`
(`supportsAssignees`). The pinned "Assigned to me" sidebar entry renders
`src/components/todo/AssignedPage.tsx`; the GitHub-style picker is
`src/components/dialogs/AssigneePicker.tsx`, and `@username` in the quick-add
field assigns on create.

## Documentation

Keep the documentation up to date. Whenever you add, change, or remove an API
endpoint, configuration option, permission, or user-facing feature, update the
corresponding pages under `docs/` **in the same change**. Remember to update
both the English (`docs/`) and Chinese (`docs/zh/`) versions, and adjust the
sidebar in `docs/.vitepress/config.ts` when adding or removing pages.

## Checks

`bun run check` runs the typecheck, ESLint and the unit tests; `bun run build`
must also pass. Before finishing a change, run all three.

## Contributing

Also follow the instructions in `CONTRIBUTING.md`.
