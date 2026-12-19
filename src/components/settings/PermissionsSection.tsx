import { useMemo, useState } from "react";
import { Button, Spinner, Switch, Tooltip } from "@fluentui/react-components";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  PageHeader,
  SettingsCard,
  SettingsPage,
  SettingsToast,
  SettingsTable,
  Select,
  useConfirm,
  useToastMessage,
} from "@siiway/ui-react";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";
import { queryKeys } from "../../lib/queryKeys";
import type { PermissionsMatrix } from "../../types";

const ROLES = ["admin", "member"] as const;

export function PermissionsSection({ spaceId }: { spaceId: string }) {
  const { t, tf } = useI18n();
  const queryClient = useQueryClient();
  const { confirm, confirmDialog } = useConfirm();
  const { message, showMsg } = useToastMessage();

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.permissions(spaceId),
    queryFn: () => api.permissions(spaceId),
    staleTime: 60_000,
  });
  const { data: setsData } = useQuery({
    queryKey: queryKeys.sets(spaceId),
    queryFn: () => api.listSets(spaceId),
    staleTime: 60_000,
  });

  const [scope, setScope] = useState("global");
  const [edits, setEdits] = useState<Record<string, PermissionsMatrix>>({});

  const effective: PermissionsMatrix = useMemo(() => {
    if (!data) return {};
    const base = edits["global"] ?? data.global;
    if (scope === "global") return base;
    const overrides = data.sets[scope] ?? {};
    return {
      admin: { ...(base.admin ?? {}), ...(overrides.admin ?? {}) },
      member: { ...(base.member ?? {}), ...(overrides.member ?? {}) },
    };
  }, [data, edits, scope]);

  const saving = useMutation({
    mutationFn: async () => {
      const target = scope === "global" ? "global" : `set:${scope}`;
      const permissions: {
        role: string;
        permission: string;
        allowed: boolean;
      }[] = [];
      for (const role of ROLES) {
        for (const key of data?.keys ?? []) {
          permissions.push({
            role,
            permission: key,
            allowed: effective[role]?.[key] ?? false,
          });
        }
      }
      await api.savePermissions(spaceId, { scope: target, permissions });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.permissions(spaceId),
      });
      setEdits({});
      showMsg("success", t.settingsSaveSuccess);
    },
    onError: () => showMsg("error", t.saveFailed),
  });

  const resetting = useMutation({
    mutationFn: () =>
      api.resetPermissions(
        spaceId,
        scope === "global" ? "global" : `set:${scope}`,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.permissions(spaceId),
      });
      setEdits({});
      showMsg("success", t.settingsSaveSuccess);
    },
    onError: () => showMsg("error", t.saveFailed),
  });

  if (isLoading || !data) {
    return (
      <div className="glint-center">
        <Spinner size="small" label={t.settingsLoadingSettings} />
      </div>
    );
  }

  const canManage = data.role === "owner" || data.role === "co-owner";

  const toggle = (role: string, key: string) => {
    const next = {
      ...effective,
      [role]: { ...effective[role], [key]: !effective[role]?.[key] },
    };
    setEdits((prev) => ({ ...prev, [scope]: next }));
  };

  const label = (key: string) =>
    (t as unknown as Record<string, string>)[`permLabel_${key}`] ?? key;
  const description = (key: string) =>
    (t as unknown as Record<string, string>)[`permDesc_${key}`] ?? "";

  return (
    <SettingsPage>
      <PageHeader title={t.permissionsTitle} />
      <SettingsToast message={message} />

      <SettingsCard
        title={t.permissionsScope}
        description={t.permissionsSetOverrideHint}
        action={
          <div className="glint-row">
            <Select
              value={scope}
              onChange={(_, value) => {
                setScope(value.value);
              }}
            >
              <option value="global">{t.permissionsScopeGlobal}</option>
              {(setsData?.sets ?? []).map((set) => (
                <option key={set.id} value={set.id}>
                  {tf(t.permissionsScopeSet, { name: set.name })}
                </option>
              ))}
            </Select>
          </div>
        }
      >
        <SettingsTable>
          <table className="glint-table">
            <thead>
              <tr>
                <th>{t.permissionsHeaderPermission}</th>
                <th>{t.permissionsHeaderCoOwner}</th>
                <th>{t.permissionsHeaderAdmin}</th>
                <th>{t.permissionsHeaderMember}</th>
              </tr>
            </thead>
            <tbody>
              {(data.keys as string[]).map((key) => (
                <tr key={key}>
                  <td>
                    <Tooltip
                      content={description(key)}
                      relationship="description"
                    >
                      <div className="glint-perm">
                        <span className="glint-perm-label">{label(key)}</span>
                        <code className="glint-muted">{key}</code>
                      </div>
                    </Tooltip>
                  </td>
                  <td>
                    <Switch checked disabled />
                  </td>
                  {ROLES.map((role) => (
                    <td key={role}>
                      <Switch
                        checked={effective[role]?.[key] ?? false}
                        disabled={!canManage}
                        aria-label={`${label(key)} ${role}`}
                        onChange={() => toggle(role, key)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </SettingsTable>
        <div className="glint-section-foot">
          <Button
            appearance="secondary"
            disabled={!canManage || resetting.isPending || saving.isPending}
            onClick={() => {
              void (async () => {
                const ok = await confirm({
                  title: t.permissionsReset,
                  body: t.confirmResetPermissions,
                  confirmLabel: t.permissionsReset,
                });
                if (ok) resetting.mutate();
              })();
            }}
          >
            {t.permissionsReset}
          </Button>
          <Button
            appearance="primary"
            disabled={!canManage || saving.isPending || resetting.isPending}
            icon={saving.isPending ? <Spinner size="tiny" /> : undefined}
            onClick={() => saving.mutate()}
          >
            {t.permissionsSave}
          </Button>
        </div>
      </SettingsCard>

      {confirmDialog}
    </SettingsPage>
  );
}
