import { useState } from "react";
import {
  FolderRegular,
  PersonRegular,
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
import { useSets } from "../../hooks/useSets";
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

  const workspaces: PaletteItem[] = spaces
    .filter((space) => space.id !== spaceId && matches(space.name, needle))
    .map((space) => ({
      id: `space:${space.id}`,
      title: space.name,
      icon: (
        <Avatar
          name={space.name}
          image={space.avatarUrl ? { src: space.avatarUrl } : undefined}
          size={24}
          shape="circular"
        />
      ),
      data: () => navigate(`/space/${encodeURIComponent(space.id)}`),
    }));
  const commands = [
    {
      key: "assignedToMe",
      icon: <PersonRegular />,
      run: () => navigate(`${base}/assigned`),
      aliases: "assigned to me",
    },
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
    { id: "sets", label: `${t.cmdGroupSets}  ${prefixes.sets}`, items: sets },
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
  const loading = isLoading && (!scope || scope === "sets");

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
