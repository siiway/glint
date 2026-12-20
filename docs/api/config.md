# App Config API

App-level configuration: Prism OAuth settings, site-wide branding and access control. Stored in KV under `config:app`.

`GET /api/init/status` and `GET /api/init/branding` are public. `GET /api/init/config` and `PUT /api/init/config` always require a logged-in owner of a team in `owner_team_id` — there is no pre-initialization exception and no fallback to `allowed_team_id`. Initial configuration is saved only by `POST /api/init/setup`, whose body must include `config.owner_team_id`.

---

## `GET /api/init/status`

Check whether the app has been initialized. Used by the frontend to determine whether to show the initialization wizard.

**Auth required:** No

**Response:**

```json
{ "configured": true }
```

| Field        | Type    | Description                                                     |
| ------------ | ------- | --------------------------------------------------------------- |
| `configured` | boolean | `true` if `POST /api/init/setup` has been called at least once. |

---

## `GET /api/init/branding`

Public endpoint (no auth). Returns the site-wide name and logo URL used to render the login page before a session exists. They come from app config (`config:app`); until the old per-team branding is migrated, Glint reads the legacy values only from the first team in the old `allowed_team_id`.

**Auth required:** No

**Response:**

```json
{
  "site_name": "Glint",
  "site_logo_url": "https://example.com/logo.png"
}
```

| Field           | Type   | Description                                                                 |
| --------------- | ------ | --------------------------------------------------------------------------- |
| `site_name`     | string | Site-wide display name from app config. Falls back to `"Glint"` if not set. |
| `site_logo_url` | string | Site-wide logo URL, or empty string if no logo is configured.               |

---

## `GET /api/init/config`

Returns the current app configuration. The `prism_client_secret` field is always returned as an empty string to avoid exposing secrets over the API.

**Auth required:** Yes — logged in, and an owner of a team in `owner_team_id` (an empty `owner_team_id` on an existing instance disables global administration).

**Response:**

```json
{
  "config": {
    "prism_base_url": "https://id.siiway.com",
    "prism_client_id": "prism_xxxxx",
    "prism_client_secret": "",
    "prism_redirect_uri": "https://glint.example.com/callback",
    "use_pkce": true,
    "site_name": "Glint",
    "site_logo_url": "https://example.com/logo.png",
    "allowed_team_id": "",
    "owner_team_id": "admin-team-uuid"
  }
}
```

| Field                 | Type    | Description                                                                                                                                                                                                                                                                                                                    |
| --------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `prism_base_url`      | string  | Base URL of the Prism OAuth instance.                                                                                                                                                                                                                                                                                          |
| `prism_client_id`     | string  | Registered OAuth client ID.                                                                                                                                                                                                                                                                                                    |
| `prism_client_secret` | string  | Always `""` — secret is never returned.                                                                                                                                                                                                                                                                                        |
| `prism_redirect_uri`  | string  | OAuth callback URI.                                                                                                                                                                                                                                                                                                            |
| `use_pkce`            | boolean | `true` for PKCE (public) clients.                                                                                                                                                                                                                                                                                              |
| `site_name`           | string  | Site-wide display name.                                                                                                                                                                                                                                                                                                        |
| `site_logo_url`       | string  | Site-wide logo URL.                                                                                                                                                                                                                                                                                                            |
| `allowed_team_id`     | string  | Login admission only: restricts sign-in to members of these teams. Independent of `owner_team_id`. If locked via env var, the value is shown but cannot be changed from the UI.                                                                                                                                                |
| `owner_team_id`       | string  | The only source of global administration: owners of these teams can view/change the app config and register permissions. Required during initialization; supports multiple team IDs separated by comma, semicolon, or spaces. Empty on an existing instance disables global administration (no fallback to `allowed_team_id`). |

---

## `PUT /api/init/config`

Update the app configuration. Always requires a logged-in owner of a team in `owner_team_id`. There is no fallback to `allowed_team_id`; if `owner_team_id` is empty on an existing instance, global administration is disabled until an administrator manually sets it in KV `config:app`.

**Auth required:** Yes — logged in, and an owner of a team in `owner_team_id`

**Request body** (all fields optional — only provided fields are updated):

```json
{
  "prism_base_url": "https://id.siiway.com",
  "prism_client_id": "prism_xxxxx",
  "prism_client_secret": "your-secret",
  "prism_redirect_uri": "https://glint.example.com/callback",
  "use_pkce": false,
  "site_name": "Glint",
  "site_logo_url": "https://example.com/logo.png",
  "allowed_team_id": "team-uuid",
  "owner_team_id": "admin-team-uuid,other-admin-team"
}
```

::: tip
Send `"prism_client_secret": ""` to clear a previously stored secret (e.g. switching from confidential to PKCE mode).
:::

**Response:**

```json
{
  "config": {
    "prism_base_url": "https://id.siiway.com",
    "prism_client_id": "prism_xxxxx",
    "prism_client_secret": "",
    "prism_redirect_uri": "https://glint.example.com/callback",
    "use_pkce": false,
    "site_name": "Glint",
    "site_logo_url": "https://example.com/logo.png",
    "allowed_team_id": "team-uuid",
    "owner_team_id": "admin-team-uuid,other-admin-team"
  }
}
```

**Error responses:**

| Status | `error`          | Cause                                                     |
| ------ | ---------------- | --------------------------------------------------------- |
| `403`  | `"Forbidden"`    | Logged in, but not an owner of a team in `owner_team_id`. |
| `401`  | `"Unauthorized"` | Not logged in.                                            |

---

## `POST /api/init/setup`

One-time initialization. Creates all database tables (using `CREATE TABLE IF NOT EXISTS`) and saves the app configuration to KV. Sets `init:configured` in KV to mark setup as complete.

**Auth required:** No (call before first login)

**Request body** (required — this is the only endpoint that initializes configuration; the body must include `config.owner_team_id`):

```json
{
  "config": {
    "prism_base_url": "https://id.siiway.com",
    "prism_client_id": "prism_xxxxx",
    "prism_client_secret": "",
    "prism_redirect_uri": "https://glint.example.com/callback",
    "use_pkce": true,
    "site_name": "Glint",
    "site_logo_url": "",
    "allowed_team_id": "",
    "owner_team_id": "admin-team-uuid"
  }
}
```

**Response (200):**

```json
{ "ok": true }
```

**Error responses:**

| Status | `error`                | Cause                                                                         |
| ------ | ---------------------- | ----------------------------------------------------------------------------- |
| `400`  | `"Already configured"` | Setup has already been completed. Delete `init:configured` from KV to re-run. |

::: info
Re-running setup is safe — `CREATE TABLE IF NOT EXISTS` means no data is lost. The main effect of re-running is overwriting the stored config. See [Configuration](../guide/configuration#resetting-configuration) for how to trigger a re-run.
:::
