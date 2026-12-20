import { useState } from "react";
import {
  Button,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Spinner,
  Switch,
} from "@fluentui/react-components";
import { AuthShell, PasswordInput } from "@siiway/ui-react";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";

type Step = "config" | "confirm";

function hasTeamIds(value: string): boolean {
  return value.split(/[\s,;]+/).some((part) => part !== "");
}

export function InitPage({ onComplete }: { onComplete: () => void }) {
  const { t } = useI18n();
  const [step, setStep] = useState<Step>("config");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [prismBaseUrl, setPrismBaseUrl] = useState("https://prism.siiway.org");
  const [prismClientId, setPrismClientId] = useState("");
  const [prismRedirectUri, setPrismRedirectUri] = useState(
    `${window.location.origin}/callback`,
  );
  const [allowedTeamId, setAllowedTeamId] = useState("");
  const [ownerTeamId, setOwnerTeamId] = useState("");
  const [usePkce, setUsePkce] = useState(true);
  const [prismClientSecret, setPrismClientSecret] = useState("");

  const valid =
    prismBaseUrl.trim() !== "" &&
    prismClientId.trim() !== "" &&
    (usePkce || prismClientSecret.trim() !== "") &&
    hasTeamIds(ownerTeamId);

  const runSetup = async () => {
    setRunning(true);
    setError(null);
    try {
      await api.runSetup({
        config: {
          prism_base_url: prismBaseUrl.trim(),
          prism_client_id: prismClientId.trim(),
          prism_client_secret: prismClientSecret.trim(),
          prism_redirect_uri: prismRedirectUri.trim(),
          use_pkce: usePkce,
          allowed_team_id: allowedTeamId.trim(),
          owner_team_id: ownerTeamId.trim(),
        },
      });
      onComplete();
    } catch (setupError) {
      setError(
        setupError instanceof Error ? setupError.message : String(setupError),
      );
      setRunning(false);
    }
  };

  return (
    <AuthShell maxWidth={560}>
      <h1 className="glint-auth-title">{t.initWelcome}</h1>
      <p className="glint-muted">
        {step === "config" ? t.initConfigSubtitle : t.initConfirmSubtitle}
      </p>

      {error && (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}

      {step === "config" ? (
        <>
          <h2 className="glint-auth-subtitle">{t.initPrismOAuth}</h2>

          <Field
            label={`${t.initPrismBaseUrl} *`}
            hint={t.initPrismBaseUrlHint}
          >
            <Input
              value={prismBaseUrl}
              onChange={(_, data) => setPrismBaseUrl(data.value)}
              placeholder="https://prism.siiway.org"
            />
          </Field>

          <Field label={`${t.initClientId} *`} hint={t.initClientIdHint}>
            <Input
              value={prismClientId}
              onChange={(_, data) => setPrismClientId(data.value)}
              placeholder="prism_xxxxx"
            />
          </Field>

          <Switch
            label={t.initUsePkce}
            checked={usePkce}
            onChange={(_, data) => setUsePkce(data.checked)}
          />
          <p className="glint-hint">{t.initUsePkceHint}</p>

          {!usePkce && (
            <Field
              label={`${t.initClientSecret} *`}
              hint={t.initClientSecretHint}
            >
              <PasswordInput
                value={prismClientSecret}
                onChange={(_, data) => setPrismClientSecret(data.value)}
                placeholder="your-client-secret"
              />
            </Field>
          )}

          <Field label={t.initRedirectUri} hint={t.initRedirectUriHint}>
            <Input
              value={prismRedirectUri}
              onChange={(_, data) => setPrismRedirectUri(data.value)}
              placeholder={`${window.location.origin}/callback`}
            />
          </Field>

          <h2 className="glint-auth-subtitle">{t.initAccessControl}</h2>

          <Field label={t.initAllowedTeamId} hint={t.initAllowedTeamIdHint}>
            <Input
              value={allowedTeamId}
              onChange={(_, data) => setAllowedTeamId(data.value)}
              placeholder={t.initAllowedTeamIdPlaceholder}
            />
          </Field>

          <Field
            label={`${t.appConfigOwnerTeamId} *`}
            hint={t.appConfigOwnerTeamIdHint}
          >
            <Input
              value={ownerTeamId}
              onChange={(_, data) => setOwnerTeamId(data.value)}
              placeholder={t.initAllowedTeamIdPlaceholder}
            />
          </Field>

          <Button
            appearance="primary"
            size="large"
            disabled={!valid}
            onClick={() => setStep("confirm")}
          >
            {t.initContinue}
          </Button>
        </>
      ) : (
        <>
          <h2 className="glint-auth-subtitle">{t.initReview}</h2>

          <dl className="glint-review">
            <dt>{t.initPrismBaseUrl}</dt>
            <dd>{prismBaseUrl}</dd>
            <dt>{t.initClientId}</dt>
            <dd>{prismClientId}</dd>
            <dt>{t.initAuthFlow}</dt>
            <dd>{usePkce ? t.initPkceFlow : t.initConfidentialFlow}</dd>
            <dt>{t.initRedirectUri}</dt>
            <dd>{prismRedirectUri || t.initAutoDetect}</dd>
            <dt>{t.initAllowedTeamId}</dt>
            <dd>{allowedTeamId || t.initAllTeams}</dd>
            <dt>{t.appConfigOwnerTeamId}</dt>
            <dd>{ownerTeamId.trim()}</dd>
          </dl>

          <p className="glint-muted">{t.initConfirmText}</p>

          <div className="glint-row">
            <Button
              appearance="secondary"
              size="large"
              disabled={running}
              onClick={() => setStep("config")}
            >
              {t.back}
            </Button>
            <Button
              appearance="primary"
              size="large"
              disabled={running}
              icon={running ? <Spinner size="tiny" /> : undefined}
              onClick={() => void runSetup()}
            >
              {running ? t.initSettingUp : t.initInitialize}
            </Button>
          </div>
        </>
      )}
    </AuthShell>
  );
}
