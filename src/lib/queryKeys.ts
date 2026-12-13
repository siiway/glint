export const queryKeys = {
  authConfig: ["auth-config"] as const,
  me: ["me"] as const,
  initStatus: ["init-status"] as const,
  branding: ["branding"] as const,
  appConfig: ["app-config"] as const,
  userSettings: ["user-settings"] as const,
  spaces: ["spaces"] as const,
  sets: (teamId: string) => ["sets", teamId] as const,
  todos: (teamId: string, setId: string) => ["todos", teamId, setId] as const,
  members: (teamId: string) => ["members", teamId] as const,
  permissions: (teamId: string) => ["permissions", teamId] as const,
  effectivePermissions: (teamId: string, setId?: string) =>
    ["permissions", teamId, "me", setId ?? ""] as const,
  teamSettings: (teamId: string) => ["team-settings", teamId] as const,
  shareLinks: (teamId: string) => ["share-links", teamId] as const,
  setShareLinks: (teamId: string, setId: string) =>
    ["share-links", teamId, setId] as const,
  comments: (teamId: string, todoId: string) =>
    ["comments", teamId, todoId] as const,
  assigned: (teamId: string) => ["assigned", teamId] as const,
};
