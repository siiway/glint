# 应用配置 API

应用级配置：Prism OAuth 设置、全站品牌与访问控制。存储在 KV 中的 `config:app` 键下。

`GET /api/init/status` 与 `GET /api/init/branding` 为公开端点。`GET /api/init/config` 与 `PUT /api/init/config` 始终需要已登录且为 `owner_team_id` 中任一团队的 owner——初始化前也没有例外，且不回退为 `allowed_team_id`。初始配置仅通过 `POST /api/init/setup` 保存，其请求体必须包含 `config.owner_team_id`。

---

## `GET /api/init/status`

检查应用是否已完成初始化。前端用此端点判断是否显示初始化向导。

**需要身份验证：** 否

**响应：**

```json
{ "configured": true }
```

| 字段         | 类型    | 说明                                                          |
| ------------ | ------- | ------------------------------------------------------------- |
| `configured` | boolean | 若 `POST /api/init/setup` 已成功调用过至少一次，则为 `true`。 |

---

## `GET /api/init/branding`

公开端点（无需身份验证）。返回用于渲染登录页面的全站名称和 Logo URL，无需会话即可访问。它们来自应用配置（`config:app`）；旧品牌迁移前，Glint 只从旧 `allowed_team_id` 第一个团队的旧值中读取。

**需要身份验证：** 否

**响应：**

```json
{
  "site_name": "Glint",
  "site_logo_url": "https://example.com/logo.png"
}
```

| 字段            | 类型   | 说明                                                     |
| --------------- | ------ | -------------------------------------------------------- |
| `site_name`     | string | 来自应用配置的全站显示名称。若未设置，回退为 `"Glint"`。 |
| `site_logo_url` | string | 全站 Logo URL，若未配置 Logo 则为空字符串。              |

---

## `GET /api/init/config`

返回当前应用配置。`prism_client_secret` 字段始终以空字符串返回，避免通过 API 泄露密钥。

**需要身份验证：** 是 —— 已登录，且为 `owner_team_id` 中任一团队的 owner（旧实例中为空则关闭全局管理）。

**响应：**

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

| 字段                  | 类型    | 说明                                                                                                                                                                                    |
| --------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `prism_base_url`      | string  | Prism OAuth 实例的根 URL。                                                                                                                                                              |
| `prism_client_id`     | string  | 已注册的 OAuth 客户端 ID。                                                                                                                                                              |
| `prism_client_secret` | string  | 始终为 `""` — 密钥不会返回。                                                                                                                                                            |
| `prism_redirect_uri`  | string  | OAuth 回调 URI。                                                                                                                                                                        |
| `use_pkce`            | boolean | PKCE（公开）客户端为 `true`。                                                                                                                                                           |
| `site_name`           | string  | 全站显示名称。                                                                                                                                                                          |
| `site_logo_url`       | string  | 全站 Logo URL。                                                                                                                                                                         |
| `allowed_team_id`     | string  | 仅用于登录准入：将登录限制为这些团队的成员。独立于 `owner_team_id`。若通过环境变量锁定，UI 中显示该值但不可修改。                                                                       |
| `owner_team_id`       | string  | 唯一的全局管理来源：这些团队的 owner 可查看 / 修改应用配置并注册权限。初始化时必填；支持多个团队 ID，用逗号、分号或空格分隔。旧实例中为空则关闭全局管理（不回退为 `allowed_team_id`）。 |

---

## `PUT /api/init/config`

更新应用配置。始终需要已登录且为 `owner_team_id` 中任一团队的 owner。不再回退为 `allowed_team_id`；旧实例中 `owner_team_id` 为空时，全局管理关闭，需管理员先手动在 KV `config:app` 中设置 `owner_team_id`。

**需要身份验证：** 是 —— 已登录，且为 `owner_team_id` 中任一团队的 owner

**请求体**（所有字段均为可选——只有提供的字段才会被更新）：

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
发送 `"prism_client_secret": ""` 可清除之前存储的密钥（例如从机密客户端切换到 PKCE 模式时）。
:::

**响应：**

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

**错误响应：**

| 状态码 | `error`          | 原因                                                |
| ------ | ---------------- | --------------------------------------------------- |
| `403`  | `"Forbidden"`    | 已登录，但不是 `owner_team_id` 中任一团队的 owner。 |
| `401`  | `"Unauthorized"` | 未登录。                                            |

---

## `POST /api/init/setup`

一次性初始化。使用 `CREATE TABLE IF NOT EXISTS` 创建所有数据库表，并将应用配置保存到 KV。在 KV 中设置 `init:configured` 标记初始化完成。

**需要身份验证：** 否（在首次登录前调用）

**请求体**（必填——此端点初始化配置的唯一入口；请求体必须包含 `config.owner_team_id`）：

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

**响应（200）：**

```json
{ "ok": true }
```

**错误响应：**

| 状态码 | `error`                | 原因                                                      |
| ------ | ---------------------- | --------------------------------------------------------- |
| `400`  | `"Already configured"` | 初始化已完成。从 KV 中删除 `init:configured` 可重新运行。 |

::: info
重新运行初始化是安全的——`CREATE TABLE IF NOT EXISTS` 意味着不会丢失数据。主要效果是覆盖存储的配置。详见[配置](../guide/configuration#重置配置)中关于如何触发重新运行的说明。
:::
