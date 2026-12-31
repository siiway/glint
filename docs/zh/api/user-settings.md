# 用户设置 API

个人偏好设置，每个用户存储在 KV 中的 `user_settings:{userId}` 键下。所有端点需要身份验证。

---

## `GET /api/user/settings`

获取当前用户的偏好设置。

**需要身份验证：** 是 — 已认证会话

**响应：**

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

如果用户从未保存过任何偏好，则返回空对象（`{}`），客户端将应用其内置默认值。

| 字段                     | 类型                      | 说明                                                                                                                                                                                                          |
| ------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action_bar`             | `string[] \| null`        | 每个待办事项的快捷操作按钮的自定义顺序。`null` 表示使用工作区或站点默认值。                                                                                                                                   |
| `realtime_transport`     | `"ws" \| "sse" \| "auto"` | 实时更新的首选同步传输方式。`"auto"` 尝试 WebSocket，失败时回退到 SSE。默认值：`"auto"`。                                                                                                                     |
| `workspace_favicon`      | boolean                   | 为 `true` 时，浏览器图标跟随当前选中工作区的图标。                                                                                                                                                            |
| `detailed_status`        | boolean                   | 为 `true` 时，在页面标题栏显示已完成/剩余的数量。                                                                                                                                                             |
| `personal_avatar_icon`   | boolean                   | 为 `true` 时，使用用户的个人头像作为个人工作区的图标/浏览器图标。                                                                                                                                             |
| `complete_sound_enabled` | boolean                   | 为 `true` 时，待办事项标记为完成时播放声音。                                                                                                                                                                  |
| `complete_sound_url`     | string                    | 完成时播放的声音文件 URL。                                                                                                                                                                                    |
| `keyboard_nav`           | boolean                   | 为 `false` 时关闭列表的单键操作（`j`、`x`、`e` 等）；`Ctrl+K` 与 `?` 仍然可用。默认 `true`。                                                                                                                  |
| `collapse_completed`     | boolean                   | 为 `true` 时，「分离已完成待办」的区域初始处于折叠状态。默认 `false`。                                                                                                                                        |
| `focus_after_create`     | boolean                   | 为 `true` 时，顶部快速新建后焦点留在输入框中以便继续输入；为 `false` 时焦点回到列表中的新任务。默认 `true`。                                                                                                  |
| `focus_on_open`          | boolean                   | 为 `true` 时，切换列表自动聚焦顶部快速新建输入框。默认 `false`。                                                                                                                                              |
| `add_todo_at_top`        | boolean                   | 为 `true` 时，快速新建的顶级待办插入列表顶部而非底部。默认 `true`。                                                                                                                                           |
| `search_all_sets`        | boolean                   | 为 `true` 时，搜索面板同时显示其他工作区的列表。默认 `true`。                                                                                                                                                  |
| `shortcuts`              | object                    | 列表快捷键的部分覆盖对象。键名：`prev`、`next`、`first`、`last`、`toggle`、`edit`、`create`、`addAfter`、`addChild`、`comment`、`move`、`delete`、`select`、`prevSet`、`nextSet`。`{}` 恢复默认值。 |
| `search_prefixes`        | object                    | 搜索面板的前缀字符：`{ spaces, sets, actions }`，每项为一个互不相同的 ASCII 标点符号。默认值：`@`、`#`、`!`。`{}` 恢复默认值。                                                                                |

**错误响应：**

| 状态码 | `error`          | 原因     |
| ------ | ---------------- | -------- |
| `401`  | `"Unauthorized"` | 未登录。 |

---

## `PUT /api/user/settings`

更新一个或多个用户偏好字段。仅更新提供的字段，未提供的字段保持不变。

**需要身份验证：** 是 — 已认证会话

**请求体**（所有字段均为可选）：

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

只有可识别的键会被持久化；请求体中的未知键将被忽略。

**字段约束：**

| 字段                     | 约束                                                                                                                                                                                                                    |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action_bar`             | 有效操作键的数组：`add_before`、`add_after`、`add_subtodo`、`edit`、`complete`、`comment`、`move`、`delete`。传递 `null` 以重置为工作区/站点默认值。                                           |
| `realtime_transport`     | 其中之一：`"ws"`、`"sse"`、`"auto"`。                                                                                                                                                                                   |
| `workspace_favicon`      | 布尔值。                                                                                                                                                                                                                |
| `detailed_status`        | 布尔值。                                                                                                                                                                                                                |
| `personal_avatar_icon`   | 布尔值。                                                                                                                                                                                                                |
| `complete_sound_enabled` | 布尔值。                                                                                                                                                                                                                |
| `complete_sound_url`     | 指向可播放音频文件的 URL 字符串。                                                                                                                                                                                       |
| `collapse_completed`     | 布尔值。                                                                                                                                                                                                                |
| `focus_after_create`     | 布尔值。                                                                                                                                                                                                                |
| `focus_on_open`          | 布尔值。                                                                                                                                                                                                                |
| `add_todo_at_top`        | 布尔值。                                                                                                                                                                                                                |
| `search_all_sets`        | 布尔值。                                                                                                                                                                                                                |
| `shortcuts`              | 快捷键覆盖对象（部分键位）；每个键为 `prev`、`next`、`first`、`last`、`toggle`、`edit`、`create`、`addAfter`、`addChild`、`comment`、`move`、`delete`、`select`、`prevSet`、`nextSet` 之一。`{}` 恢复默认值。 |
| `search_prefixes`        | 包含 `spaces`、`sets`、`actions` 的对象；每项为一个互不相同的 ASCII 标点符号（默认 `@`、`#`、`!`）。`{}` 恢复默认值。                                                                                                   |

**响应：**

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

响应始终返回更新后的完整设置对象。

**错误响应：**

| 状态码 | `error`             | 原因                        |
| ------ | ------------------- | --------------------------- |
| `401`  | `"Unauthorized"`    | 未登录。                    |
| `400`  | `"Invalid request"` | JSON 格式错误或字段值无效。 |
