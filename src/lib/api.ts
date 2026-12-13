import type { Placement } from "../../shared/placement";
import { createHttpClient, type ApiClientOptions } from "./http";
import type {
  AppConfig,
  AssignedResponse,
  Comment,
  EffectivePermissions,
  PermissionsData,
  SetListResponse,
  ShareLink,
  Todo,
  TodoListResponse,
  TodoSet,
  User,
  UserSettings,
} from "../types";

export type AuthConfig = {
  baseUrl: string;
  clientId: string;
  redirectUri: string;
  usePkce: boolean;
};

export type MeResponse = { user: User | null };

export type BatchAction = "complete" | "uncomplete" | "delete" | "move";

export type BatchResult = {
  updated: number;
  failed: { id: string; code: string }[];
};

export type ImportResult = {
  set?: TodoSet;
  imported?: number;
  [key: string]: unknown;
};

export type InitStatus = { configured: boolean };

export type Branding = { site_name?: string; site_logo_url?: string };

export type AppConfigResponse = { config: AppConfig };

export type CommentsResponse = { comments: Comment[] };

export type MembersResponse = {
  members: {
    userId: string;
    name: string;
    username: string;
    avatarUrl: string | null;
  }[];
};

export type ShareLinksResponse = { links: ShareLink[] };

export type ShareLinkResponse = { link: ShareLink };

