# User Settings API

Personal preferences stored per-user in KV under `user_settings:{userId}`. All endpoints require authentication.

---

## `GET /api/user/settings`

Fetch the current user's preferences.

**Auth required:** Yes — authenticated session

**Response:**

```json
{
  "settings": {
    "action_bar": ["add_after", "edit", "complete", "delete"],
    "realtime_transport": "auto",
    "workspace_favicon": true,
    "detailed_status": false,
    "personal_avatar_icon": true,
    "complete_sound_enabled": false,
    "complete_sound_url": "",
    "collapse_completed": false,
    "focus_after_create": true,
    "focus_on_open": false,
    "add_todo_at_top": true,
    "search_all_sets": true,
    "shortcuts": {},
    "search_prefixes": { "spaces": "@", "sets": "#", "actions": "!" }
  }
}
```

If the user has never saved any preferences, an empty object (`{}`) is returned and the client applies its built-in defaults.

| Field                    | Type                      | Description                                                                                                                                                                                                                              |
| ------------------------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action_bar`             | `string[] \| null`        | Custom order of quick-action buttons on each todo. `null` means use workspace or site default.                                                                                                                                           |
| `realtime_transport`     | `"ws" \| "sse" \| "auto"` | Preferred sync transport for realtime updates. `"auto"` attempts WebSocket, falls back to SSE. Default: `"auto"`.                                                                                                                        |
| `workspace_favicon`      | boolean                   | When `true`, the browser favicon follows the currently selected workspace's icon.                                                                                                                                                        |
| `detailed_status`        | boolean                   | When `true`, completed/remaining counts are shown in the page header.                                                                                                                                                                    |
| `personal_avatar_icon`   | boolean                   | When `true`, the user's personal avatar is used as the personal workspace icon/favicon.                                                                                                                                                  |
| `complete_sound_enabled` | boolean                   | When `true`, a sound plays when a todo is marked complete.                                                                                                                                                                               |
| `complete_sound_url`     | string                    | URL of the sound file to play on completion.                                                                                                                                                                                             |
| `keyboard_nav`           | boolean                   | When `false`, the list's single-key bindings (`j`, `x`, `e`, …) are off; `Ctrl+K` and `?` keep working. Default: `true`.                                                                                                                 |
| `collapse_completed`     | boolean                   | When `true`, the Split Completed Todos sections start collapsed. Default: `false`.                                                                                                                                                       |
| `focus_after_create`     | boolean                   | When `true`, focus stays in the top quick-add input after creating a todo so you can keep typing; when `false`, focus returns to the new todo in the list. Default: `true`.                                                              |
| `focus_on_open`          | boolean                   | When `true`, switching lists automatically focuses the top quick-add input. Default: `false`.                                                                                                                                            |
| `add_todo_at_top`        | boolean                   | When `true`, quick-added top-level todos are inserted at the top of the list instead of the bottom. Default: `true`.                                                                                                                      |
| `search_all_sets`        | boolean                   | When `true`, the command palette also searches lists in other workspaces. Default: `true`.                                                                                                                                                |
| `shortcuts`              | object                    | Partial overrides for list shortcut keys. Key names: `prev`, `next`, `first`, `last`, `toggle`, `edit`, `create`, `addAfter`, `addChild`, `comment`, `move`, `delete`, `select`, `prevSet`, `nextSet`. `{}` restores defaults. |
| `search_prefixes`        | object                    | Prefix characters for the search palette: `{ spaces, sets, actions }`, each a single distinct ASCII punctuation character. Defaults: `@`, `#`, `!`. `{}` restores defaults.                                                              |

**Error responses:**

| Status | `error`          | Cause          |
| ------ | ---------------- | -------------- |
| `401`  | `"Unauthorized"` | Not logged in. |

---

## `PUT /api/user/settings`

Update one or more user preference fields. Only the provided fields are updated; omitted fields are unchanged.

**Auth required:** Yes — authenticated session

**Request body** (all fields optional):

```json
{
  "action_bar": ["edit", "complete", "delete", "comment"],
  "realtime_transport": "sse",
  "detailed_status": true,
  "complete_sound_enabled": true,
  "complete_sound_url": "https://example.com/ding.mp3",
  "collapse_completed": true,
  "focus_after_create": false,
  "focus_on_open": true,
  "add_todo_at_top": false,
  "search_all_sets": false,
  "shortcuts": { "toggle": "t", "delete": "y" },
  "search_prefixes": { "spaces": "%", "sets": "#", "actions": "!" }
}
```

Only recognized keys are persisted; unknown keys in the body are ignored.

**Field constraints:**

| Field                    | Constraint                                                                                                                                                                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action_bar`             | Array of valid action keys: `add_before`, `add_after`, `add_subtodo`, `edit`, `complete`, `comment`, `move`, `delete`. Pass `null` to reset to workspace/site default.                                              |
| `realtime_transport`     | One of: `"ws"`, `"sse"`, `"auto"`.                                                                                                                                                                                                           |
| `workspace_favicon`      | Boolean.                                                                                                                                                                                                                                     |
| `detailed_status`        | Boolean.                                                                                                                                                                                                                                     |
| `personal_avatar_icon`   | Boolean.                                                                                                                                                                                                                                     |
| `complete_sound_enabled` | Boolean.                                                                                                                                                                                                                                     |
| `complete_sound_url`     | A URL string pointing to a playable audio file.                                                                                                                                                                                              |
| `collapse_completed`     | Boolean.                                                                                                                                                                                                                                     |
| `focus_after_create`     | Boolean.                                                                                                                                                                                                                                     |
| `focus_on_open`          | Boolean.                                                                                                                                                                                                                                     |
| `add_todo_at_top`        | Boolean.                                                                                                                                                                                                                                     |
| `search_all_sets`        | Boolean.                                                                                                                                                                                                                                     |
| `shortcuts`              | Partial object of shortcut overrides; each key is one of `prev`, `next`, `first`, `last`, `toggle`, `edit`, `create`, `addAfter`, `addChild`, `comment`, `move`, `delete`, `select`, `prevSet`, `nextSet`. `{}` restores defaults. |
| `search_prefixes`        | Object with `spaces`, `sets` and `actions`; each value is a single distinct ASCII punctuation character (defaults `@`, `#`, `!`). `{}` restores defaults.                                                                                    |

**Response:**

```json
{
  "settings": {
    "action_bar": ["edit", "complete", "delete", "comment"],
    "realtime_transport": "sse",
    "detailed_status": true,
    "complete_sound_enabled": true,
    "complete_sound_url": "https://example.com/ding.mp3"
  }
}
```

The response always returns the full settings object after the update is applied.

**Error responses:**

| Status | `error`             | Cause                                  |
| ------ | ------------------- | -------------------------------------- |
| `401`  | `"Unauthorized"`    | Not logged in.                         |
| `400`  | `"Invalid request"` | Malformed JSON or invalid field value. |
