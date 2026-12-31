import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useRef,
  type ReactNode,
} from "react";
import {
  Avatar,
  Button,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Spinner,
} from "@fluentui/react-components";
import {
  CheckmarkRegular,
  ChevronUpDownRegular,
  KeyboardRegular,
  NavigationRegular,
  SearchRegular,
  SettingsRegular,
  SignOutRegular,
} from "@fluentui/react-icons";
import {
  AppShell,
  AppShellClose,
  MenuPanel,
  MenuPanelButton,
  MenuPanelDivider,
  MenuPanelHeader,
  MenuPanelRow,
  SearchButton,
  Segmented,
  ThemeSwitch,
  useSearchShortcut,
} from "@siiway/ui-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../lib/auth";
import { api } from "../../lib/client";
import { queryKeys } from "../../lib/queryKeys";
import { setAccentColor } from "../../lib/accent";
import { useI18n, type Locale } from "../../i18n";
import { useSpaces } from "../../hooks/useSpaces";
import { siteNameOf, useBranding } from "../../lib/branding";
import { useCompletionSound } from "../../hooks/useCompletionSound";
import { isHelpShortcut } from "../../utils/listKeys";
import { useSets } from "../../hooks/useSets";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useUserSettings } from "../../hooks/useUserSettings";
import { KeyboardHelp } from "../todo/KeyboardHelp";
import { SetTree } from "./SetTree";
import { SidebarResizer } from "./SidebarResizer";
import { CommandPalette } from "./CommandPalette";
import "./sidebar.css";

export const DRAWER_BELOW = 960;
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;
const WIDTH_KEY = "glint_sidebar_width";

function readWidth(): number {
  try {
    const raw = Number(localStorage.getItem(WIDTH_KEY));
    return raw >= MIN_WIDTH && raw <= MAX_WIDTH ? raw : 248;
  } catch {
    return 248;
  }
}

type ShellValue = {
  spaceId: string;
  setId: string;
  openDrawer: () => void;
  openPalette: () => void;
  openSet: (setId: string) => void;
  playCompletionSound: () => void;
  openHelp: () => void;
  topbarActions: ReactNode;
  setTopbarActions: (actions: ReactNode) => void;
  topbarTitle: string | null;
  setTopbarTitle: (title: string | null) => void;
  topbarMeta: string | null;
  setTopbarMeta: (meta: string | null) => void;
};

const ShellContext = createContext<ShellValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useShell(): ShellValue {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell must be used within Shell");
  return value;
}

