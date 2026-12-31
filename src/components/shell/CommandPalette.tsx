import { useState } from "react";
import {
  FolderRegular,
  WeatherMoonRegular,
  WeatherSunnyRegular,
  KeyboardRegular,
  SettingsRegular,
} from "@fluentui/react-icons";
import {
  CommandPalette as ListSearch,
  type CommandItem,
  useUiThemeMode,
} from "@siiway/ui-react";
import { useParams, useNavigate } from "react-router-dom";
import { Avatar } from "@fluentui/react-components";
import { useQueries } from "@tanstack/react-query";
import { useSets } from "../../hooks/useSets";
import { api } from "../../lib/client";
import { queryKeys } from "../../lib/queryKeys";
import { useSpaces } from "../../hooks/useSpaces";
import { useI18n } from "../../i18n";
import { useShell } from "./Shell";
import en from "../../i18n/en";
import zh from "../../i18n/zh";
import { useUserSettings } from "../../hooks/useUserSettings";
import { parseSearch, prefixesFor } from "../../../shared/searchPrefixes";

type PaletteItem = CommandItem<() => void>;

function matches(text: string, needle: string) {
  return text.normalize("NFKC").toLowerCase().includes(needle);
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, tf } = useI18n();
  const { spaceId = "", setId } = useParams();
  const { data, isLoading } = useSets(spaceId);
  const spaces = useSpaces();
  const { openHelp } = useShell();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { settings } = useUserSettings();
  const theme = useUiThemeMode();
  const dark = theme?.scheme === "dark";
  const prefixes = prefixesFor(settings.search_prefixes);
  const { needle, scope } = parseSearch(query, prefixes);
  const base = `/space/${encodeURIComponent(spaceId)}`;

  const sets: PaletteItem[] = (data?.sets ?? [])
    .filter((set) => set.id !== setId && matches(set.name, needle))
    .map((set) => ({
      id: `set:${set.id}`,
      title: set.name,
      icon: <FolderRegular />,
      data: () => navigate(`${base}/set/${encodeURIComponent(set.id)}`),
    }));

  const searchAll = settings.search_all_sets !== false;
  const otherSpaces = spaces.filter((space) => space.id !== spaceId);
  const otherSetQueries = useQueries({
    queries: otherSpaces.map((space) => ({
      queryKey: queryKeys.sets(space.id),
      queryFn: () => api.listSets(space.id),
      enabled: open && searchAll,
      staleTime: 30_000,
      retry: false,
    })),
  });
  const otherSets: PaletteItem[] = searchAll
    ? otherSpaces.flatMap((space, index) => {
        const list = otherSetQueries[index]?.data?.sets ?? [];
        return list
          .filter(
            (set) => matches(set.name, needle) || matches(space.name, needle),
          )
          .map((set) => ({
            id: `other-set:${space.id}:${set.id}`,
            icon: <FolderRegular />,
            title: (
              <span className="glint-palette-set-title">
                <Avatar
                  name={space.name}
                  image={space.avatarUrl ? { src: space.avatarUrl } : undefined}
                  size={16}
                  shape="circular"
                />
                <span>{space.name}</span>
                <span className="glint-palette-slash" aria-hidden>
                  /
                </span>
                <span>{set.name}</span>
              </span>
            ),
            data: () =>
              navigate(
                `/space/${encodeURIComponent(space.id)}/set/${encodeURIComponent(set.id)}`,
              ),
          }));
      })
    : [];

  const workspaces: PaletteItem[] = spaces
    .filter((space) => space.id !== spaceId && matches(space.name, needle))
    .map((space) => ({
      id: `space:${space.id}`,
      title: (
        <span className="glint-palette-space-title">
          <span>{space.name}</span>
          {space.kind === "personal" && (
            <span className="glint-palette-badge">{t.selectSpacePersonal}</span>
          )}
        </span>
      ),
      icon: (
        <Avatar
          name={space.name}
          image={
            space.kind === "personal" && settings.personal_avatar_icon
              ? space.avatarUrl
                ? { src: space.avatarUrl }
                : undefined
              : space.avatarUrl
                ? { src: space.avatarUrl }
                : undefined
          }
          size={24}
          shape="circular"
        />
      ),
      data: () => navigate(`/space/${encodeURIComponent(space.id)}`),
    }));
  const commands = [
    {
      key: "sidebarSettings",
      icon: <SettingsRegular />,
      run: () => navigate(`${base}/settings/preferences`),
      aliases: "preferences 偏好",
    },
    {
      key: "keyboardNav",
      icon: <KeyboardRegular />,
      run: openHelp,
      aliases: "help 帮助",
    },
    {
      key: "cmdToggleTheme",
      icon: dark ? <WeatherSunnyRegular /> : <WeatherMoonRegular />,
      run: () => theme?.setMode(dark ? "light" : "dark"),
      aliases: "theme switch theme 主题切换 light dark 亮色 暗色 浅色 深色",
    },
  ] as const;
  const actions: PaletteItem[] = commands
    .filter(({ key, aliases }) =>
      [en[key], zh[key], aliases].some((text) => matches(text, needle)),
    )
    .map(({ key, icon, run }) => ({
      id: `action:${key}`,
      title: t[key],
      icon,
      data: run,
    }));

  const groups = [
    {
      id: "sets",
      label: `${t.cmdGroupSets}  ${prefixes.sets}`,
      items: [...sets, ...otherSets],
    },
    {
      id: "spaces",
      label: `${t.cmdGroupSpaces}  ${prefixes.spaces}`,
      items: workspaces,
    },
    {
      id: "actions",
      label: `${t.cmdGroupActions}  ${prefixes.actions}`,
      items: actions,
    },
  ].filter((group) => !scope || scope === group.id);
  const loading =
    (isLoading || otherSetQueries.some((query) => query.isLoading)) &&
    (!scope || scope === "sets");

  return (
    <ListSearch
      open={open}
      onOpenChange={onOpenChange}
      query={query}
      onQueryChange={setQuery}
      placeholder={t.cmdPlaceholder}
      groups={groups}
      loading={loading}
      empty={loading ? t.loading : tf(t.cmdNoResults, { query: query.trim() })}
      onSelect={(item) => {
        onOpenChange(false);
        item.data?.();
      }}
    />
  );
}
