# Team Settings API

Team-specific workspace settings. Stored in KV under `team_settings:{teamId}`. All endpoints require authentication and team membership. `manage_settings` manages workspace settings only; the site-wide `site_name` and `site_logo_url` live in App Config (`/api/init/config`) and can no longer be changed through these endpoints — a `PATCH` that includes them returns `403`. The workspace team ID is read-only.

---

## `GET /api/teams/:teamId/settings`

Fetch the current branding and configuration settings for a team.

**Auth required:** Yes — team member

**Path parameters:**

| Parameter | Description                                                           |
| --------- | --------------------------------------------------------------------- |
| `teamId`  | The Prism team UUID, or `personal:<userId>` for a personal workspace. |

**Response:**

```json
{
  "settings": {
    "accent_color": "",
    "default_set_name": "Not Grouped",
    "allow_member_create_sets": false,
    "default_timezone": "UTC"
  }
}
```

| Field                      | Type    | Description                                                                                                               |
| -------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------- |
| `accent_color`             | string  | CSS color value for the primary theme. Empty means use default.                                                           |
| `default_set_name`         | string  | Name given to the auto-created first set. Default: `"Not Grouped"`.                                                       |
| `allow_member_create_sets` | boolean | Whether members can create sets. When `true`, members bypass the `manage_sets` default restriction for set creation only. |
| `default_timezone`         | string  | IANA timezone used by set [auto-renew](./sets#auto-renew) when a set has no timezone of its own. Default: `"UTC"`.        |

Before the old per-team branding is migrated, Glint reads legacy `site_name` / `site_logo_url` only from the first team in the old `allowed_team_id`; they are not part of team settings and cannot be changed via the team settings API.

**Error responses:**

| Status | `error`          | Cause                                    |
| ------ | ---------------- | ---------------------------------------- |
| `401`  | `"Unauthorized"` | Not logged in.                           |
| `403`  | `"Forbidden"`    | Logged in but not a member of this team. |

---

## `PATCH /api/teams/:teamId/settings`

Update one or more team settings fields. Only the provided fields are updated; omitted fields are unchanged.

**Auth required:** Yes — `manage_settings` permission (or owner/co-owner)

**Path parameters:**

| Parameter | Description          |
| --------- | -------------------- |
| `teamId`  | The Prism team UUID. |

**Request body** (all fields optional):

```json
{
  "accent_color": "#0078d4",
  "default_set_name": "Inbox",
  "allow_member_create_sets": true,
  "default_timezone": "Asia/Shanghai"
}
```

**Field constraints:**

| Field                      | Constraint                                                                                         |
| -------------------------- | -------------------------------------------------------------------------------------------------- |
| `accent_color`             | Any CSS color value (`#hex`, `rgb()`, named, etc.) or empty string to reset.                       |
| `default_set_name`         | Non-empty string if provided. Affects newly created workspaces; does not rename any existing sets. |
| `allow_member_create_sets` | Boolean.                                                                                           |
| `default_timezone`         | A valid IANA timezone name (e.g. `UTC`, `Asia/Shanghai`). Used as the fallback for set auto-renew. |

**Response:**

```json
{
  "settings": {
    "accent_color": "#0078d4",
    "default_set_name": "Inbox",
    "allow_member_create_sets": true,
    "default_timezone": "Asia/Shanghai"
  }
}
```

The response always returns the full settings object after the update is applied.

**Error responses:**

| Status | `error`             | Cause                                                                                                                                             |
| ------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `401`  | `"Unauthorized"`    | Not logged in.                                                                                                                                    |
| `403`  | `"Forbidden"`       | Logged in but lacks `manage_settings` (and is not owner/co-owner), or the body includes the site-wide brand fields `site_name` / `site_logo_url`. |
| `400`  | `"Invalid request"` | Malformed JSON or invalid field value.                                                                                                            |