export function Shell({ children }: { children: ReactNode }) {
  const { t, locale, setLocale } = useI18n();
  const { user, logout } = useAuth();
  const spaces = useSpaces();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    spaceId = "",
    setId = "",
    section,
  } = useParams<{
    spaceId: string;
    setId: string;
    section: string;
  }>();
  const inSettings = !!section;

  const { data: setsData } = useSets(spaceId || undefined);
  const { data: teamSettings } = useQuery({
    queryKey: queryKeys.teamSettings(spaceId),
    queryFn: () => api.teamSettings(spaceId),
    enabled: !!spaceId,
    staleTime: 300_000,
  });

  useEffect(() => {
    setAccentColor(teamSettings?.settings.accent_color);
  }, [teamSettings?.settings.accent_color]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFor, setDrawerFor] = useState(location.key);
  // A link followed from the drawer leaves it behind. Reconciled during render
  // so the drawer never paints open on the page it just navigated to.
  if (location.key !== drawerFor) {
    setDrawerFor(location.key);
    if (drawerOpen) setDrawerOpen(false);
  }
  const [accountOpen, setAccountOpen] = useState(false);
  const [spaceMenuOpen, setSpaceMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [width, setWidth] = useState(readWidth);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [topbarActions, setTopbarActions] = useState<ReactNode>(null);
  const [topbarTitle, setTopbarTitle] = useState<string | null>(null);
  const [topbarMeta, setTopbarMeta] = useState<string | null>(null);
  const [topbarTitleOpen, setTopbarTitleOpen] = useState(false);
  useSearchShortcut(setPaletteOpen, { slash: true });
  const playCompletionSound = useCompletionSound();
  const isMobile = useIsMobile();
  const swipeRef = useRef<{
    x: number;
    y: number;
    tracking: boolean;
  } | null>(null);
  useEffect(() => {
    if (!isMobile) return;
    const THRESHOLD = 60;
    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0]!;
      const target =
        event.target instanceof Element
          ? event.target
          : event.target instanceof Node
            ? event.target.parentElement
            : null;
      if (
        target?.closest(
          'input, textarea, select, [contenteditable="true"], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]',
        )
      ) {
        swipeRef.current = null;
        return;
      }
      swipeRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        tracking: true,
      };
    };
    const onMove = (event: TouchEvent) => {
      const swipe = swipeRef.current;
      if (!swipe?.tracking || event.touches.length !== 1) return;
      const touch = event.touches[0]!;
      const dx = touch.clientX - swipe.x;
      const dy = touch.clientY - swipe.y;
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 24) {
        swipe.tracking = false;
        return;
      }
      if (Math.abs(dx) > 12) event.preventDefault();
    };
    const onEnd = (event: TouchEvent) => {
      const swipe = swipeRef.current;
      swipeRef.current = null;
      if (!swipe?.tracking) return;
      const touch = event.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - swipe.x;
      const dy = touch.clientY - swipe.y;
      if (Math.abs(dy) > Math.abs(dx)) return;
      if (drawerOpen && dx < -THRESHOLD) setDrawerOpen(false);
      else if (!drawerOpen && dx > THRESHOLD) setDrawerOpen(true);
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd, { passive: true });
    window.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [isMobile, drawerOpen]);
  useEffect(() => {
    function showHelp(event: KeyboardEvent) {
      if (
        !isHelpShortcut(event) ||
        document.querySelector(
          '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]',
        )
      )
        return;
      event.preventDefault();
      setHelpOpen(true);
    }
    window.addEventListener("keydown", showHelp);
    return () => window.removeEventListener("keydown", showHelp);
  }, []);

  const currentSpace = spaces.find((space) => space.id === spaceId) ?? null;
  const siteName = siteNameOf(useBranding());
  const { settings } = useUserSettings();
  const personalSpace = spaces.find((space) => space.kind === "personal");
  const personalAvatar = settings.personal_avatar_icon
    ? personalSpace?.avatarUrl
    : undefined;
  const spaceAvatar = (space: { kind: string; avatarUrl?: string }) =>
    space.kind === "personal" && settings.personal_avatar_icon
      ? (personalAvatar ?? user?.avatarUrl)
      : space.avatarUrl;

  const openSet = (targetSetId: string) => {
    if (!spaceId) return;
    setDrawerOpen(false);
    navigate(
      `/space/${encodeURIComponent(spaceId)}/set/${encodeURIComponent(targetSetId)}`,
    );
  };

  const { personal, teams } = useMemo(
    () => ({
      personal: spaces.filter((space) => space.kind === "personal"),
      teams: spaces.filter((space) => space.kind === "team"),
    }),
    [spaces],
  );

  const settingsPath = `/space/${encodeURIComponent(spaceId)}/settings/preferences`;
  const settingsActive = location.pathname.startsWith(
    `/space/${encodeURIComponent(spaceId)}/settings`,
  );

  const roleText = currentSpace
    ? currentSpace.kind === "personal"
      ? t.selectSpacePersonal
      : currentSpace.role
    : "";

  const spaceButton = (space: (typeof spaces)[number]) => (
    <MenuPanelButton
      key={space.id}
      icon={space.id === spaceId ? <CheckmarkRegular /> : undefined}
      onClick={() => {
        setSpaceMenuOpen(false);
        navigate(`/space/${encodeURIComponent(space.id)}`);
      }}
    >
      <span className="glint-row">
        <Avatar
          name={space.name}
          image={spaceAvatar(space) ? { src: spaceAvatar(space) } : undefined}
          size={24}
          shape="circular"
        />
        {space.name}
      </span>
    </MenuPanelButton>
  );

  const sidebar = (
    <div className="glint-sidebar">
      <div className="glint-sidebar-brand">
        <Popover
          open={spaceMenuOpen}
          onOpenChange={(_, data) => setSpaceMenuOpen(data.open)}
          positioning={{ position: "below", align: "start", offset: 6 }}
          trapFocus
        >
          <PopoverTrigger disableButtonEnhancement>
            <Button
              appearance="subtle"
              className="glint-brand-button"
              aria-label={t.selectSpaceTitle}
            >
              <Avatar
                name={currentSpace?.name ?? siteName}
                image={
                  currentSpace && spaceAvatar(currentSpace)
                    ? { src: spaceAvatar(currentSpace) }
                    : undefined
                }
                size={28}
                shape="circular"
              />
              <span className="glint-brand-text">
                <span className="glint-brand-name">
                  {currentSpace?.name ?? siteName}
                </span>
                <span className="glint-brand-sub">{roleText}</span>
              </span>
              <ChevronUpDownRegular className="glint-chevron" />
            </Button>
          </PopoverTrigger>
          <MenuPanel>
            <MenuPanelHeader
              title={t.selectSpaceTitle}
              subtitle={t.selectSpaceSubtitle}
            />
            <MenuPanelDivider />
            {personal.length > 0 && (
              <>
                <p className="glint-menu-label">{t.selectSpacePersonal}</p>
                {personal.map(spaceButton)}
              </>
            )}
            {teams.length > 0 && (
              <>
                <MenuPanelDivider />
                <p className="glint-menu-label">{t.teamSpaces}</p>
                {teams.map(spaceButton)}
              </>
            )}
          </MenuPanel>
        </Popover>
        <AppShellClose label={t.collapseSidebar} />
      </div>

      <div className="glint-sidebar-search">
        <SearchButton
          className="glint-search-full"
          label={t.keyboardSearch}
          onClick={() => setPaletteOpen(true)}
        />
      </div>

      <div className="glint-sidebar-scroll">
        <SetTree
          spaceId={spaceId}
          sets={setsData?.sets ?? []}
          selectedSetId={inSettings ? "" : setId}
          onOpenSet={openSet}
        />
      </div>

      <div className="glint-nav-foot">
        <button
          type="button"
          className="glint-nav-item"
          onClick={() => setHelpOpen(true)}
        >
          <KeyboardRegular className="glint-nav-item-icon" />
          <span className="glint-nav-item-text">{t.keyboardNav}</span>
        </button>
        <Link
          to={settingsPath}
          className={`glint-nav-item${settingsActive ? " is-active" : ""}`}
          onClick={() => setDrawerOpen(false)}
        >
          <SettingsRegular className="glint-nav-item-icon" />
          <span className="glint-nav-item-text">{t.sidebarSettings}</span>
        </Link>

        <Popover
          open={accountOpen}
          onOpenChange={(_, data) => setAccountOpen(data.open)}
          positioning={{
            position: "above",
            align: "start",
            matchTargetSize: "width",
            offset: 6,
          }}
          trapFocus
        >
          <PopoverTrigger disableButtonEnhancement>
            <Button appearance="subtle" className="glint-account-button">
              <Avatar
                name={user?.displayName || user?.username}
                image={user?.avatarUrl ? { src: user.avatarUrl } : undefined}
                size={24}
              />
              <span className="glint-account-text">
                <span className="glint-account-name">
                  {user?.displayName || user?.username}
                </span>
                <span className="glint-account-sub">
                  {user?.username ? `@${user.username}` : ""}
                </span>
              </span>
              <ChevronUpDownRegular className="glint-chevron" />
            </Button>
          </PopoverTrigger>
          <MenuPanel>
            <MenuPanelHeader
              title={user?.displayName || user?.username || ""}
              subtitle={user?.username ? `@${user.username}` : undefined}
            />
            <MenuPanelDivider />
            <MenuPanelRow label={t.themeLabel}>
              <ThemeSwitch label={t.themeLabel} />
            </MenuPanelRow>
            <MenuPanelRow label={t.languageLabel}>
              <Segmented<Locale>
                label={t.languageLabel}
                value={locale}
                onChange={(next) => setLocale(next)}
                options={[
                  { value: "en", label: "English", content: "EN" },
                  { value: "zh", label: "中文", content: "中文" },
                ]}
              />
            </MenuPanelRow>
            <MenuPanelDivider />
            <MenuPanelButton
              icon={<SignOutRegular />}
              onClick={() => {
                void logout();
              }}
            >
              {t.signOut}
            </MenuPanelButton>
          </MenuPanel>
        </Popover>
      </div>
    </div>
  );

  const header = (
    <div className="glint-topbar">
      <Button
        appearance="subtle"
        icon={<NavigationRegular />}
        aria-label={t.todoOpenSets}
        onClick={() => setDrawerOpen(true)}
      />
      {topbarTitle ? (
        <Popover
          open={topbarTitleOpen}
          onOpenChange={(_, data) => setTopbarTitleOpen(data.open)}
          positioning={{ position: "below", align: "start", offset: 6 }}
          trapFocus
        >
          <PopoverTrigger disableButtonEnhancement>
            <Button
              appearance="subtle"
              className="glint-topbar-title-button"
              aria-label={topbarTitle}
            >
              <span className="glint-topbar-title">{topbarTitle}</span>
            </Button>
          </PopoverTrigger>
          <PopoverSurface className="glint-topbar-meta">
            <span className="glint-topbar-meta-title">{topbarTitle}</span>
            {topbarMeta && (
              <span className="glint-topbar-meta-text">{topbarMeta}</span>
            )}
          </PopoverSurface>
        </Popover>
      ) : (
        <span className="glint-topbar-title">
          {currentSpace?.name ?? siteName}
        </span>
      )}
      {topbarActions}
      <Button
        appearance="subtle"
        icon={<SearchRegular />}
        aria-label={t.keyboardSearch}
        onClick={() => {
          setPaletteOpen(true);
        }}
      />
    </div>
  );

  const value: ShellValue = {
    spaceId,
    setId,
    openDrawer: () => setDrawerOpen(true),
    openPalette: () => {
      setPaletteOpen(true);
    },
    openSet,
    openHelp: () => setHelpOpen(true),
    playCompletionSound,
    topbarActions,
    setTopbarActions,
    topbarTitle,
    setTopbarTitle,
    topbarMeta,
    setTopbarMeta,
  };

  return (
    <ShellContext value={value}>
      <AppShell
        sidebar={sidebar}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        drawerBelow={DRAWER_BELOW}
        headerOnlyWithDrawer
        header={header}
        sidebarWidth={width}
      >
        <div className="glint-page">
          <SidebarResizer
            width={width}
            min={MIN_WIDTH}
            max={MAX_WIDTH}
            drawerBelow={DRAWER_BELOW}
            onWidth={(next) => {
              setWidth(next);
              try {
                localStorage.setItem(WIDTH_KEY, String(next));
              } catch {
                // ignore
              }
            }}
          />
          {children}
        </div>
        {paletteOpen && <CommandPalette open onOpenChange={setPaletteOpen} />}
      </AppShell>
      <KeyboardHelp open={helpOpen} onClose={() => setHelpOpen(false)} />
    </ShellContext>
  );
}

export function CenterSpinner({ label }: { label?: string }) {
  return (
    <div className="glint-center">
      <Spinner
        size="large"
        label={label}
        labelPosition={label ? "below" : undefined}
      />
    </div>
  );
}
