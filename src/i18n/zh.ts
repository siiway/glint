import type en from "./en";

const zh: typeof en = {
  // Common
  loading: "加载中...",
  saving: "保存中...",
  cancel: "取消",
  close: "关闭",
  back: "返回",
  delete: "删除",
  edit: "编辑",
  rename: "重命名",
  add: "添加",
  continue: "继续",

  // App token warning
  appTokenWarningTitle: "通过应用令牌访问",
  appTokenWarningBody:
    "本次会话使用的是由外部应用颁发的令牌，而非直接为您颁发。如果您未预期此情况，请立即退出登录。",

  // Auth / Login
  signingIn: "登录中...",
  signInWithPrism: "使用 Prism 登录",
  signOut: "退出登录",
  tagline: "简单好用的团队待办事项管理工具。",
  sessionExpiredTitle: "登录已过期",
  sessionExpiredBody:
    "当前页面输入仍保留。请先复制内容，然后点击按钮重新登录。",
  sessionExpiredGoLogin: "前往登录",

  // Login failed page
  loginFailedTitle: "登录失败",
  loginFailedTryAgain: "重试",
  loginFailedDescDefault: "无法完成登录，请重试。",
  loginFailedDescStateMismatch: "登录请求已过期或不匹配，请重新发起登录。",
  loginFailedDescProviderDenied: "身份提供方拒绝了本次登录请求。",
  loginFailedDescNotAuthorized: "您的账号不属于本站点允许的任何团队。",
  loginFailedDescExchangeFailed: "无法验证身份提供方返回的登录信息，请重试。",
  loginFailedDescNetworkError: "无法连接到服务器，请检查网络后重试。",

  // Footer
  footerGitHub: "GitHub",
  footerLicenseName: "GNU GPL v3.0",

  // Init page
  initWelcome: "欢迎使用 Glint",
  initConfigSubtitle: "配置您的 Prism 身份提供商和应用设置。",
  initConfirmSubtitle: "确认配置并初始化数据库。",
  initPrismOAuth: "Prism OAuth 配置",
  initPrismBaseUrl: "Prism 基础 URL",
  initPrismBaseUrlHint: "您的 Prism 身份服务器基础 URL。",
  initClientId: "客户端 ID",
  initClientIdHint: "来自 Prism 应用的 OAuth 客户端 ID。",
  initUsePkce: "使用 PKCE（公开客户端）",
  initUsePkceHint: "为公开客户端（无密钥）启用。为机密客户端（有密钥）禁用。",
  initClientSecret: "客户端密钥",
  initClientSecretHint: "机密客户端（非 PKCE）必填。",
  initRedirectUri: "重定向 URI",
  initRedirectUriHint:
    "必须与 Prism 中配置的重定向 URI 一致。默认为 {origin}/callback。",
  initAccessControl: "访问控制",
  initAllowedTeamId: "允许的团队 ID（可选）",
  initAllowedTeamIdPlaceholder: "team_a, team_b（留空则允许所有团队）",
  initAllowedTeamIdHint: "支持多个团队 ID，用逗号、分号或空格分隔。",
  initContinue: "继续",
  initReview: "确认配置",
  initAuthFlow: "认证方式",
  initPkceFlow: "PKCE（公开客户端）",
  initConfidentialFlow: "机密客户端（有密钥）",
  initAutoDetect: "（自动检测）",
  initAllTeams: "（所有团队）",
  initConfirmText:
    "这将创建数据库表并保存配置。您可以稍后在管理面板中修改这些设置。",
  initSettingUp: "正在设置...",
  initInitialize: "初始化",

  // Todo page
  todoPlaceholder: "有什么需要做的？",
  todoLoadingTodos: "加载待办事项...",
  todoEmpty: "还没有待办事项。在上方添加一个吧！",
  todoOpenSets: "打开分组",
  todoCreateSet: "创建一个待办分组以开始",
  todoSelectSet: "选择一个待办分组",
  todoSubTodoPlaceholder: "子任务标题...",
  todoItemCount: "{count} 个任务 | {count} 个任务",
  todoItemCountDetailed:
    "{count} 个任务 - {completed} 个已完成 - {incomplete} 个未完成 | {count} 个任务 - {completed} 个已完成 - {incomplete} 个未完成",
  todoImporting: "导入中...",
  todoImport: "导入",
  todoExport: "导出",
  transferImportTitle: "导入到当前分组",
  transferFormat: "格式",
  transferInsertAt: "插入位置",
  transferExportTitle: "从当前分组导出",
  transferIncludeComments: "包含评论",
  transferReplaceExisting: "替换现有任务",
  transferParseError: "解析失败，请检查格式。",
  transferExportFailed: "导出失败",
  transferImportFailed: "导入失败",
  transferCopyFailed: "复制失败",
  transferTodosCount: "任务：{count}",
  transferCommentsCount: "评论：{count}",
  transferPreviewPlaceholder: "解析内容后会在这里显示预览。",
  transferImportPlaceholder: "在这里粘贴 markdown/json/yaml 内容",
  transferExportPlaceholder: "点击导出以生成内容",
  transferGenerate: "导出",
  transferCopy: "复制",
  transferCopied: "已复制！",
  transferDownload: "下载",
  transferInsertTop: "插入到顶部",
  transferInsertBottom: "插入到底部",
  transferSetId: "分组 ID",
  transferSetName: "分组名称",
  transferSetNameRequired: "分组名称不能为空",

  // 从 Microsoft To Do 导入
  msTodoImport: "从 MS Todo 导入",
  msTodoTitle: "从 Microsoft To Do 导入",
  msTodoStep1: "首先，打开导出工具，将你的数据导出为 JSON：",
  msTodoStep2: "然后在下方上传导出的 JSON 文件。",
  msTodoSelectFile: "上传 JSON",
  msTodoParseError: "解析文件失败，请上传有效的 Microsoft To Do 备份 JSON。",
  msTodoNoLists: "文件中没有找到任何待办列表。",
  msTodoListsFound: "找到 {count} 个列表",
  msTodoItemsCount: "{count} 项",
  msTodoAppend: "追加到现有列表",
  msTodoTargetName: "导入后的列表名",
  msTodoUnsupportedWarning:
    "有 {count} 个任务包含 Glint 不支持的附件或图片，导入时将被忽略。",
  msTodoImporting: "正在导入 {current}/{total}：{name}",
  msTodoSourceNote: "导出工具开源地址：",

  // Context menu / actions
  actionAddSubTodo: "添加子任务",
  actionComments: "评论",
  actionSelectAll: "全选",
  actionAssign: "分配…",
  actionAssignSelf: "分配给我",
  actionUnassignSelf: "取消分配给我",
  // 分配选择器（GitHub 风格弹窗）
  assignTitle: "分配给",
  assignSearchPlaceholder: "搜索成员…",
  assignNoMembers: "未找到成员",
  // 置顶「分配给我」分类
  assignedToMe: "分配给我",
  assignedToMeCount: "{count} 项待办",
  assignedToMeEmpty: "暂无分配给你的待办",
  assignedToMeEmptyDesc: "所有列表中分配给你的待办都会显示在这里。",
  assignedToMeUnknownList: "未分组",
  assignedToMeOpenList: "打开列表",
  actionMarkComplete: "标记完成",
  actionMarkIncomplete: "标记未完成",
  actionAddBefore: "在上方添加",
  actionAddAfter: "在下方添加",
  actionDeleteSelected: "删除已选",
  actionClearSelection: "清除选择",
  actionMove: "移动到列表",

  // 移动待办到其他列表
  moveTodoTitle: "移动到列表",
  moveTodoSelectList: "选择列表",
  moveCurrentList: "当前",
  moveFailed: "移动待办失败",

  // Action bar
  actionBarTitle: "快捷操作",
  actionBarUserLevel: "我的偏好",
  actionBarWorkspaceLevel: "工作区默认",
  actionBarSiteLevel: "站点默认",
  actionBarSaveUser: "为我保存",
  actionBarSaveWorkspace: "设为工作区默认",
  actionBarResetUser: "重置为默认",

  // User preferences
  userPrefsRealtimeTransport: "实时同步传输方式",
  userPrefsRealtimeAuto: "自动（WebSocket → SSE 回退）",
  userPrefsRealtimeWs: "仅 WebSocket",
  userPrefsRealtimeSse: "仅服务器推送事件（SSE）",
  userPrefsRealtimeNone: "不同步（仅使用刷新按钮）",
  userPrefsRealtimeHint:
    'WebSocket 更高效；SSE 在严格代理环境下也能正常工作。"不同步" 完全禁用实时同步——使用刷新按钮代替。',
  refreshList: "刷新列表",
  userPrefsWorkspaceFavicon: "将当前工作区图标用作 favicon",
  userPrefsWorkspaceFaviconHint:
    "当工作区没有图标时，Glint 会根据工作区名称生成字母 favicon。",
  userPrefsDetailedStatus: "显示详细任务状态",
  userPrefsDetailedStatusHint: "在页面右上角显示已完成和未完成任务的具体数量。",
  globalPrefsTitle: "全局个人偏好",
  personalAvatarIcon: "将个人头像用作个人工作区图标",
  personalAvatarIconHint: "将您的个人头像用作个人工作区的图标和 favicon。",
  completeSoundEnabled: "完成时播放声音",
  completeSoundEnabledHint: "启用后在完成待办时播放提示音。",
  completeSoundUrl: "声音文件 URL",
  completeSoundUrlPlaceholder: "https://example.com/done.mp3",
  completeSoundTest: "试听",
  collapseSidebar: "折叠侧栏",
  tzSearchPlaceholder: "搜索时区或偏移量...",
  tzNoMatch: "无匹配",

  // Selection bar
  selectionCount: "已选择 {count} 项",

  // Comments dialog
  commentsTitle: "评论",
  commentsLoading: "加载评论...",
  commentsEmpty: "还没有评论。",
  commentsPlaceholder: "写一条评论...",

  // Space switcher
  selectSpaceTitle: "切换工作区",
  selectSpaceSubtitle: "选择要切换的工作区。",
  selectSpacePersonal: "个人",

  // Sidebar
  sidebarNewSet: "新建分组",
  sidebarImportSet: "导入分组",
  sidebarSetPlaceholder: "分组名称...",
  sidebarSetSettings: "分组设置",
  sidebarSettings: "设置",

  // Share links
  shareManageLinks: "管理链接",
  shareCopyLink: "复制链接",
  shareCopied: "已复制！",
  sharedNotFound: "分享链接未找到或已被移除。",
  sharedGoHome: "前往 Glint",

  // Share link email gate
  sharedEmailRequired: "需要邮箱验证",
  sharedEmailHint: "此链接受限。请输入您的邮箱以继续。",
  sharedEmailDenied: "您的邮箱没有访问此链接的权限。",
  sharedEmailSubmit: "继续",

  // Manage links dialog
  linksDialogTitle: "分享链接",
  linksDialogDesc: "创建链接来分享此分组。每个链接有独立的权限设置。",
  linksEmpty: "还没有分享链接。",
  linksCreateNew: "新建链接",
  linksLinkNamePlaceholder: "例如：仅供查看",
  linksAllowedEmails: "限制邮箱",
  linksAllowedEmailsPlaceholder: "a@x.com, b@x.com（留空 = 公开）",
  linksPermView: "查看",
  linksPermCreate: "创建",
  linksPermEdit: "编辑",
  linksPermComplete: "完成",
  linksPermDelete: "删除",
  linksPermComment: "评论",
  linksPermReorder: "排序",
  linksReadOnly: "只读",
  linksFullAccess: "完全访问",
  linksCustom: "自定义",
  linksDelete: "删除链接",
  linksDeleteConfirm: "确定要删除吗？使用此链接的人将失去访问权限。",

  // Badge
  shareBadge: "徽章",
  shareBadgeDesc: "嵌入到 README 中显示实时进度。",
  shareBadgeStyle: "样式",
  shareBadgeLabel: "标签",
  shareBadgeColor: "颜色",
  shareBadgeLabelColor: "标签颜色",
  shareBadgeCopyMarkdown: "复制 Markdown",
  shareBadgeCopyUrl: "复制图片 URL",
  shareBadgeAutoColor: "自动（按进度）",

  // Todo List embed
  shareTodoList: "待办清单",
  shareTodoListDesc: "在 README 中嵌入实时清单图片。",
  shareTodoListTheme: "主题",
  shareTodoListWidth: "宽度",
  shareTodoListFontSize: "字号",
  shareTodoListMaxItems: "最大条数",
  shareTodoListShowProgress: "显示进度",
  shareTodoListBgColor: "背景色",
  shareTodoListTextColor: "文字颜色",
  shareTodoListCheckColor: "勾选颜色",
  shareTodoListBorderColor: "边框颜色",
  shareTodoListTitle: "标题",

  // Settings - Share Links tab
  settingsShareLinksTitle: "团队所有分享链接",
  settingsShareLinksSet: "分组",
  settingsShareLinksName: "名称",
  settingsShareLinksPermissions: "权限",
  settingsShareLinksRestricted: "受限",
  settingsShareLinksPublic: "公开",

  // Set settings
  setAutoRenew: "每日自动续期",
  setAutoRenewHint: "每天在指定时间将所有已完成的待办事项重置为未完成。",
  setRenewTime: "续期时间",
  setTimezone: "时区",
  setTimezoneHint: "留空则使用团队默认时区。",

  // 分组显示选项
  setSplitCompleted: "将已完成与未完成分开显示",
  setSplitCompletedHint: "启用后，已完成的根任务会在单独的区域显示。",
  completedSection: "已完成 ({count})",

  // Global timezone
  settingsDefaultTimezone: "默认时区",

  // Settings page
  settingsTitle: "设置",
  settingsTabBranding: "品牌",
  settingsTabPreferences: "偏好",
  settingsTabAppConfig: "应用配置",
  settingsLoadingSettings: "加载设置...",
  settingsSaveSuccess: "保存成功。",

  // Settings - Branding
  brandingSiteTitle: "站点品牌",
  brandingSiteName: "站点名称",
  brandingLogoUrl: "Logo URL",
  brandingAccentColor: "强调色",
  brandingDefaults: "默认设置",
  brandingDefaultSetName: "默认分组名称",

  // Settings - Permissions
  permissionsTitle: "权限规则",
  permissionsViewOnly: "您可以查看权限但无法编辑。",
  permissionsScope: "范围",
  permissionsScopeGlobal: "全局（团队范围）",
  permissionsScopeSet: "分组：{name}",
  permissionsSetOverrideHint:
    "分组级覆盖优先于全局规则。所有者始终拥有全部权限。",
  permissionsHeaderPermission: "权限",
  permissionsHeaderCoOwner: "共同所有者",
  permissionsHeaderAdmin: "管理员",
  permissionsHeaderMember: "成员",
  permissionsSave: "保存权限",
  permissionsReset: "重置为默认",

  // Settings - App Config
  appConfigPrismOAuth: "Prism OAuth",
  appConfigPrismBaseUrl: "Prism 基础 URL",
  appConfigClientId: "客户端 ID",
  appConfigUsePkce: "使用 PKCE（公开客户端）",
  appConfigUsePkceHint: "为公开客户端（无密钥）启用。为机密客户端禁用。",
  appConfigClientSecret: "客户端密钥",
  appConfigRedirectUri: "重定向 URI",
  appConfigSessionTtl: "会话有效期（秒）",
  appConfigSessionTtlHint:
    "登录会话的持续时间。设为 0 则使用 OAuth 提供商的默认值。",
  appConfigAccessControl: "访问控制",
  appConfigAllowedTeamId: "允许的团队 ID",
  appConfigAllowedTeamIdHint: "支持多个团队 ID，用逗号、分号或空格分隔。",
  appConfigAllowedTeamIdEnvHint:
    "已通过 ALLOWED_TEAM_ID 环境变量设置，无法在此修改。",
  appConfigOwnerTeamId: "管理团队 ID",
  appConfigOwnerTeamIdHint:
    "只有这些团队的 owner 才能查看 / 修改应用配置以及注册权限。留空则回退为「允许的团队 ID」。支持多个团队 ID，用逗号、分号或空格分隔。",
  appConfigWelcomeMessage: "欢迎消息",
  appConfigWelcomeMessageHint: "在每位用户登录后向其展示一次。留空则禁用。",
  welcomeDialogTitle: "欢迎",
  welcomeDialogDismiss: "知道了",
  appConfigActionBarDefaults: "默认快捷操作",
  appConfigActionBarDefaultsHint:
    "所有用户的快捷操作栏默认显示的操作。用户和工作区管理员可以覆盖此设置。",
  appConfigUserProfileCacheTtl: "用户资料缓存时长（秒）",
  appConfigUserProfileCacheTtlHint:
    "从 Prism 解析的显示名称和头像的缓存时长。设为 0 则每次实时获取。默认值：86400（1 天）。",
  appConfigRegisterPermissions: "注册权限",
  appConfigRegisterPermissionsHint:
    "将 Glint 导出的跨应用 OAuth 权限范围推送到 Prism，使其在授权同意页显示为友好名称。需要在 Prism 应用上配置客户端密钥并启用 `allow_self_register_permissions`。",
  appConfigRegisterPermissionsButton: "注册到 Prism",
  appConfigRegisterPermissionsRunning: "注册中…",
  appConfigRegisterPermissionsResult:
    "已注册 {ok}/{total} 个权限。{failed} 个失败。",
  appConfigRegisterPermissionsAllOk: "全部 {total} 个权限均已注册。",
  appConfigRegisterPermissionsError: "注册失败：{error}",

  // Permission labels
  permLabel_manage_settings: "管理设置",
  permDesc_manage_settings: "编辑站点名称、Logo、品牌",
  permLabel_manage_permissions: "管理权限",
  permDesc_manage_permissions: "编辑权限规则",
  permLabel_manage_sets: "管理分组",
  permDesc_manage_sets: "创建、重命名、删除、排序待办分组",
  permLabel_manage_set_links: "管理分组链接",
  permDesc_manage_set_links: "管理分组分享链接与 badge",
  permLabel_create_todos: "创建任务",
  permDesc_create_todos: "添加新任务",
  permLabel_edit_own_todos: "编辑自己的任务",
  permDesc_edit_own_todos: "编辑自己创建的任务",
  permLabel_edit_any_todo: "编辑任意任务",
  permDesc_edit_any_todo: "编辑他人创建的任务",
  permLabel_delete_own_todos: "删除自己的任务",
  permDesc_delete_own_todos: "删除自己创建的任务",
  permLabel_delete_any_todo: "删除任意任务",
  permDesc_delete_any_todo: "删除他人创建的任务",
  permLabel_complete_any_todo: "完成任意任务",
  permDesc_complete_any_todo: "切换他人任务的完成状态",
  permLabel_add_subtodos: "添加子任务",
  permDesc_add_subtodos: "创建嵌套子任务",
  permLabel_assign_todos: "分配任务",
  permDesc_assign_todos: "将任务分配给团队成员（或自己）",
  permLabel_reorder_todos: "重新排序",
  permDesc_reorder_todos: "拖拽重新排序任务",
  permLabel_comment: "评论",
  permDesc_comment: "为任务添加评论",
  permLabel_delete_own_comments: "删除自己的评论",
  permDesc_delete_own_comments: "删除自己发布的评论",
  permLabel_delete_any_comment: "删除任意评论",
  permDesc_delete_any_comment: "删除他人的评论",
  permLabel_view_todos: "查看任务",
  permDesc_view_todos: "查看分组中的任务",

  // Not authorized page
  notAuthorizedTitle: "无访问权限",
  notAuthorizedDesc: "您没有访问此工作区的权限。",
  notAuthorizedGoHome: "返回首页",

  // Confirmations
  confirmDeleteTodo: "确定要删除此项目吗？此操作无法撤销。",
  confirmBulkDelete: "确定要删除 {count} 个选中的项目吗？此操作无法撤销。",
  confirmDeleteSet: "确定要删除此分组及其所有项目吗？此操作无法撤销。",
  confirmDeleteComment: "确定要删除此评论吗？",
  confirmResetPermissions:
    "确定要重置为默认权限吗？此范围的所有自定义权限将丢失。",

  // Password input

  // Theme switcher
  themeLabel: "主题",
  languageLabel: "语言",

  // Settings - Branding (extra)
  settingsTeamId: "团队 ID",

  // Keyboard navigation
  keyboardNav: "键盘快捷键",
  keyboardNavHint: "按 j 或 ↑ 上移，按 k 或 ↓ 下移。按 ? 查看帮助。",
  keyboardSectionMove: "移动",
  keyboardSectionAct: "操作",
  keyboardSectionLists: "列表",
  keyboardMoveNext: "下一条",
  keyboardMovePrev: "上一条",
  keyboardMoveFirst: "第一条",
  keyboardMoveLast: "最后一条",
  keyboardCollapse: "折叠或展开",
  keyboardComplete: "切换完成",
  keyboardEdit: "重命名",
  keyboardAddAfter: "在下方新建",
  keyboardAddChild: "新建子任务",
  keyboardAssign: "分配…",
  keyboardComment: "评论",
  keyboardMoveToList: "移动到其他列表",
  keyboardDelete: "删除任务",
  keyboardNextSet: "下一个列表",
  keyboardPrevSet: "上一个列表",
  keyboardSelect: "选中或取消选中",
  keyboardSearch: "搜索分组与快捷操作",
  keyboardHelp: "显示本帮助",
  keyboardHelpHint: "在输入框外按 ? 随时打开。",
  keyboardClose: "关闭",

  // Command palette
  cmdPlaceholder: "搜索分组或快捷操作…",
  cmdGroupSets: "列表",
  cmdGroupActions: "快捷操作",
  cmdNoResults: "没有匹配“{query}”的结果。",
  cmdStartHint: "暂无分组",
  cmdCollapseAll: "全部收起",
  duplicateSibling: "该层级已有同名任务。",
  duplicateSetName: "此工作区已有同名分组，请换个名称。",
  teamSpaces: "团队",
  cmdExpandAll: "全部展开",
  cmdCurrentSet: "当前列表",

  // Batch and feedback
  batchUpdated: "已更新 {count} 项",
  batchPartial: "{ok} 项成功，{failed} 项失败",
  saveFailed: "保存失败。",
  deleteFailed: "删除失败。",
  moveFailedGeneric: "移动失败。",
  settingsNavPreferences: "偏好",
  settingsNavActionBar: "快捷操作",
  settingsNavBranding: "品牌",
  settingsNavPermissions: "权限",
  settingsNavShareLinks: "分享链接",
  settingsNavAppConfig: "应用配置",
  authSignInNote: "登录由团队的 Prism 身份服务完成，你的密码不会经过 Glint。",
  authPointLists: "分组与子任务，和团队共享",
  authPointAssign: "一条任务可以同时分给多人",
  authPointRealtime: "改动实时到达，其余交给键盘",
  allowMemberCreateSets: "允许成员无需「管理分组」权限即可新建分组",
  allowMemberCreateSetsHint:
    "「管理分组」权限仍会授予所有者与副所有者全部操作。",
  notFoundTitle: "页面不存在",
  notFoundDesc: "该页面不存在，或已经移动。",
  sidebarWidthLabel: "侧栏宽度",
  commentSendHint: "Ctrl+Enter 发送",
};

export default zh;
