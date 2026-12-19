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
  const [ws, setWs] = useState<{
    saved: ActionKey[] | null;
    keys: ActionKey[];
  }>(() => {
    const saved = loadWorkspaceActionBar(spaceId);
    return { saved, keys: saved ?? BUILTIN_SITE_DEFAULT };
  });
  const [savingUser, setSavingUser] = useState(false);
  const [resettingUser, setResettingUser] = useState(false);

  const wsSaved = ws.saved;
  const userDefault = wsSaved ?? siteDefault;
  const userSource = fromServer ?? userDefault;
  const [userDraft, setUserKeys] = useState<ActionKey[] | null>(null);
  const userKeys = userDraft ?? userSource;
  const wsKeys = ws.keys;
  const sameKeys = (left: ActionKey[], right: ActionKey[]) =>
    left.length === right.length && left.every((key) => right.includes(key));
  const userDirty = !sameKeys(userKeys, userSource);
  const userIsDefault = sameKeys(userKeys, userDefault);
  const wsIsDefault = sameKeys(wsKeys, siteDefault);
  const wsDirty = !sameKeys(wsKeys, wsSaved ?? siteDefault);

  const toggle = (list: ActionKey[], key: ActionKey) =>
    list.includes(key)
      ? list.filter((item) => item !== key)
      : ALL_ACTION_KEYS.filter((item) => item === key || list.includes(item));

  const saveUser = async () => {
    setSavingUser(true);
    try {
      await update({ action_bar: userIsDefault ? null : userKeys });
      setUserKeys(null);
      notify.success(t.settingsSaveSuccess);
    } catch {
      notify.error(t.saveFailed);
    } finally {
      setSavingUser(false);
    }
  };

  const resetUser = async () => {
    if (!fromServer) {
      setUserKeys(null);
      return;
    }
    setResettingUser(true);
    try {
      await update({ action_bar: null });
      setUserKeys(null);
    } catch {
      notify.error(t.saveFailed);
    } finally {
      setResettingUser(false);
    }
  };

  const resetWorkspace = () => {
    clearWorkspaceActionBar(spaceId);
    setWs({ saved: null, keys: siteDefault });
  };

  const saveWorkspace = () => {
    if (sameKeys(wsKeys, siteDefault)) {
      clearWorkspaceActionBar(spaceId);
      setWs({ saved: null, keys: siteDefault });
    } else {
      saveWorkspaceActionBar(spaceId, wsKeys);
      setWs({ saved: wsKeys, keys: wsKeys });
    }
    notify.success(t.settingsSaveSuccess);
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
              checked={userKeys.includes(key)}
              disabled={savingUser || resettingUser}
              onChange={() => {
                const next = toggle(userKeys, key);
                setUserKeys(sameKeys(next, userSource) ? null : next);
              }}
            />
          ))}
        </div>
        <div className="glint-section-foot">
          <Button
            appearance="secondary"
            disabled={userIsDefault || savingUser || resettingUser}
            onClick={() => void resetUser()}
          >
            {t.actionBarResetUser}
          </Button>
          <Button
            appearance="primary"
            disabled={!userDirty || savingUser || resettingUser}
            icon={savingUser ? <Spinner size="tiny" /> : undefined}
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
              onChange={() =>
                setWs((prev) => ({ ...prev, keys: toggle(prev.keys, key) }))
              }
            />
          ))}
        </div>
        <div className="glint-section-foot">
          <Button
            appearance="secondary"
            disabled={wsIsDefault}
            onClick={resetWorkspace}
          >
            {t.actionBarResetUser}
          </Button>
          <Button
            appearance="primary"
            disabled={!wsDirty}
            onClick={saveWorkspace}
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