export function createApiClient(options: ApiClientOptions = {}) {
  const http = createHttpClient(options);
  const r = http.request;

  return {
    // ── Auth ────────────────────────────────────────────────────────────────
    authConfig: () => r<AuthConfig>("/auth/config"),
    me: () => r<MeResponse>("/auth/me"),
    logout: () => r<{ ok: boolean }>("/auth/logout", { method: "POST" }),
    completeCallback: (body: { code: string; codeVerifier?: string }) =>
      r<{ user: User; welcomeMessage?: string }>("/auth/callback", {
        method: "POST",
        body,
      }),

    // ── Init / branding ─────────────────────────────────────────────────────
    initStatus: () => r<InitStatus>("/init/status"),
    initBranding: () => r<Branding>("/init/branding"),
    initConfig: () => r<AppConfigResponse>("/init/config"),
    saveInitConfig: (config: AppConfig) =>
      r<AppConfigResponse>("/init/config", { method: "PUT", body: config }),
    runSetup: (body: unknown) =>
      r<{ ok: boolean }>("/init/setup", { method: "POST", body }),
    registerPermissions: () =>
      r<{
        registered: number;
        failed: number;
        total: number;
        results: { scope: string; ok: boolean; error?: string }[];
      }>("/init/register-permissions", { method: "POST" }),

    // ── Sets ────────────────────────────────────────────────────────────────
    listSets: (teamId: string) =>
      r<SetListResponse>(`/teams/${encodeURIComponent(teamId)}/sets`),
    createSet: (teamId: string, name: string) =>
      r<{ set: TodoSet }>(`/teams/${encodeURIComponent(teamId)}/sets`, {
        method: "POST",
        body: { name },
      }),
    patchSet: (teamId: string, setId: string, patch: Partial<TodoSet>) =>
      r<{ set: TodoSet }>(
        `/teams/${encodeURIComponent(teamId)}/sets/${encodeURIComponent(setId)}`,
        { method: "PATCH", body: patch },
      ),
    deleteSet: (teamId: string, setId: string) =>
      r<{ ok: boolean }>(
        `/teams/${encodeURIComponent(teamId)}/sets/${encodeURIComponent(setId)}`,
        { method: "DELETE" },
      ),
    reorderSets: (teamId: string, items: { id: string; sortOrder: number }[]) =>
      r<{ ok: boolean }>(`/teams/${encodeURIComponent(teamId)}/sets/reorder`, {
        method: "POST",
        body: { items },
      }),
    exportSet: (
      teamId: string,
      setId: string,
      options: { format: string; includeComments?: boolean },
    ) =>
      r<unknown>(
        `/teams/${encodeURIComponent(teamId)}/sets/${encodeURIComponent(setId)}/export`,
        {
          query: {
            format: options.format,
            includeComments: options.includeComments ? "1" : "0",
          },
        },
      ),
    importIntoSet: (teamId: string, setId: string, body: unknown) =>
      r<ImportResult>(
        `/teams/${encodeURIComponent(teamId)}/sets/${encodeURIComponent(setId)}/import`,
        { method: "POST", body },
      ),
    importNewSet: (teamId: string, body: unknown) =>
      r<ImportResult>(`/teams/${encodeURIComponent(teamId)}/sets/import`, {
        method: "POST",
        body,
      }),

    // ── Todos ───────────────────────────────────────────────────────────────
    listTodos: (teamId: string, setId: string) =>
      r<TodoListResponse>(
        `/teams/${encodeURIComponent(teamId)}/sets/${encodeURIComponent(setId)}/todos`,
      ),
    createTodo: (
      teamId: string,
      setId: string,
      body: { title: string; parentId?: string },
    ) =>
      r<{ todo: Todo }>(
        `/teams/${encodeURIComponent(teamId)}/sets/${encodeURIComponent(setId)}/todos`,
        { method: "POST", body },
      ),
    patchTodo: (
      teamId: string,
      todoId: string,
      patch: Partial<Pick<Todo, "title" | "completed" | "sortOrder">>,
    ) =>
      r<{ ok: boolean }>(
        `/teams/${encodeURIComponent(teamId)}/todos/${encodeURIComponent(todoId)}`,
        { method: "PATCH", body: patch },
      ),
    deleteTodo: (teamId: string, todoId: string) =>
      r<{ ok: boolean }>(
        `/teams/${encodeURIComponent(teamId)}/todos/${encodeURIComponent(todoId)}`,
        { method: "DELETE" },
      ),
    moveTodo: (
      teamId: string,
      todoId: string,
      body: { targetSetId: string; insertAt?: "top" | "bottom" },
    ) =>
      r<{ ok: boolean }>(
        `/teams/${encodeURIComponent(teamId)}/todos/${encodeURIComponent(todoId)}/move`,
        { method: "POST", body },
      ),
    placeTodo: (
      teamId: string,
      setId: string,
      { sourceId, targetId, position }: Placement,
    ) =>
      r<{ ok: boolean }>(
        `/teams/${encodeURIComponent(teamId)}/todos/${encodeURIComponent(sourceId)}/place`,
        { method: "POST", body: { setId, targetId, position } },
      ),
    batchTodos: (
      teamId: string,
      body: {
        action: BatchAction;
        ids: string[];
        setId?: string;
        targetSetId?: string;
        insertAt?: "top" | "bottom";
      },
    ) =>
      r<BatchResult>(`/teams/${encodeURIComponent(teamId)}/todos/batch`, {
        method: "POST",
        body,
      }),

    // ── Assignees ───────────────────────────────────────────────────────────
    listMembers: (teamId: string) =>
      r<MembersResponse>(`/teams/${encodeURIComponent(teamId)}/members`),
    setAssignees: (teamId: string, todoId: string, userIds: string[]) =>
      r<{ assignees: Todo["assignees"] }>(
        `/teams/${encodeURIComponent(teamId)}/todos/${encodeURIComponent(todoId)}/assignees`,
        { method: "PUT", body: { userIds } },
      ),
    assignedToMe: (teamId: string) =>
      r<AssignedResponse>(
        `/teams/${encodeURIComponent(teamId)}/assigned-to-me`,
      ),
    persistAssignedExpand: (teamId: string, setId: string, expanded: boolean) =>
      r<{ ok: boolean }>(
        `/teams/${encodeURIComponent(teamId)}/assigned-expand`,
        { method: "POST", body: { setId, expanded } },
      ),

    // ── Comments ────────────────────────────────────────────────────────────
    listComments: (teamId: string, todoId: string) =>
      r<CommentsResponse>(
        `/teams/${encodeURIComponent(teamId)}/todos/${encodeURIComponent(todoId)}/comments`,
      ),
    createComment: (teamId: string, todoId: string, body: string) =>
      r<{ comment: Comment }>(
        `/teams/${encodeURIComponent(teamId)}/todos/${encodeURIComponent(todoId)}/comments`,
        { method: "POST", body: { body } },
      ),
    deleteComment: (teamId: string, todoId: string, commentId: string) =>
      r<{ ok: boolean }>(
        `/teams/${encodeURIComponent(teamId)}/todos/${encodeURIComponent(todoId)}/comments/${encodeURIComponent(commentId)}`,
        { method: "DELETE" },
      ),

    // ── Settings ────────────────────────────────────────────────────────────
    teamSettings: (teamId: string) =>
      r<{ settings: import("../types").TeamSettings }>(
        `/teams/${encodeURIComponent(teamId)}/settings`,
      ),
    patchTeamSettings: (
      teamId: string,
      patch: Partial<import("../types").TeamSettings>,
    ) =>
      r<{ settings: import("../types").TeamSettings }>(
        `/teams/${encodeURIComponent(teamId)}/settings`,
        { method: "PATCH", body: patch },
      ),
    permissions: (teamId: string) =>
      r<PermissionsData>(`/teams/${encodeURIComponent(teamId)}/permissions`),
    permissionsMe: (teamId: string, setId?: string) =>
      r<EffectivePermissions>(
        `/teams/${encodeURIComponent(teamId)}/permissions/me`,
        { query: { setId } },
      ),
    savePermissions: (
      teamId: string,
      body: {
        scope: string;
        permissions: { role: string; permission: string; allowed: boolean }[];
      },
    ) =>
      r<{ ok: boolean }>(`/teams/${encodeURIComponent(teamId)}/permissions`, {
        method: "PUT",
        body,
      }),
    resetPermissions: (teamId: string, scope: string) =>
      r<{ ok: boolean }>(`/teams/${encodeURIComponent(teamId)}/permissions`, {
        method: "DELETE",
        query: { scope },
      }),

    // ── Share links ─────────────────────────────────────────────────────────
    listTeamShareLinks: (teamId: string) =>
      r<ShareLinksResponse>(`/teams/${encodeURIComponent(teamId)}/share-links`),
    listSetShareLinks: (teamId: string, setId: string) =>
      r<ShareLinksResponse>(
        `/teams/${encodeURIComponent(teamId)}/sets/${encodeURIComponent(setId)}/share-links`,
      ),
    createShareLink: (
      teamId: string,
      setId: string,
      body: Partial<ShareLink> & { name?: string },
    ) =>
      r<ShareLinkResponse>(
        `/teams/${encodeURIComponent(teamId)}/sets/${encodeURIComponent(setId)}/share-links`,
        { method: "POST", body },
      ),
    patchShareLink: (
      teamId: string,
      linkId: string,
      body: Partial<ShareLink>,
    ) =>
      r<ShareLinkResponse>(
        `/teams/${encodeURIComponent(teamId)}/share-links/${encodeURIComponent(linkId)}`,
        { method: "PATCH", body },
      ),
    deleteShareLink: (teamId: string, linkId: string) =>
      r<{ ok: boolean }>(
        `/teams/${encodeURIComponent(teamId)}/share-links/${encodeURIComponent(linkId)}`,
        { method: "DELETE" },
      ),

    // ── User settings ───────────────────────────────────────────────────────
    userSettings: () => r<{ settings: UserSettings }>("/user/settings"),
    patchUserSettings: (patch: Partial<UserSettings>) =>
      r<{ settings: UserSettings }>("/user/settings", {
        method: "PUT",
        body: patch,
      }),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
