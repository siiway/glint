import { useMemo, useState } from "react";
import { Button, Spinner, Switch } from "@fluentui/react-components";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  PageHeader,
  SettingsCard,
  SettingsPage,
  SettingsToast,
  SettingsTable,
  Select,
  useToastMessage,
} from "@siiway/ui-react";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";
import { queryKeys } from "../../lib/queryKeys";
import type { PermissionsMatrix } from "../../types";

const ROLES = ["admin", "member"] as const;

function sameMatrix(
  left: PermissionsMatrix,
  right: PermissionsMatrix,
  keys: string[],
) {
  return ROLES.every((role) =>
    keys.every(
      (key) => Boolean(left[role]?.[key]) === Boolean(right[role]?.[key]),
    ),
  );
}

export function PermissionsSection({ spaceId }: { spaceId: string }) {
  const { t, tf } = useI18n();
  const queryClient = useQueryClient();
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
  const scopeKey = scope === "global" ? "global" : `set:${scope}`;

  const storedEffective: PermissionsMatrix = useMemo(() => {
    if (!data) return {};
    if (scope === "global") return data.global;
    const overrides = data.sets[scope] ?? {};
    return {
      admin: { ...(data.global.admin ?? {}), ...(overrides.admin ?? {}) },
      member: { ...(data.global.member ?? {}), ...(overrides.member ?? {}) },
    };
  }, [data, scope]);

  const effective: PermissionsMatrix = {
    admin: { ...storedEffective.admin, ...edits[scopeKey]?.admin },
    member: { ...storedEffective.member, ...edits[scopeKey]?.member },
  };

  const canManage = data?.role === "owner" || data?.role === "co-owner";
  const keys = (data?.keys ?? []) as string[];
  const defaultEffective = scope === "global" ? data?.defaults : data?.global;
  const isDefault =
    !!defaultEffective && sameMatrix(effective, defaultEffective, keys);
  const dirty = !sameMatrix(effective, storedEffective, keys);

  const saving = useMutation({
    mutationFn: async (variables: {
      scopeKey: string;
      permissions: {
        role: string;
        permission: string;
        allowed: boolean;
      }[];
    }) => {
      await api.savePermissions(spaceId, {
        scope: variables.scopeKey,
        permissions: variables.permissions,
      });
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.permissions(spaceId),
      });
      setEdits((prev) => {
        if (!(variables.scopeKey in prev)) return prev;
        const next = { ...prev };
        delete next[variables.scopeKey];
        return next;
      });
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

  const resetToDefaults = () => {
    if (!defaultEffective) return;
    const changes: Record<string, Record<string, boolean>> = {};
    for (const role of ROLES) {
      const diff: Record<string, boolean> = {};
      for (const key of keys) {
        const value = Boolean(defaultEffective[role]?.[key]);
        if (value !== Boolean(storedEffective[role]?.[key])) diff[key] = value;
      }
      if (Object.keys(diff).length > 0) changes[role] = diff;
    }
    setEdits((prev) => {
      const next = { ...prev };
      if (Object.keys(changes).length === 0) delete next[scopeKey];
      else next[scopeKey] = changes as PermissionsMatrix;
      return next;
    });
  };

  const toggle = (role: string, key: string) => {
    setEdits((prev) => {
      const changes = { ...prev[scopeKey]?.[role] };
      const value = !effective[role]?.[key];
      if (value === Boolean(storedEffective[role]?.[key])) delete changes[key];
      else changes[key] = value;
      return { ...prev, [scopeKey]: { ...prev[scopeKey], [role]: changes } };
    });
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
              {keys.map((key) => (
                <tr key={key}>
                  <td>
                    <div className="glint-perm">
                      <span className="glint-perm-label">{label(key)}</span>
                      <span className="glint-muted">{description(key)}</span>
                    </div>
                  </td>
                  <td>
                    <Switch checked disabled />
                  </td>
                  {ROLES.map((role) => (
                    <td key={role}>
                      <Switch
                        checked={effective[role]?.[key] ?? false}
                        disabled={!canManage || saving.isPending}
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
            disabled={!canManage || isDefault || saving.isPending}
            onClick={resetToDefaults}
          >
            {t.permissionsReset}
          </Button>
          <Button
            appearance="primary"
            disabled={!canManage || !dirty || saving.isPending}
            icon={saving.isPending ? <Spinner size="tiny" /> : undefined}
            onClick={() => {
              const permissions: {
                role: string;
                permission: string;
                allowed: boolean;
              }[] = [];
              for (const role of ROLES) {
                for (const key of keys) {
                  permissions.push({
                    role,
                    permission: key,
                    allowed: effective[role]?.[key] ?? false,
                  });
                }
              }
              saving.mutate({ scopeKey, permissions });
            }}
          >
            {t.permissionsSave}
          </Button>
        </div>
      </SettingsCard>
    </SettingsPage>
  );
}
