import { Field, Input, Spinner, Switch } from "@fluentui/react-components";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ColorPickerInput,
  PageHeader,
  SettingsCard,
  SettingsPage,
} from "@siiway/ui-react";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";
import { queryKeys } from "../../lib/queryKeys";
import { useNotify } from "../../lib/toast";
import { useDraft } from "../../hooks/useDraft";
import { isPersonalSpace } from "../../hooks/useSpaces";
import { TimezoneSelector } from "../dialogs/TimezoneSelector";
import type { TeamSettings } from "../../types";
import { SettingsSaveFooter } from "./SettingsSaveFooter";

export function BrandingSection({ spaceId }: { spaceId: string }) {
  const { t } = useI18n();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const isPersonal = isPersonalSpace(spaceId);
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.teamSettings(spaceId),
    queryFn: () => api.teamSettings(spaceId),
    staleTime: 60_000,
  });

  const { draft, setDraft, reset, dirty } = useDraft<TeamSettings>(
    data?.settings,
  );

  const save = useMutation({
    mutationFn: (patch: Partial<TeamSettings>) =>
      api.patchTeamSettings(spaceId, patch),
    onSuccess: (result) => {
      queryClient.setQueryData(queryKeys.teamSettings(spaceId), result);
      notify.success(t.settingsSaveSuccess);
    },
    onError: () => notify.error(t.saveFailed),
  });

  if (isLoading || !draft) {
    return (
      <div className="glint-center">
        <Spinner size="small" label={t.settingsLoadingSettings} />
      </div>
    );
  }

  return (
    <SettingsPage>
      <PageHeader title={t.settingsTabBranding} />

      <SettingsCard
        title={t.brandingSiteTitle}
        description={t.brandingDefaults}
      >
        <div className="glint-section-body">
          <Field label={t.brandingSiteName}>
            <Input
              value={draft.site_name}
              onChange={(_, value) =>
                setDraft({ ...draft, site_name: value.value })
              }
            />
          </Field>

          <Field label={t.brandingLogoUrl}>
            <Input
              value={draft.site_logo_url}
              onChange={(_, value) =>
                setDraft({ ...draft, site_logo_url: value.value })
              }
            />
          </Field>
          {draft.site_logo_url && (
            <img
              className="glint-logo-preview"
              src={draft.site_logo_url}
              alt=""
            />
          )}

          <Field label={t.brandingAccentColor}>
            <ColorPickerInput
              value={draft.accent_color || null}
              onChange={(value) =>
                setDraft({ ...draft, accent_color: value ?? "" })
              }
            />
          </Field>

          <Field label={t.brandingDefaultSetName}>
            <Input
              value={draft.default_set_name}
              onChange={(_, value) =>
                setDraft({ ...draft, default_set_name: value.value })
              }
            />
          </Field>

          <Field label={t.settingsDefaultTimezone} hint={t.setTimezoneHint}>
            <TimezoneSelector
              value={draft.default_timezone}
              onChange={(timezone) =>
                setDraft({ ...draft, default_timezone: timezone })
              }
              placeholder="UTC"
            />
          </Field>

          {!isPersonal && (
            <>
              <Field label={t.settingsTeamId}>
                <Input value={spaceId} readOnly />
              </Field>

              <Switch
                label={t.allowMemberCreateSets}
                checked={draft.allow_member_create_sets}
                onChange={(_, value) =>
                  setDraft({
                    ...draft,
                    allow_member_create_sets: value.checked,
                  })
                }
              />
              <p className="glint-hint">{t.allowMemberCreateSetsHint}</p>
            </>
          )}
        </div>

        <SettingsSaveFooter
          dirty={dirty}
          saving={save.isPending}
          onDiscard={reset}
          onSave={() => {
            const patch: Partial<TeamSettings> = { ...draft };
            if (isPersonal) delete patch.allow_member_create_sets;
            save.mutate(patch);
          }}
        />
      </SettingsCard>
    </SettingsPage>
  );
}
