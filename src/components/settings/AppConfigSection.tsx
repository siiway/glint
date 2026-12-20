import { useMemo, useState } from "react";
import {
  Button,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Spinner,
  Switch,
} from "@fluentui/react-components";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import {
  PageHeader,
  PasswordInput,
  SettingsCard,
  SettingsPage,
  SettingsSubhead,
} from "@siiway/ui-react";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";
import { ApiError } from "../../lib/http";
import { queryKeys } from "../../lib/queryKeys";
import { useNotify } from "../../lib/toast";
import { useDraft } from "../../hooks/useDraft";

import type { AppConfig } from "../../types";
import { SettingsSaveFooter } from "./SettingsSaveFooter";

function hasTeamIds(value: string): boolean {
  return value.split(/[\s,;]+/).some((part) => part !== "");
}

export function AppConfigSection() {
  const { t, tf } = useI18n();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const { spaceId = "" } = useParams<{ spaceId: string }>();

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: queryKeys.appConfig,
    queryFn: () => api.initConfig(),
    staleTime: 60_000,
    retry: false,
  });

  const normalized = useMemo<AppConfig | undefined>(() => {
    const config = data?.config;
    if (!config) return undefined;
    return {
      ...config,
      site_name: config.site_name ?? "",
      site_logo_url: config.site_logo_url ?? "",
      welcome_message: config.welcome_message ?? "",
      action_bar_defaults: config.action_bar_defaults ?? [],
      user_profile_cache_ttl: config.user_profile_cache_ttl ?? 86400,
    };
  }, [data?.config]);
  const { draft, setDraft, reset, dirty } = useDraft<AppConfig>(normalized);
  const [registerResult, setRegisterResult] = useState<{
    ok: boolean;
    message: string;
    failures?: { scope: string; error?: string }[];
  } | null>(null);

  const save = useMutation({
    mutationFn: (config: AppConfig) => api.saveInitConfig(config),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.appConfig }),
        queryClient.invalidateQueries({ queryKey: queryKeys.branding }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.permissions(spaceId),
        }),
      ]);
      notify.success(t.settingsSaveSuccess);
    },
    onError: (saveError) => {
      if (
        saveError instanceof ApiError &&
        (saveError.status === 403 || saveError.status === 401)
      ) {
        void Promise.all([
          queryClient.resetQueries({ queryKey: queryKeys.appConfig }),
          queryClient.invalidateQueries({
            queryKey: queryKeys.permissions(spaceId),
          }),
        ]);
        return;
      }
      notify.error(t.saveFailed);
    },
  });

  const register = useMutation({
    mutationFn: () => api.registerPermissions(),
    onSuccess: (result) => {
      const failures = result.results.filter((entry) => !entry.ok);
      if (result.failed === 0) {
        setRegisterResult({
          ok: true,
          message: tf(t.appConfigRegisterPermissionsAllOk, {
            total: result.total,
          }),
        });
      } else {
        setRegisterResult({
          ok: false,
          message: tf(t.appConfigRegisterPermissionsResult, {
            ok: result.registered,
            total: result.total,
            failed: result.failed,
          }),
          failures,
        });
      }
    },
    onError: (error) =>
      setRegisterResult({
        ok: false,
        message: tf(t.appConfigRegisterPermissionsError, {
          error: error instanceof Error ? error.message : String(error),
        }),
      }),
  });

  const denied =
    error instanceof ApiError && (error.status === 403 || error.status === 401);
  const ownerTeamValid = draft ? hasTeamIds(draft.owner_team_id ?? "") : false;

  if (isLoading && !isError) {
    return (
      <div className="glint-center">
        <Spinner size="small" label={t.settingsLoadingSettings} />
      </div>
    );
  }

  if (isError || !draft) {
    return (
      <SettingsPage>
        <PageHeader title={t.settingsTabAppConfig} />
        <SettingsCard title={t.settingsTabAppConfig}>
          <div className="glint-section-body">
            <MessageBar intent="error">
              <MessageBarBody>
                {denied ? t.appConfigDenied : t.settingsLoadFailed}
              </MessageBarBody>
            </MessageBar>
            <div className="glint-row">
              <Button
                appearance="secondary"
                disabled={isFetching}
                icon={isFetching ? <Spinner size="tiny" /> : undefined}
                onClick={() => void refetch()}
              >
                {t.retry}
              </Button>
            </div>
          </div>
        </SettingsCard>
      </SettingsPage>
    );
  }

  const set = (patch: Partial<AppConfig>) => setDraft({ ...draft, ...patch });

  return (
    <SettingsPage>
      <PageHeader title={t.settingsTabAppConfig} />

      <SettingsCard title={t.brandingSiteTitle}>
        <div className="glint-section-body">
          <Field label={t.brandingSiteName}>
            <Input
              value={draft.site_name ?? ""}
              onChange={(_, value) => set({ site_name: value.value })}
            />
          </Field>
          <Field label={t.brandingLogoUrl}>
            <Input
              value={draft.site_logo_url ?? ""}
              onChange={(_, value) => set({ site_logo_url: value.value })}
            />
          </Field>
          {draft.site_logo_url && (
            <img
              className="glint-logo-preview"
              src={draft.site_logo_url}
              alt=""
            />
          )}
        </div>
      </SettingsCard>

      <SettingsCard title={t.appConfigPrismOAuth}>
        <div className="glint-section-body">
          <Field label={t.appConfigPrismBaseUrl}>
            <Input
              value={draft.prism_base_url}
              onChange={(_, value) => set({ prism_base_url: value.value })}
            />
          </Field>
          <Field label={t.appConfigClientId}>
            <Input
              value={draft.prism_client_id}
              onChange={(_, value) => set({ prism_client_id: value.value })}
            />
          </Field>
          <Switch
            label={t.appConfigUsePkce}
            checked={draft.use_pkce}
            onChange={(_, value) => set({ use_pkce: value.checked })}
          />
          <p className="glint-hint">{t.appConfigUsePkceHint}</p>
          {!draft.use_pkce && (
            <Field label={t.appConfigClientSecret}>
              <PasswordInput
                value={draft.prism_client_secret}
                onChange={(_, value) =>
                  set({ prism_client_secret: value.value })
                }
              />
            </Field>
          )}
          <Field label={t.appConfigRedirectUri}>
            <Input
              value={draft.prism_redirect_uri}
              placeholder={`${window.location.origin}/callback`}
              onChange={(_, value) => set({ prism_redirect_uri: value.value })}
            />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard title={t.appConfigAccessControl}>
        <div className="glint-section-body">
          <Field
            label={t.appConfigAllowedTeamId}
            hint={
              draft.allowed_team_id_from_env
                ? t.appConfigAllowedTeamIdEnvHint
                : t.appConfigAllowedTeamIdHint
            }
          >
            <Input
              value={draft.allowed_team_id}
              disabled={draft.allowed_team_id_from_env}
              placeholder={t.initAllowedTeamIdPlaceholder}
              onChange={(_, value) => set({ allowed_team_id: value.value })}
            />
          </Field>
          <Field
            label={t.appConfigOwnerTeamId}
            hint={t.appConfigOwnerTeamIdHint}
          >
            <Input
              value={draft.owner_team_id}
              placeholder={t.initAllowedTeamIdPlaceholder}
              onChange={(_, value) => set({ owner_team_id: value.value })}
            />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard
        title={t.appConfigSessionTtl}
        description={t.appConfigSessionTtlHint}
      >
        <div className="glint-section-body">
          <Field label={t.appConfigSessionTtl}>
            <Input
              type="number"
              min={0}
              value={String(draft.session_ttl ?? 0)}
              onChange={(_, value) =>
                set({
                  session_ttl: Math.max(
                    0,
                    Number.parseInt(value.value, 10) || 0,
                  ),
                })
              }
            />
          </Field>
          <Field
            label={t.appConfigUserProfileCacheTtl}
            hint={t.appConfigUserProfileCacheTtlHint}
          >
            <Input
              type="number"
              min={0}
              value={String(draft.user_profile_cache_ttl ?? 86400)}
              onChange={(_, value) =>
                set({
                  user_profile_cache_ttl: Math.max(
                    0,
                    Number.parseInt(value.value, 10) || 0,
                  ),
                })
              }
            />
          </Field>
          <Field
            label={t.appConfigWelcomeMessage}
            hint={t.appConfigWelcomeMessageHint}
          >
            <Input
              value={draft.welcome_message ?? ""}
              onChange={(_, value) => set({ welcome_message: value.value })}
            />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard title={t.appConfigRegisterPermissions}>
        <SettingsSubhead>{t.appConfigRegisterPermissionsHint}</SettingsSubhead>
        <div className="glint-section-body">
          <div className="glint-row">
            <Button
              appearance="secondary"
              disabled={register.isPending}
              icon={register.isPending ? <Spinner size="tiny" /> : undefined}
              onClick={() => register.mutate()}
            >
              {register.isPending
                ? t.appConfigRegisterPermissionsRunning
                : t.appConfigRegisterPermissionsButton}
            </Button>
          </div>
          {registerResult && (
            <MessageBar intent={registerResult.ok ? "success" : "error"}>
              <MessageBarBody>
                {registerResult.message}
                {registerResult.failures &&
                  registerResult.failures.length > 0 && (
                    <ul className="glint-failures">
                      {registerResult.failures.map((failure) => (
                        <li key={failure.scope}>
                          <code>{failure.scope}</code>
                          {failure.error ? `: ${failure.error}` : ""}
                        </li>
                      ))}
                    </ul>
                  )}
              </MessageBarBody>
            </MessageBar>
          )}
        </div>
      </SettingsCard>

      <SettingsCard
        title={t.appConfigActionBarDefaults}
        description={t.appConfigActionBarDefaultsHint}
      >
        <SettingsSaveFooter
          dirty={dirty}
          saving={save.isPending}
          disabled={!ownerTeamValid}
          onDiscard={reset}
          onSave={() => {
            if (!ownerTeamValid) return;
            save.mutate(draft);
          }}
        />
      </SettingsCard>
    </SettingsPage>
  );
}
