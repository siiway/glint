import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { SideNav, type SideNavGroup } from "@siiway/ui-react";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";
import { queryKeys } from "../../lib/queryKeys";

import { PreferencesSection } from "./PreferencesSection";
import { ActionBarSection } from "./ActionBarSection";
import { BrandingSection } from "./BrandingSection";
import { PermissionsSection } from "./PermissionsSection";
import { ShareLinksSection } from "./ShareLinksSection";
import { AppConfigSection } from "./AppConfigSection";

export type SettingsSectionId =
  | "preferences"
  | "actionbar"
  | "branding"
  | "permissions"
  | "sharelinks"
  | "appconfig";

export function SettingsRoute() {
  const { t } = useI18n();
  const { spaceId = "", section } = useParams<{
    spaceId: string;
    section: string;
  }>();

  const { data: permissions } = useQuery({
    queryKey: queryKeys.permissions(spaceId),
    queryFn: () => api.permissions(spaceId),
    enabled: !!spaceId,
    staleTime: 60_000,
  });

  const isPersonal = spaceId.startsWith("personal:");
  const role = permissions?.role ?? "member";
  const canManage = isPersonal || role === "owner" || role === "co-owner";
  const canManageAppConfig = !isPersonal && role === "owner";

  const active = (section ?? "preferences") as SettingsSectionId;

  const groups: SideNavGroup[] = useMemo(() => {
    const items = [
      {
        label: t.settingsNavPreferences,
        to: `/space/${encodeURIComponent(spaceId)}/settings/preferences`,
        end: true,
      },
      {
        label: t.settingsNavActionBar,
        to: `/space/${encodeURIComponent(spaceId)}/settings/actionbar`,
        end: true,
      },
      {
        label: t.settingsNavShareLinks,
        to: `/space/${encodeURIComponent(spaceId)}/settings/sharelinks`,
        end: true,
      },
    ];
    if (canManage) {
      items.push({
        label: t.settingsNavBranding,
        to: `/space/${encodeURIComponent(spaceId)}/settings/branding`,
        end: true,
      });
      items.push({
        label: t.settingsNavPermissions,
        to: `/space/${encodeURIComponent(spaceId)}/settings/permissions`,
        end: true,
      });
    }
    if (canManageAppConfig) {
      items.push({
        label: t.settingsNavAppConfig,
        to: `/space/${encodeURIComponent(spaceId)}/settings/appconfig`,
        end: true,
      });
    }
    return [{ items }];
  }, [spaceId, t, canManage, canManageAppConfig]);

  return (
    <div className="glint-settings">
      <aside className="glint-settings-nav">
        <SideNav
          label={t.settingsTitle}
          groups={groups}
          onNavigate={() => undefined}
        />
      </aside>
      <div className="glint-settings-body">
        {active === "branding" && canManage ? (
          <BrandingSection spaceId={spaceId} />
        ) : active === "permissions" && canManage ? (
          <PermissionsSection spaceId={spaceId} />
        ) : active === "sharelinks" ? (
          <ShareLinksSection spaceId={spaceId} />
        ) : active === "appconfig" && canManageAppConfig ? (
          <AppConfigSection />
        ) : active === "actionbar" ? (
          <ActionBarSection spaceId={spaceId} />
        ) : (
          <PreferencesSection />
        )}
      </div>
    </div>
  );
}
