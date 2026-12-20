# 团队设置 API

团队专属的工作区设置。存储在 KV 中的 `team_settings:{teamId}` 键下。所有端点需要身份验证和团队成员身份。`manage_settings` 仅管理工作区设置；全站的 `site_name` 与 `site_logo_url` 位于应用配置（`/api/init/config`），不再能通过这些端点修改——`PATCH` 请求包含它们会返回 `403`。工作区的团队 ID 为只读。

---

## `GET /api/teams/:teamId/settings`

获取团队当前的品牌和配置设置。

**需要身份验证：** 是 — 团队成员

**路径参数：**

| 参数     | 说明                                                  |
| -------- | ----------------------------------------------------- |
| `teamId` | Prism 团队 UUID，或个人工作区的 `personal:<userId>`。 |

**响应：**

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

| 字段                       | 类型    | 说明                                                                                         |
| -------------------------- | ------- | -------------------------------------------------------------------------------------------- |
| `accent_color`             | string  | 主题色的 CSS 颜色值。为空则使用默认主题色。                                                  |
| `default_set_name`         | string  | 自动创建的首个分组名称。默认值：`"Not Grouped"`。                                            |
| `allow_member_create_sets` | boolean | 成员是否可以创建分组。为 `true` 时，成员仅在创建分组方面绕过 `manage_sets` 的默认限制。      |
| `default_timezone`         | string  | 当分组自身未设置时区时，分组[自动续期](./sets#auto-renew)使用的 IANA 时区。默认值：`"UTC"`。 |

旧品牌迁移前，Glint 只从旧 `allowed_team_id` 第一个团队的旧值中读取 `site_name` / `site_logo_url`；它们不属于团队设置，也不能通过团队设置 API 修改。

**错误响应：**

| 状态码 | `error`          | 原因                     |
| ------ | ---------------- | ------------------------ |
| `401`  | `"Unauthorized"` | 未登录。                 |
| `403`  | `"Forbidden"`    | 已登录但不是该团队成员。 |

---

## `PATCH /api/teams/:teamId/settings`

更新一个或多个团队设置字段。仅更新提供的字段，未提供的字段保持不变。

**需要身份验证：** 是 — `manage_settings` 权限（或所有者 / 联合所有者）

**路径参数：**

| 参数     | 说明              |
| -------- | ----------------- |
| `teamId` | Prism 团队 UUID。 |

**请求体**（所有字段均为可选）：

```json
{
  "accent_color": "#0078d4",
  "default_set_name": "收件箱",
  "allow_member_create_sets": true,
  "default_timezone": "Asia/Shanghai"
}
```

**字段约束：**

| 字段                       | 约束                                                                          |
| -------------------------- | ----------------------------------------------------------------------------- |
| `accent_color`             | 任何 CSS 颜色值（`#hex`、`rgb()`、颜色名称等）或空字符串（重置为默认）。      |
| `default_set_name`         | 若提供，不能为空字符串。影响新建工作区；不会重命名已有分组。                  |
| `allow_member_create_sets` | 布尔值。                                                                      |
| `default_timezone`         | 有效的 IANA 时区名称（如 `UTC`、`Asia/Shanghai`）。用作分组自动续期的回退值。 |

**响应：**

```json
{
  "settings": {
    "accent_color": "#0078d4",
    "default_set_name": "收件箱",
    "allow_member_create_sets": true,
    "default_timezone": "Asia/Shanghai"
  }
}
```

响应始终返回更新后的完整设置对象。

**错误响应：**

| 状态码 | `error`             | 原因                                                                                                                       |
| ------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `401`  | `"Unauthorized"`    | 未登录。                                                                                                                   |
| `403`  | `"Forbidden"`       | 已登录但缺少 `manage_settings` 权限（且不是所有者 / 联合所有者），或请求体包含全站品牌字段 `site_name` / `site_logo_url`。 |
| `400`  | `"Invalid request"` | JSON 格式错误或字段值无效。                                                                                                |
