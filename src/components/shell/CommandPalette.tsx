import { useState } from "react";
import {
  FolderRegular,
  KeyboardRegular,
  SettingsRegular,
} from "@fluentui/react-icons";
import {
  CommandPalette as ListSearch,
  type CommandItem,
} from "@siiway/ui-react";
import { useParams, useNavigate } from "react-router-dom";
import { Avatar } from "@fluentui/react-components";
import { useSets } from "../../hooks/useSets";
import { useSpaces } from "../../hooks/useSpaces";
import { useI18n } from "../../i18n";
import { useShell } from "./Shell";

type PaletteKind = "set" | "space" | "settings" | "help";

type PaletteItem = CommandItem<{ kind: PaletteKind }>;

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
  const needle = query.trim().normalize("NFKC").toLowerCase();

  const sets: PaletteItem[] = (data?.sets ?? [])
    .filter((set) => matches(set.name, needle))
    .map((set) => ({
      id: `set:${set.id}`,
      title: set.name,
      icon: <FolderRegular />,
      subtitle: set.id === setId ? t.cmdCurrentSet : undefined,
      data: { kind: "set" },
    }));

  const actions: PaletteItem[] = [];
  const push = (item: PaletteItem) => {
    const title = typeof item.title === "string" ? item.title : "";
    const subtitle = typeof item.subtitle === "string" ? item.subtitle : "";
    if (!needle || matches(title, needle) || matches(subtitle, needle)) {
      actions.push(item);
    }
  };
  for (const space of spaces) {
    if (space.id === spaceId) continue;
    push({
      id: `space:${space.id}`,
      title: space.name,
      icon: (
        <Avatar
          name={space.name}
          image={space.avatarUrl ? { src: space.avatarUrl } : undefined}
          size={24}
          shape="square"
        />
      ),
      subtitle: t.selectSpaceTitle,
      data: { kind: "space" },
    });
  }
  push({
    id: "action:settings",
    title: t.sidebarSettings,
    icon: <SettingsRegular />,
    data: { kind: "settings" },
  });
  push({
    id: "action:help",
    title: t.keyboardNav,
    icon: <KeyboardRegular />,
    data: { kind: "help" },
  });

  const groups = [
    { label: t.cmdGroupSets, items: sets },
    { label: t.cmdGroupActions, items: actions },
  ];
  const hasItems = sets.length > 0 || actions.length > 0;

  return (
    <ListSearch
      open={open}
      onOpenChange={onOpenChange}
      query={query}
      onQueryChange={setQuery}
      placeholder={t.cmdPlaceholder}
      groups={groups}
      loading={isLoading}
      empty={
        isLoading && !hasItems
          ? t.loading
          : needle && !hasItems
            ? tf(t.cmdNoResults, { query: query.trim() })
            : t.cmdStartHint
      }
      onSelect={(item) => {
        const kind = item.data?.kind;
        onOpenChange(false);
        if (kind === "set") {
          const id = item.id.slice("set:".length);
          navigate(
            `/space/${encodeURIComponent(spaceId)}/set/${encodeURIComponent(id)}`,
          );
          return;
        }
        if (kind === "space") {
          const id = item.id.slice("space:".length);
          navigate(`/space/${encodeURIComponent(id)}`);
          return;
        }
        if (kind === "settings") {
          navigate(
            `/space/${encodeURIComponent(spaceId)}/settings/preferences`,
          );
          return;
        }
        if (kind === "help") openHelp();
      }}
    />
  );
}
