import { useMemo, useState } from "react";
import { Button, Field, Input, Switch } from "@fluentui/react-components";
import {
  PageHeader,
  SettingsCard,
  SettingsPage,
  SettingsRow,
} from "@siiway/ui-react";
import { useI18n } from "../../i18n";
import {
  DEFAULT_COMPLETE_SOUND_URL,
  useUserSettings,
} from "../../hooks/useUserSettings";
import { useNotify } from "../../lib/toast";
import { useDraft } from "../../hooks/useDraft";
import type { UserSettings } from "../../types";
import { SettingsSaveFooter } from "./SettingsSaveFooter";

export function PreferencesSection() {
  const { t } = useI18n();
  const notify = useNotify();
  const { settings, update } = useUserSettings();
  const initial = useMemo(
    () => ({
      ...settings,
      collapse_completed: settings.collapse_completed ?? false,
      focus_after_create: settings.focus_after_create ?? true,
      focus_on_open: settings.focus_on_open ?? false,
      complete_sound_url:
        settings.complete_sound_url?.trim() || DEFAULT_COMPLETE_SOUND_URL,
    }),
    [settings],
  );

  const {
    draft: rawDraft,
    setDraft,
    reset,
    dirty,
  } = useDraft<UserSettings>(initial);
  const draft = rawDraft ?? initial;
  const soundUrl = draft.complete_sound_url ?? DEFAULT_COMPLETE_SOUND_URL;
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await update({
        complete_sound_enabled: draft.complete_sound_enabled ?? false,
        complete_sound_url: soundUrl.trim() || DEFAULT_COMPLETE_SOUND_URL,
        workspace_favicon: draft.workspace_favicon ?? false,
        detailed_status: draft.detailed_status ?? false,
        personal_avatar_icon: draft.personal_avatar_icon ?? false,
        keyboard_nav: draft.keyboard_nav !== false,
        collapse_completed: draft.collapse_completed ?? false,
        focus_after_create: draft.focus_after_create !== false,
        focus_on_open: draft.focus_on_open ?? false,
        realtime_transport: draft.realtime_transport ?? "auto",
      });
      notify.success(t.settingsSaveSuccess);
    } catch {
      notify.error(t.saveFailed);
    } finally {
      setBusy(false);
    }
  };

  const set = (patch: Partial<UserSettings>) =>
    setDraft({ ...draft, ...patch });

  return (
    <SettingsPage>
      <PageHeader title={t.settingsTabPreferences} />

      <SettingsCard title={t.keyboardNav} description={t.keyboardNavHint}>
        <SettingsRow label={t.keyboardNav}>
          <Switch
            checked={draft.keyboard_nav !== false}
            onChange={(_, value) => set({ keyboard_nav: value.checked })}
          />
        </SettingsRow>
      </SettingsCard>

      <SettingsCard title={t.globalPrefsTitle}>
        <SettingsRow label={t.collapseCompletedDefault}>
          <Switch
            aria-label={t.collapseCompletedDefault}
            checked={draft.collapse_completed ?? false}
            onChange={(_, value) => set({ collapse_completed: value.checked })}
          />
        </SettingsRow>
        <SettingsRow label={t.focusAfterCreate}>
          <Switch
            aria-label={t.focusAfterCreate}
            checked={draft.focus_after_create !== false}
            onChange={(_, value) => set({ focus_after_create: value.checked })}
          />
        </SettingsRow>
        <SettingsRow label={t.focusOnOpen}>
          <Switch
            aria-label={t.focusOnOpen}
            checked={draft.focus_on_open ?? false}
            onChange={(_, value) => set({ focus_on_open: value.checked })}
          />
        </SettingsRow>
        <SettingsRow
          label={t.userPrefsDetailedStatus}
          description={t.userPrefsDetailedStatusHint}
        >
          <Switch
            checked={draft.detailed_status ?? false}
            onChange={(_, value) => set({ detailed_status: value.checked })}
          />
        </SettingsRow>
        <SettingsRow
          label={t.userPrefsWorkspaceFavicon}
          description={t.userPrefsWorkspaceFaviconHint}
        >
          <Switch
            checked={draft.workspace_favicon ?? false}
            onChange={(_, value) => set({ workspace_favicon: value.checked })}
          />
        </SettingsRow>
        <SettingsRow
          label={t.personalAvatarIcon}
          description={t.personalAvatarIconHint}
        >
          <Switch
            checked={draft.personal_avatar_icon ?? false}
            onChange={(_, value) =>
              set({ personal_avatar_icon: value.checked })
            }
          />
        </SettingsRow>
        <SettingsRow
          label={t.completeSoundEnabled}
          description={t.completeSoundEnabledHint}
        >
          <Switch
            checked={draft.complete_sound_enabled ?? false}
            onChange={(_, value) =>
              set({ complete_sound_enabled: value.checked })
            }
          />
        </SettingsRow>
        {draft.complete_sound_enabled && (
          <div className="glint-section-body">
            <Field label={t.completeSoundUrl}>
              <div className="glint-row">
                <Input
                  className="glint-grow"
                  value={soundUrl}
                  placeholder={t.completeSoundUrlPlaceholder}
                  onChange={(_, value) =>
                    set({ complete_sound_url: value.value })
                  }
                />
                <Button
                  appearance="secondary"
                  onClick={() => {
                    const url = soundUrl.trim() || DEFAULT_COMPLETE_SOUND_URL;
                    try {
                      void new Audio(url).play();
                    } catch {
                      // ignore
                    }
                  }}
                >
                  {t.completeSoundTest}
                </Button>
              </div>
            </Field>
          </div>
        )}
      </SettingsCard>

      <SettingsCard
        title={t.userPrefsRealtimeTransport}
        description={t.userPrefsRealtimeHint}
      >
        <div className="glint-section-body">
          <div className="glint-row">
            {(
              [
                ["auto", t.userPrefsRealtimeAuto],
                ["ws", t.userPrefsRealtimeWs],
                ["sse", t.userPrefsRealtimeSse],
                ["none", t.userPrefsRealtimeNone],
              ] as const
            ).map(([value, label]) => (
              <Button
                key={value}
                size="small"
                appearance={
                  (draft.realtime_transport ?? "auto") === value
                    ? "primary"
                    : "secondary"
                }
                onClick={() => set({ realtime_transport: value })}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      </SettingsCard>

      <SettingsSaveFooter
        dirty={dirty}
        saving={busy}
        onDiscard={reset}
        onSave={() => void save()}
      />
    </SettingsPage>
  );
}
