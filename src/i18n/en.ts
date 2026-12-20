export default {
  // Common
  loading: "Loading...",
  saving: "Saving...",
  cancel: "Cancel",
  close: "Close",
  back: "Back",
  delete: "Delete",
  edit: "Edit",
  rename: "Rename",
  add: "Add",
  continue: "Continue",

  // App token warning
  appTokenWarningTitle: "Access via App Token",
  appTokenWarningBody:
    "This session was established using a token issued to an external application, not directly to you. If you did not expect this, sign out immediately.",

  // Auth / Login
  signingIn: "Signing in...",
  signInWithPrism: "Sign in with Prism",
  signOut: "Sign out",
  tagline: "A simple todo list to keep you on track.",
  sessionExpiredTitle: "Session expired",
  sessionExpiredBody:
    "Your edits are still on this page. Copy what you need, then sign in again.",
  sessionExpiredGoLogin: "Go to login",

  // Login failed page
  loginFailedTitle: "Sign-in failed",
  loginFailedTryAgain: "Try again",
  loginFailedDescDefault: "We couldn't complete sign-in. Please try again.",
  loginFailedDescStateMismatch:
    "The sign-in request expired or didn't match. Please start over and try again.",
  loginFailedDescProviderDenied:
    "The identity provider declined the sign-in request.",
  loginFailedDescNotAuthorized:
    "Your account isn't a member of any team allowed to use this site.",
  loginFailedDescExchangeFailed:
    "We couldn't validate the sign-in response from the identity provider. Please try again.",
  loginFailedDescNetworkError:
    "We couldn't reach the server. Check your connection and try again.",

  // Footer
  footerGitHub: "GitHub",
  footerLicenseName: "GNU GPL v3.0",

  // Init page
  initWelcome: "Welcome to Glint",
  initConfigSubtitle:
    "Configure your Prism identity provider and app settings.",
  initConfirmSubtitle: "Review your configuration and initialize the database.",
  initPrismOAuth: "Prism OAuth Configuration",
  initPrismBaseUrl: "Prism Base URL",
  initPrismBaseUrlHint: "The base URL of your Prism identity server.",
  initClientId: "Client ID",
  initClientIdHint: "The OAuth client ID from your Prism app.",
  initUsePkce: "Use PKCE (public client)",
  initUsePkceHint:
    "Enable for public clients (no secret). Disable for confidential clients with a client secret.",
  initClientSecret: "Client Secret",
  initClientSecretHint: "Required for confidential clients (non-PKCE).",
  initRedirectUri: "Redirect URI",
  initRedirectUriHint:
    "Must match the redirect URI configured in Prism. Defaults to {origin}/callback.",
  initAccessControl: "Access Control",
  initAllowedTeamId: "Allowed Team ID (optional)",
  initAllowedTeamIdPlaceholder:
    "team_a, team_b (leave empty to allow all teams)",
  initAllowedTeamIdHint:
    "Supports multiple team IDs separated by comma, semicolon, or spaces.",
  initContinue: "Continue",
  initReview: "Review Configuration",
  initAuthFlow: "Auth Flow",
  initPkceFlow: "PKCE (public client)",
  initConfidentialFlow: "Confidential client (with secret)",
  initAutoDetect: "(auto-detect)",
  initAllTeams: "(all teams)",
  initConfirmText:
    "This will create the database tables and save your configuration. You can change these settings later in the admin panel.",
  initSettingUp: "Setting up...",
  initInitialize: "Initialize",

  // Todo page
  todoPlaceholder: "What needs to be done?",
  todoLoadingTodos: "Loading todos...",
  todoEmpty: "No todos yet. Add one above!",
  todoOpenSets: "Open sets",
  todoCreateSet: "Create a todo set to get started",
  todoSelectSet: "Select a todo set",
  todoSubTodoPlaceholder: "Sub-todo title...",
  todoItemCount: "{count} item | {count} items",
  todoItemCountDetailed:
    "{count} item - {completed} completed - {incomplete} remaining | {count} items - {completed} completed - {incomplete} remaining",
  todoImporting: "Importing...",
  todoImport: "Import",
  todoExport: "Export",
  transferImportTitle: "Import into the current list",
  transferFormat: "Format",
  transferInsertAt: "Insert position",
  transferExportTitle: "Export from the current list",
  transferIncludeComments: "Include comments",
  transferReplaceExisting: "Replace existing todos",
  transferParseError: "Parse failed. Please check the format.",
  transferExportFailed: "Failed to export set",
  transferImportFailed: "Import failed",
  transferCopyFailed: "Failed to copy",
  transferTodosCount: "Todos: {count}",
  transferCommentsCount: "Comments: {count}",
  transferPreviewPlaceholder: "Preview will appear here after parsing content.",
  transferImportPlaceholder: "Paste markdown/json/yaml content here",
  transferExportPlaceholder: "Click Export to generate content",
  transferGenerate: "Generate",
  transferCopy: "Copy",
  transferCopied: "Copied!",
  transferDownload: "Download",
  transferInsertTop: "Insert at top",
  transferInsertBottom: "Insert at bottom",
  transferSetId: "Set ID",
  transferSetName: "Set name",
  transferSetNameRequired: "Set name is required",

  // Import from Microsoft To Do
  msTodoImport: "Import from MS Todo",
  msTodoTitle: "Import from Microsoft To Do",
  msTodoStep1: "First, open the export tool to download your data as JSON:",
  msTodoStep2: "Then upload the exported JSON file below.",
  msTodoSelectFile: "Upload JSON",
  msTodoParseError:
    "Failed to parse the file. Please upload a valid Microsoft To Do backup JSON.",
  msTodoNoLists: "No todo lists were found in this file.",
  msTodoListsFound: "{count} list(s) found",
  msTodoItemsCount: "{count} items",
  msTodoAppend: "Append to existing list",
  msTodoTargetName: "Imported list name",
  msTodoUnsupportedWarning:
    "{count} task(s) contain attachments or images that Glint does not support. They will be skipped on import.",
  msTodoImporting: "Importing {current}/{total}: {name}",
  msTodoSourceNote: "Export tool is open source:",

  // Context menu / actions
  actionAddSubTodo: "Add sub-todo",
  actionComments: "Comments",
  actionSelectAll: "Select all",
  actionAssign: "Assign…",
  actionAssignSelf: "Assign to me",
  actionUnassignSelf: "Unassign me",
  // Assignee picker (GitHub-style popup)
  assignTitle: "Assign to",
  assignSearchPlaceholder: "Search members…",
  assignNoMembers: "No members found",
  // Assigned-to-me pinned category
  assignedToMe: "Assigned to me",
  assignedToMeCount: "{count} assigned",
  assignedToMeEmpty: "Nothing assigned to you",
  assignedToMeEmptyDesc: "Todos assigned to you across all lists show up here.",
  assignedToMeUnknownList: "Ungrouped",
  assignedToMeOpenList: "Open list",
  actionMarkComplete: "Mark complete",
  actionMarkIncomplete: "Mark incomplete",
  actionAddBefore: "Add before",
  actionAddAfter: "Add after",
  actionDeleteSelected: "Delete selected",
  actionClearSelection: "Clear selection",
  actionMove: "Move to list",

  // Move todo to another list
  moveTodoTitle: "Move to list",
  moveTodoSelectList: "Select a list",
  moveCurrentList: "current",
  moveFailed: "Failed to move todo",

  // Action bar
  actionBarTitle: "Quick Actions",
  actionBarUserLevel: "My preferences",
  actionBarWorkspaceLevel: "Workspace default",
  actionBarSiteLevel: "Site default",
  actionBarSaveUser: "Save for me",
  actionBarSaveWorkspace: "Save as workspace default",
  actionBarResetUser: "Reset to default",

  // User preferences
  userPrefsRealtimeTransport: "Realtime Transport",
  userPrefsRealtimeAuto: "Auto (WebSocket → SSE fallback)",
  userPrefsRealtimeWs: "WebSocket only",
  userPrefsRealtimeSse: "Server-Sent Events only",
  userPrefsRealtimeNone: "No sync (refresh button only)",
  userPrefsRealtimeHint:
    'WebSocket is more efficient; SSE works through strict proxies. "No sync" disables realtime entirely — use the refresh button instead.',
  refreshList: "Refresh list",
  userPrefsWorkspaceFavicon: "Use current workspace icon as favicon",
  userPrefsWorkspaceFaviconHint:
    "When a workspace has no icon, Glint generates a letter favicon from its name.",
  userPrefsDetailedStatus: "Show detailed task status",
  userPrefsDetailedStatusHint:
    "Display the number of completed and uncompleted tasks in the top right corner.",
  globalPrefsTitle: "Global Personal Preferences",
  personalAvatarIcon: "Use my avatar as personal workspace icon",
  personalAvatarIconHint:
    "Use your personal avatar as the icon and favicon for your personal workspace.",
  completeSoundEnabled: "Play sound on complete",
  completeSoundEnabledHint: "Enable to play a sound when a todo is completed.",
  completeSoundUrl: "Sound file URL",
  completeSoundUrlPlaceholder: "https://example.com/done.mp3",
  completeSoundTest: "Test",
  collapseSidebar: "Collapse sidebar",
  tzSearchPlaceholder: "Search timezone or offset...",
  tzNoMatch: "No match",

  // Selection bar
  selectionCount: "{count} selected",

  // Comments dialog
  commentsTitle: "Comments",
  commentsLoading: "Loading comments...",
  commentsEmpty: "No comments yet.",
  commentsPlaceholder: "Write a comment...",

  // Space switcher
  selectSpaceTitle: "Switch Workspace",
  selectSpaceSubtitle: "Select a workspace to switch to.",
  selectSpacePersonal: "Personal",

  // Sidebar
  sidebarNewSet: "New set",
  sidebarImportSet: "Import set",
  sidebarSetPlaceholder: "Set name...",
  sidebarSetSettings: "Set Settings",
  sidebarSettings: "Settings",

  // Share links
  shareManageLinks: "Manage Links",
  shareCopyLink: "Copy Link",
  shareCopied: "Copied!",
  sharedNotFound: "Share link not found or has been removed.",
  sharedGoHome: "Go to Glint",

  // Share link email gate
  sharedEmailRequired: "Email required",
  sharedEmailHint: "This link is restricted. Enter your email to continue.",
  sharedEmailDenied: "Your email does not have access to this link.",
  sharedEmailSubmit: "Continue",

  // Manage links dialog
  linksDialogTitle: "Share Links",
  linksDialogDesc:
    "Create links to share this set. Each link has its own permissions.",
  linksEmpty: "No share links yet.",
  linksCreateNew: "New Link",
  linksLinkNamePlaceholder: "e.g. Read-only for stakeholders",
  linksAllowedEmails: "Restrict to emails",
  linksAllowedEmailsPlaceholder: "a@x.com, b@x.com (empty = public)",
  linksPermView: "View",
  linksPermCreate: "Create",
  linksPermEdit: "Edit",
  linksPermComplete: "Complete",
  linksPermDelete: "Delete",
  linksPermComment: "Comment",
  linksPermReorder: "Reorder",
  linksReadOnly: "Read-only",
  linksFullAccess: "Full access",
  linksCustom: "Custom",
  linksDelete: "Delete link",
  linksDeleteConfirm: "Are you sure? Anyone using this link will lose access.",

  // Badge
  shareBadge: "Badge",
  shareBadgeDesc: "Embed in your README to show live progress.",
  shareBadgeStyle: "Style",
  shareBadgeLabel: "Label",
  shareBadgeColor: "Color",
  shareBadgeLabelColor: "Label Color",
  shareBadgeCopyMarkdown: "Copy Markdown",
  shareBadgeCopyUrl: "Copy Image URL",
  shareBadgeAutoColor: "auto (by progress)",

  // Todo List embed
  shareTodoList: "Todo List",
  shareTodoListDesc: "Embed a live checklist image in your README.",
  shareTodoListTheme: "Theme",
  shareTodoListWidth: "Width",
  shareTodoListFontSize: "Font Size",
  shareTodoListMaxItems: "Max Items",
  shareTodoListShowProgress: "Show progress",
  shareTodoListBgColor: "Background",
  shareTodoListTextColor: "Text Color",
  shareTodoListCheckColor: "Check Color",
  shareTodoListBorderColor: "Border Color",
  shareTodoListTitle: "Title",

  // Settings - Share Links tab
  settingsShareLinksTitle: "All Team Share Links",
  settingsShareLinksSet: "Set",
  settingsShareLinksName: "Name",
  settingsShareLinksPermissions: "Permissions",
  settingsShareLinksRestricted: "Restricted",
  settingsShareLinksPublic: "Public",

  // Set settings
  setAutoRenew: "Auto-renew daily",
  setAutoRenewHint:
    "Reset all completed todos to incomplete at the specified time each day.",
  setRenewTime: "Renew time",
  setTimezone: "Timezone",
  setTimezoneHint: "Leave empty to use the team's default timezone.",

  // Per-set display options
  setSplitCompleted: "Show completed separately",
  setSplitCompletedHint:
    "When enabled, completed root todos are shown in their own section.",
  completedSection: "Completed ({count})",
  incompleteSection: "Incomplete ({count})",
  selectionMode: "Multi-select mode",
  collapseCompletedDefault: "Collapse completed todos by default",
  focusAfterCreate:
    "Keep typing after quick add (turn off to focus the new todo)",
  focusOnOpen: "Focus quick add when opening a list",

  // Global timezone
  settingsDefaultTimezone: "Default Timezone",

  // Settings page
  settingsTitle: "Settings",
  settingsTabBranding: "Workspace settings",
  copyTeamId: "Copy team ID",
  settingsLoadFailed: "Could not load settings. Please try again.",
  appConfigDenied:
    "You don’t have permission to view or change the app configuration.",
  retry: "Retry",
  settingsTabPreferences: "Preferences",
  settingsTabAppConfig: "App Config",
  settingsLoadingSettings: "Loading settings...",
  settingsSaveSuccess: "Saved.",

  // Settings - Branding
  brandingSiteTitle: "Site Branding",
  brandingSiteName: "Site Name",
  brandingLogoUrl: "Logo URL",
  brandingAccentColor: "Accent Color",
  brandingDefaults: "Applies only to this workspace.",
  brandingDefaultSetName: "Default Set Name",

  // Settings - Permissions
  permissionsTitle: "Permission Rules",
  permissionsViewOnly: "You can view permissions but cannot edit them.",
  permissionsScope: "Scope",
  permissionsScopeGlobal: "Global (team-wide)",
  permissionsScopeSet: "Set: {name}",
  permissionsSetOverrideHint:
    "Per-set overrides take priority over global rules. Owners always have full access.",
  permissionsHeaderPermission: "Permission",
  permissionsHeaderCoOwner: "Co-owner",
  permissionsHeaderAdmin: "Admin",
  permissionsHeaderMember: "Member",
  permissionsSave: "Save Permissions",
  permissionsReset: "Reset to Defaults",

  // Settings - App Config
  appConfigPrismOAuth: "Prism OAuth",
  appConfigPrismBaseUrl: "Prism Base URL",
  appConfigClientId: "Client ID",
  appConfigUsePkce: "Use PKCE (public client)",
  appConfigUsePkceHint:
    "Enable for public clients (no secret). Disable for confidential clients.",
  appConfigClientSecret: "Client Secret",
  appConfigRedirectUri: "Redirect URI",
  appConfigSessionTtl: "Session Duration (seconds)",
  appConfigSessionTtlHint:
    "How long a login session lasts. Set to 0 to use the OAuth provider's default.",
  appConfigAccessControl: "Access Control",
  appConfigAllowedTeamId: "Allowed Team ID",
  appConfigAllowedTeamIdHint:
    "Supports multiple team IDs separated by comma, semicolon, or spaces.",
  appConfigAllowedTeamIdEnvHint:
    "Set via ALLOWED_TEAM_ID environment variable. Cannot be changed here.",
  appConfigOwnerTeamId: "Admin Team ID",
  appConfigOwnerTeamIdHint:
    "Required. Only owners of these teams can manage app configuration, site branding and permission registration. Separate IDs with commas, semicolons or spaces.",
  appConfigWelcomeMessage: "Welcome Message",
  appConfigWelcomeMessageHint:
    "Shown once to every user right after they sign in. Leave empty to disable.",
  welcomeDialogTitle: "Welcome",
  welcomeDialogDismiss: "Got it",
  appConfigActionBarDefaults: "Default Quick Actions",
  appConfigActionBarDefaultsHint:
    "Actions shown in the quick-action bar for all users by default. Users and workspace admins can override this.",
  appConfigUserProfileCacheTtl: "User Profile Cache (seconds)",
  appConfigUserProfileCacheTtlHint:
    "How long to cache resolved display names and avatars from Prism. Set to 0 to always fetch live. Default: 86400 (1 day).",
  appConfigRegisterPermissions: "Register Permissions",
  appConfigRegisterPermissionsHint:
    "Push Glint's exported cross-app OAuth scopes to Prism so they show with friendly titles on the consent screen. Requires a client secret and `allow_self_register_permissions` on the Prism app.",
  appConfigRegisterPermissionsButton: "Register with Prism",
  appConfigRegisterPermissionsRunning: "Registering…",
  appConfigRegisterPermissionsResult:
    "Registered {ok} of {total} scope(s). {failed} failed.",
  appConfigRegisterPermissionsAllOk: "All {total} scope(s) registered.",
  appConfigRegisterPermissionsError: "Registration failed: {error}",

  // Permission labels
  permLabel_manage_settings: "Manage workspace settings",
  permDesc_manage_settings:
    "Edit the accent colour, default list name, time zone and member list creation rules",
  permLabel_manage_permissions: "Manage Permissions",
  permDesc_manage_permissions: "Edit permission rules",
  permLabel_manage_sets: "Manage Sets",
  permDesc_manage_sets: "Create, rename, delete, reorder todo sets",
  permLabel_manage_set_links: "Manage Set Links",
  permDesc_manage_set_links: "Manage set share links and badges",
  permLabel_create_todos: "Create Todos",
  permDesc_create_todos: "Add new todos",
  permLabel_edit_own_todos: "Edit Own Todos",
  permDesc_edit_own_todos: "Edit todos they created",
  permLabel_edit_any_todo: "Edit Any Todo",
  permDesc_edit_any_todo: "Edit todos created by others",
  permLabel_delete_own_todos: "Delete Own Todos",
  permDesc_delete_own_todos: "Delete todos they created",
  permLabel_delete_any_todo: "Delete Any Todo",
  permDesc_delete_any_todo: "Delete todos created by others",
  permLabel_complete_any_todo: "Complete Any Todo",
  permDesc_complete_any_todo: "Toggle completion on others' todos",
  permLabel_add_subtodos: "Add Sub-todos",
  permDesc_add_subtodos: "Create nested sub-todos",
  permLabel_assign_todos: "Assign Todos",
  permDesc_assign_todos: "Assign todos to team members (or yourself)",
  permLabel_reorder_todos: "Reorder Todos",
  permDesc_reorder_todos: "Drag to reorder todos",
  permLabel_comment: "Comment",
  permDesc_comment: "Add comments to todos",
  permLabel_delete_own_comments: "Delete Own Comments",
  permDesc_delete_own_comments: "Delete comments they posted",
  permLabel_delete_any_comment: "Delete Any Comment",
  permDesc_delete_any_comment: "Delete comments by others",
  permLabel_view_todos: "View Todos",
  permDesc_view_todos: "View todos in a set",

  // Not authorized page
  notAuthorizedTitle: "Not Authorized",
  notAuthorizedDesc: "You don't have access to this workspace.",
  notAuthorizedGoHome: "Go to home",

  // Confirmations
  confirmDeleteTodo:
    "Are you sure you want to delete this item? This action cannot be undone.",
  confirmBulkDelete:
    "Are you sure you want to delete {count} selected items? This action cannot be undone.",
  confirmDeleteSet:
    "Are you sure you want to delete this set and all its items? This action cannot be undone.",
  confirmDeleteComment: "Are you sure you want to delete this comment?",
  confirmResetPermissions:
    "Are you sure you want to reset permissions to defaults? All custom permissions for this scope will be lost.",

  // Password input

  // Theme switcher
  themeLabel: "Theme",
  languageLabel: "Language",

  // Settings - Branding (extra)
  settingsTeamId: "Team ID",

  // Keyboard navigation
  keyboardNav: "Keyboard shortcuts",
  keyboardNavHint:
    "Press ? outside a text field to view or change list shortcuts.",
  keyboardSectionMove: "Move",
  keyboardSectionAct: "Act",
  keyboardSectionLists: "Lists",
  keyboardMoveNext: "Next todo",
  keyboardMovePrev: "Previous todo",
  keyboardMoveFirst: "First todo",
  keyboardMoveLast: "Last todo",
  keyboardCollapse: "Collapse or expand",
  keyboardComplete: "Toggle complete",
  keyboardEdit: "Rename todo",
  keyboardCreate: "New todo",
  keyboardAddAfter: "New todo below",
  keyboardAddChild: "New sub-todo",
  keyboardAssign: "Assign…",
  keyboardComment: "Comments",
  keyboardMoveToList: "Move to list",
  keyboardDelete: "Delete todo",
  keyboardNextSet: "Next list",
  keyboardPrevSet: "Previous list",
  keyboardSelect: "Select or deselect",
  keyboardSearch: "Search lists, workspaces and actions",
  keyboardHelp: "Show this help",
  keyboardHelpHint: "Press ? anywhere outside a text field.",
  keyboardDialogHint:
    "Click a key to record a new single-key shortcut. Fixed keys always work.",
  keyboardSectionFixed: "Always available",
  keyboardFixedArrowsMove: "Move between todos",
  keyboardFixedEsc: "Close or clear selection",
  keyboardFixedMenu: "Open row menu",
  keyboardRecording: "Press a key…",
  keyboardRecordingHint: "Press Esc to cancel, Tab to leave.",
  keyboardEditKey: "Change shortcut for {action}",
  keyboardResetKey: "Reset {action} to default",
  keyboardResetAll: "Reset all to defaults",
  keyboardSave: "Save",
  keyboardSaving: "Saving…",
  keyboardCancel: "Cancel",
  keyboardDirty: "Unsaved changes",
  keyboardSaved: "Keyboard shortcuts saved",
  keyboardConflict: "Already used by “{action}”.",
  keyboardKeyNotAllowed:
    "That key isn't available. Use a single letter, number, symbol, Space or Enter.",
  keyboardModifierBlocked:
    "Modifier combinations aren't supported. Press a single key.",
  keyboardOr: "or",

  // Command palette
  cmdPlaceholder: "Search lists, workspaces or actions…",
  cmdGroupSpaces: "Workspaces",
  cmdToggleTheme: "Toggle theme",
  cmdPrefixes: "Search prefixes",
  cmdPrefixHint: "Start a Ctrl+K search with a prefix to limit its scope.",
  cmdPrefixError: "Use a different ASCII punctuation mark for each scope.",
  cmdGroupSets: "Lists",
  cmdGroupActions: "Actions",
  cmdNoResults: "Nothing matches “{query}”.",
  cmdCollapseAll: "Collapse all",
  duplicateSibling: "A todo with this title already exists at this level.",
  duplicateSetName:
    "A list with this name already exists in this workspace. Choose another name.",
  teamSpaces: "Team",
  cmdExpandAll: "Expand all",

  // Batch and feedback
  batchUpdated: "{count} updated",
  batchPartial: "{ok} updated, {failed} failed",
  saveFailed: "Could not save.",
  deleteFailed: "Could not delete.",
  moveFailedGeneric: "Could not move.",
  settingsNavPreferences: "Preferences",
  settingsNavActionBar: "Quick actions",
  settingsNavBranding: "Workspace settings",
  settingsNavPermissions: "Permissions",
  settingsNavShareLinks: "Share links",
  settingsNavAppConfig: "App config",
  authSignInNote:
    "Sign-in is handled by Prism, the team's identity server. Your password never reaches Glint.",
  authPointLists: "Lists and sub-todos, shared with the team",
  authPointAssign: "Assign a todo to several people at once",
  authPointRealtime: "Changes arrive live, and the keyboard does the rest",
  allowMemberCreateSets:
    "Let members create lists without the manage-lists permission",
  allowMemberCreateSetsHint:
    "The manage-lists permission still lets owners and co-owners do everything.",
  notFoundTitle: "Page not found",
  notFoundDesc: "That page doesn't exist, or it moved somewhere else.",
  sidebarWidthLabel: "Sidebar width",
  commentSendHint: "Ctrl+Enter sends",
};
