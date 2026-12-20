export type TeamRole = "owner" | "co-owner" | "admin" | "member";

export type Assignee = {
  userId: string;
  name: string | null;
  username: string | null;
  avatarUrl: string | null;
};

export type Todo = {
  id: string;
  userId: string;
  parentId: string | null;
  title: string;
  completed: boolean;
  sortOrder: number;
  commentCount: number;
  assignees: Assignee[];

  createdAt: string;
  updatedAt: string;
};

export type TeamMember = {
  userId: string;
  name: string;
  username: string;
  avatarUrl: string | null;
};

export type TodoSet = {
  id: string;
  userId: string;
  name: string;
  sortOrder: number;
  autoRenew: boolean;
  renewTime: string;
  timezone: string;
  lastRenewedAt: string | null;
  splitCompleted?: boolean;
  createdAt: string;
  total?: number;
  completed?: number;
  pending?: number;
};

export type Comment = {
  id: string;
  userId: string;
  username: string;
  displayName?: string;
  avatarUrl?: string | null;
  body: string;
  createdAt: string;
};

export type ShareLink = {
  id: string;
  setId: string;
  setName?: string;
  token: string;
  name: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canComplete: boolean;
  canDelete: boolean;
  canComment: boolean;
  canReorder: boolean;
  allowedEmails: string;
  createdBy: string;
  createdAt: string;
};

export type ShareLinkPermissions = {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canComplete: boolean;
  canDelete: boolean;
  canComment: boolean;
  canReorder: boolean;
};

export type TodoSpace = {
  id: string;
  name: string;
  kind: "personal" | "team";
  role: TeamRole;
  avatarUrl?: string;
};

export type TeamInfo = {
  id: string;
  name: string;
  role: TeamRole;
  avatarUrl?: string;
};

export type User = {
  id: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  teams: TeamInfo[];
  isAppToken?: boolean;
};

export type TeamSettings = {
  accent_color: string;
  default_set_name: string;
  allow_member_create_sets: boolean;
  default_timezone: string;
};

export type AppConfig = {
  site_name: string;
  site_logo_url: string;
  prism_base_url: string;
  prism_client_id: string;
  prism_client_secret: string;
  prism_redirect_uri: string;
  use_pkce: boolean;
  allowed_team_id: string;
  owner_team_id: string;
  session_ttl: number;
  welcome_message: string;
  action_bar_defaults: string[];
  user_profile_cache_ttl: number;
  allowed_team_id_from_env: boolean;
};

export type PermissionsMatrix = Record<string, Record<string, boolean>>;

export type PermissionsData = {
  canManageAppConfig: boolean;
  keys: string[];
  defaults: PermissionsMatrix;
  global: PermissionsMatrix;
  sets: Record<string, PermissionsMatrix>;
  role: TeamRole;
};

export type EffectivePermissions = {
  permissions: Record<string, boolean>;
  role: TeamRole;
};

export type TodoListResponse = {
  todos: Todo[];
  role: TeamRole;
  permissions: Record<string, boolean>;
};

export type SetListResponse = {
  sets: TodoSet[];
  role: TeamRole;
};

export type UserSettings = {
  action_bar?: string[] | null;
  realtime_transport?: "ws" | "sse" | "auto" | "none";
  workspace_favicon?: boolean;
  detailed_status?: boolean;
  personal_avatar_icon?: boolean;
  complete_sound_enabled?: boolean;
  complete_sound_url?: string;
  keyboard_nav?: boolean;
  search_prefixes?: Partial<import("../shared/searchPrefixes").SearchPrefixes>;
  shortcuts?: Partial<import("../shared/shortcuts").KeyBindings>;
  collapse_completed?: boolean;
  focus_after_create?: boolean;
  focus_on_open?: boolean;
};

export type AssignedGroup = {
  setId: string;
  setName: string | null;
  todos: {
    id: string;
    setId: string;
    parentId: string | null;
    title: string;
    userId: string;
    completed: boolean;
    createdAt: string;
    updatedAt: string;
  }[];
};

export type AssignedResponse = {
  groups: AssignedGroup[];
  expand: Record<string, boolean>;
};

export type RealtimeEvent =
  | { type: "todo:created"; setId: string; todo: Todo }
  | {
      type: "todo:updated";
      setId: string;
      todo: Partial<Todo> & { id: string };
    }
  | { type: "todo:deleted"; setId: string; id: string }
  | {
      type: "todo:reordered";
      setId: string;
      items: { id: string; sortOrder: number }[];
    }
  | { type: "todo:assigned"; setId?: string; id: string; assignees: Assignee[] }
  | {
      type: "todo:moved";
      setId: string;
      id: string;
      fromSetId: string;
      toSetId: string;
    }
  | {
      type: "todo:batch";
      setId: string;
      action: "complete" | "uncomplete" | "delete" | "move";
      ids: string[];
      toSetId?: string;
    }
  | { type: "realtime:ready" };

export const ASSIGNED_VIEW_ID = "assigned-to-me";
