# Configuration

All Glint configuration lives in Cloudflare KV and is managed through the web UI or environment variables. There is no `.env` file — the init wizard writes values directly into KV on first run, and subsequent changes go through the Settings page.

---

## Local development

After applying local D1 migrations, run `DEV_BYPASS=true bun run dev --host 127.0.0.1` to open a local personal workspace without Prism or the setup wizard. Use loopback only. Restart without the variable to restore normal login. Preview and production builds ignore this switch.

## App Config

Configured during the initialization wizard or in **Settings → App Config** (owners of the `owner_team_id` team(s) only after setup).

| Key                      | Description                                                                                                                                                                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `prism_base_url`         | Base URL of your Prism instance, e.g. `https://id.example.com`. No trailing slash.                                                                                                                                                                         |
| `prism_client_id`        | OAuth Client ID from your Prism app registration.                                                                                                                                                                                                          |
| `prism_client_secret`    | OAuth client secret. Only required for confidential clients. Leave empty when using PKCE.                                                                                                                                                                  |
| `prism_redirect_uri`     | The callback URL registered in your Prism app, e.g. `https://glint.example.com/callback`. Must match exactly.                                                                                                                                              |
| `use_pkce`               | `true` for public (PKCE) clients; `false` for confidential (secret-based) clients.                                                                                                                                                                         |
| `site_name`              | Site-wide display name shown in the sidebar header, browser tab title, and login page. Default: `"Glint"`.                                                                                                                                                 |
| `site_logo_url`          | Site-wide logo URL. Must be publicly accessible.                                                                                                                                                                                                           |
| `allowed_team_id`        | Login admission only: restrict sign-in to members of the specified Prism team(s). Independent of `owner_team_id`. Leave empty to allow any authenticated Prism user.                                                                                       |
| `owner_team_id`          | The only source of global administration: owners of these Prism team(s) can view/change the app config and register permissions. Required during initialization; supports multiple team IDs. Empty on an existing instance disables global administration. |
| `session_ttl`            | Session lifetime in seconds. `0` lets Glint derive the lifetime from the Prism access-token expiry.                                                                                                                                                        |
| `welcome_message`        | Message shown once to every user right after they sign in (in a dialog). Leave empty to disable.                                                                                                                                                           |
| `action_bar_defaults`    | Array of action keys shown in the per-todo quick-action bar for all users by default. See [Action Bar](#action-bar-defaults) below.                                                                                                                        |
| `user_profile_cache_ttl` | How long (in seconds) resolved user names/avatars are cached in KV. `0` disables caching. Default: `86400` (1 day).                                                                                                                                        |

All values are stored under the KV key `config:app` as a JSON object.

::: warning
`prism_client_secret` is stored in KV, not as an environment variable. Make sure your KV namespace is not publicly readable. In Cloudflare's security model, KV bindings are only accessible to your Worker — they are never exposed via any public API.
:::

### PKCE vs Confidential Client

|                       | PKCE (Public)            | Confidential                             |
| --------------------- | ------------------------ | ---------------------------------------- |
| `use_pkce`            | `true`                   | `false`                                  |
| `prism_client_secret` | empty                    | required                                 |
| Token exchange        | Code + PKCE verifier     | Code + client secret                     |
| Security model        | Verifier stays in Worker | Secret stays in Worker, never in browser |
| Best for              | Most deployments         | High-security private deployments        |

Both modes are equally secure when deployed on Cloudflare Workers — the PKCE verifier and the client secret are both handled server-side and never exposed to the browser.

### `allowed_team_id`

When set, Glint enforces team membership at **login time only**. Users not in the specified team(s) cannot sign in and see a "Not Authorized" page. This is independent of `owner_team_id`, which controls global administration.

⚠️ **Important:** This is an **authentication boundary**, not a visibility filter. Once a user successfully signs in, they can access **all teams they are a member of** using the workspace switcher in the sidebar — not just the allowed team. `allowed_team_id` only controls who can enter the system.

Multiple team IDs can be specified, separated by commas, semicolons, or spaces:

```
team_a, team_b, team_c
```

::: tip
`allowed_team_id` set via the **`ALLOWED_TEAM_ID` environment variable** (in `wrangler.jsonc` or the Cloudflare dashboard) takes precedence over the KV-stored value and cannot be modified from the UI. The Settings page shows a "locked" indicator when the env var is active.
:::

### `owner_team_id`

`owner_team_id` is the **only** source of global administration: only owners of the specified Prism team(s) can:

- view the app config (`GET /api/init/config`)
- change the app config (`PUT /api/init/config`)
- register cross-app permissions (`POST /api/init/register-permissions`)

It no longer falls back to `allowed_team_id`. It is **required during initialization**, and multiple team IDs can be specified, separated by commas, semicolons, or spaces. This value is stored in KV and edited from **Settings → App Config**; there is no environment-variable override.

On an existing instance where `owner_team_id` is empty, global administration is disabled — nobody can view or change the app config until an administrator manually sets `owner_team_id` in the KV `config:app` object.

::: warning
`owner_team_id` is an **administration boundary**, not a login boundary. Login admission is controlled independently by `allowed_team_id`.
:::

---

## Team Settings

Per-workspace behaviour and appearance, configurable in **Settings → Branding** (owner or users with `manage_settings`). `manage_settings` manages workspace settings only — it does not grant global app config access. The workspace's team ID is shown read-only.

| Key                        | Description                                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `accent_color`             | Accent colour as `#rgb`, `#rrggbb` (or with alpha), driving buttons, links, focus rings and selected states. Leave empty for the default blue.   |
| `default_set_name`         | Name given to the auto-created set when a team is first accessed. Default: `"Not Grouped"`.                                                      |
| `allow_member_create_sets` | When `true`, members can create sets without the `manage_sets` permission. Default: `false`.                                                     |
| `default_timezone`         | IANA timezone (e.g. `UTC`, `Asia/Shanghai`) used by set [auto-renew](./sets#auto-renew) when a set has no timezone of its own. Default: `"UTC"`. |

The site-wide `site_name` and `site_logo_url` live in App Config (`config:app`), not in team settings. Before the old branding is migrated, Glint reads the legacy values only from the first team listed in the old `allowed_team_id`; these legacy values can no longer be changed through the team settings API (patching them returns 403).

Team settings are stored under the KV key `team_settings:{teamId}`.

---

## Action Bar Defaults

The `action_bar_defaults` field in App Config sets which quick-action buttons appear on each todo row for all users by default. It is configurable in **Settings → App Config** (owners of the `owner_team_id` team(s) only).

Valid action keys:

| Key           | Action                                            |
| ------------- | ------------------------------------------------- |
| `add_before`  | Insert a new todo above this one                  |
| `add_after`   | Insert a new todo below this one                  |
| `add_subtodo` | Add a nested sub-todo                             |
| `edit`        | Edit the todo title                               |
| `complete`    | Toggle completion                                 |
| `assign_self` | Assign / unassign the todo to yourself            |
| `assign`      | Open the assignee picker (assign to team members) |
| `comment`     | Open the comments panel                           |
| `move`        | Move the todo to another list                     |
| `delete`      | Delete the todo                                   |

Built-in site default (used when not configured): `["add_after", "edit", "complete", "delete"]`.

Users can override the site default with their own preference (stored in `localStorage`). Workspace owners can set a workspace-level default that applies to all team members. The priority chain is: **user preference → workspace default → site default**.

---

## Cloudflare Bindings

Your `wrangler.jsonc` must declare three bindings:

### D1 Database (`DB`)

Stores all persistent data: todos, sets, comments, and permission overrides.

```jsonc
{
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "glint-db",
      "database_id": "YOUR_DATABASE_ID",
    },
  ],
}
```

The schema is managed via numbered migration files in `migrations/`. Run them with:

```bash
# Local
wrangler d1 migrations apply glint-db --local

# Production
wrangler d1 migrations apply glint-db
```

Migrations use `CREATE TABLE IF NOT EXISTS` and are idempotent — re-running is safe.

### KV Namespace (`KV`)

Used for sessions, configuration, team settings, and user-teams caching.

```jsonc
{
  "kv_namespaces": [
    {
      "binding": "KV",
      "id": "YOUR_KV_ID",
      "preview_id": "YOUR_KV_PREVIEW_ID",
    },
  ],
}
```

`preview_id` is required for `wrangler dev` (local development). Create one with:

```bash
wrangler kv namespace create KV --preview
```

### Durable Object (`TODO_SYNC`)

Powers realtime WebSocket sync. No manual creation is needed — Cloudflare provisions the namespace automatically on first deploy.

```jsonc
{
  "durable_objects": {
    "bindings": [{ "name": "TODO_SYNC", "class_name": "TodoSync" }],
  },
  "migrations": [{ "tag": "v1", "new_classes": ["TodoSync"] }],
}
```

The `migrations` array registers the class with Cloudflare's migration system. This only needs to be present once; subsequent deploys detect that the class is already registered and skip re-provisioning.

::: tip
Durable Objects require a Workers **Paid plan**. On the free tier the binding will fail to resolve and realtime sync will be unavailable. All other functionality is unaffected.
:::

See [Realtime Sync](./realtime) for full details on how the WebSocket layer works.

---

## Scheduled Jobs (Cron)

Glint registers a Cloudflare Cron Trigger that runs every 15 minutes:

```jsonc
{
  "triggers": {
    "crons": ["*/15 * * * *"],
  },
}
```

On each run the worker:

1. **Processes set auto-renew** — resets completed todos to incomplete for any set whose renew time has passed for the current local day. See [Auto-Renew](./sets#auto-renew).
2. **Refreshes the site service token** — keeps the long-lived Prism service token used for cross-app profile resolution fresh.

No additional setup is required; Cloudflare invokes the schedule automatically once the worker is deployed.

---

## KV Key Reference

| Key pattern              | Contents                                              | TTL                                      |
| ------------------------ | ----------------------------------------------------- | ---------------------------------------- |
| `init:configured`        | `"1"` once setup is complete                          | None (permanent)                         |
| `config:app`             | JSON object with all app config fields                | None (permanent)                         |
| `team_settings:{teamId}` | JSON object with branding/settings                    | None (permanent)                         |
| `session:{sessionId}`    | JSON session data including access token              | Set to token expiry                      |
| `user-teams:{userId}`    | JSON array of `TeamInfo` objects                      | 10 minutes                               |
| `user_profile:{userId}`  | Cached display name / username / avatar from Prism    | `user_profile_cache_ttl` (default 1 day) |
| `user_settings:{userId}` | JSON of personal preferences                          | None (permanent)                         |
| `site:service_token`     | Long-lived Prism service token for profile resolution | Refreshed by cron                        |

The `user-teams` cache is populated at login and used by cross-app middleware to resolve team membership without a live Prism API call. It expires after 10 minutes; if absent, the middleware falls back to a live lookup.

---

## Environment Variables

Only one optional environment variable exists:

| Variable          | Purpose                                                                         |
| ----------------- | ------------------------------------------------------------------------------- |
| `ALLOWED_TEAM_ID` | Overrides `config:app.allowed_team_id`. Cannot be changed from the UI when set. |

Set it in `wrangler.jsonc`:

```jsonc
{
  "vars": {
    "ALLOWED_TEAM_ID": "your-prism-team-uuid",
  },
}
```

Or in the Cloudflare dashboard under **Workers → Your Worker → Settings → Variables**.

---

## Resetting Configuration

To wipe the init state and re-run the wizard (local development):

```bash
wrangler kv key delete --local --binding KV "init:configured"
```

This lets you re-run `POST /api/init/setup`. Tables are recreated with `IF NOT EXISTS`, so existing data is preserved.

To reset on production, delete `init:configured` from your production KV namespace:

```bash
wrangler kv key delete --binding KV "init:configured"
```

::: warning
Re-initializing in production does not wipe your database. It only allows the config to be overwritten. Todos, sets, and comments remain intact.
:::
