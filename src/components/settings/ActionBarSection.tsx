import { useMemo, useState } from "react";
import { Button, Checkbox, Spinner } from "@fluentui/react-components";
import {
  PageHeader,
  SettingsCard,
  SettingsPage,
  SettingsSubhead,
} from "@siiway/ui-react";
import { useI18n } from "../../i18n";
import { useUserSettings } from "../../hooks/useUserSettings";
import { useNotify } from "../../lib/toast";
import { useDraft } from "../../hooks/useDraft";
import {
  ALL_ACTION_KEYS,
  BUILTIN_SITE_DEFAULT,
  clearWorkspaceActionBar,
  loadWorkspaceActionBar,
  saveWorkspaceActionBar,
  type ActionKey,
} from "../../utils/actionBar";

export function ActionBarSection({ spaceId }: { spaceId: string }) {
  const { t } = useI18n();
  const notify = useNotify();
  const { settings, update } = useUserSettings();

  const labels = useMemo<Record<ActionKey, string>>(
    () => ({
      add_before: t.actionAddBefore,
      add_after: t.actionAddAfter,
      add_subtodo: t.actionAddSubTodo,
      edit: t.edit,
      complete: t.actionMarkComplete,
      assign_self: t.actionAssignSelf,
      assign: t.actionAssign,
      comment: t.actionComments,
      move: t.actionMove,
      delete: t.delete,
    }),
    [t],
  );

  const siteDefault = BUILTIN_SITE_DEFAULT;
  const fromServer = (settings.action_bar as ActionKey[] | null) ?? null;
  // `loadWorkspaceActionBar` reads storage and returns a fresh array, so the
  // fallback is resolved once per workspace, not on every render.
  const userSource = useMemo(
    () => fromServer ?? loadWorkspaceActionBar(spaceId) ?? siteDefault,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fromServer, spaceId],
  );
  const { draft: userKeys, setDraft: setUserKeys } =
    useDraft<ActionKey[]>(userSource);
  const [wsKeys, setWsKeys] = useState<ActionKey[]>(
    () => loadWorkspaceActionBar(spaceId) ?? siteDefault,
  );
  const [busy, setBusy] = useState(false);

  const toggle = (list: ActionKey[], key: ActionKey) =>
    list.includes(key) ? list.filter((item) => item !== key) : [...list, key];

  const saveUser = async () => {
    setBusy(true);
    try {
      await update({ action_bar: userKeys ?? [] });
      notify.success(t.settingsSaveSuccess);
    } catch {
      notify.error(t.saveFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsPage>
      <PageHeader title={t.actionBarTitle} />

      <SettingsCard title={t.actionBarUserLevel}>
        <div className="glint-section-body glint-checklist">
          {ALL_ACTION_KEYS.map((key) => (
            <Checkbox
              key={key}
              label={labels[key]}
              checked={userKeys?.includes(key) ?? false}
              onChange={() => setUserKeys(toggle(userKeys ?? [], key))}
            />
          ))}
        </div>
        <div className="glint-section-foot">
          <Button
            appearance="secondary"
            onClick={() => {
              void update({ action_bar: null })
                .then(() => undefined)
                .catch(() => notify.error(t.saveFailed));
            }}
          >
            {t.actionBarResetUser}
          </Button>
          <Button
            appearance="primary"
            disabled={busy}
            icon={busy ? <Spinner size="tiny" /> : undefined}
            onClick={() => void saveUser()}
          >
            {t.actionBarSaveUser}
          </Button>
        </div>
      </SettingsCard>

      <SettingsCard title={t.actionBarWorkspaceLevel}>
        <div className="glint-section-body glint-checklist">
          {ALL_ACTION_KEYS.map((key) => (
            <Checkbox
              key={key}
              label={labels[key]}
              checked={wsKeys.includes(key)}
              onChange={() => setWsKeys((prev) => toggle(prev, key))}
            />
          ))}
        </div>
        <div className="glint-section-foot">
          <Button
            appearance="secondary"
            onClick={() => {
              clearWorkspaceActionBar(spaceId);
              setWsKeys(siteDefault);
            }}
          >
            {t.actionBarResetUser}
          </Button>
          <Button
            appearance="primary"
            onClick={() => {
              saveWorkspaceActionBar(spaceId, wsKeys);
              notify.success(t.settingsSaveSuccess);
            }}
          >
            {t.actionBarSaveWorkspace}
          </Button>
        </div>
      </SettingsCard>

      <SettingsCard title={t.actionBarSiteLevel}>
        <SettingsSubhead>{t.appConfigActionBarDefaultsHint}</SettingsSubhead>
        <div className="glint-section-body">
          <div className="glint-chips">
            {siteDefault.map((key) => (
              <span key={key} className="glint-chip">
                {labels[key]}
              </span>
            ))}
          </div>
        </div>
      </SettingsCard>
    </SettingsPage>
  );
}
