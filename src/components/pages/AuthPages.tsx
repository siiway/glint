import { useEffect, useRef, type ReactNode } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { LoadingPage, StatusPage } from "@siiway/ui-react";
import { useAuth } from "../../lib/auth";
import { useI18n } from "../../i18n";
import { siteNameOf, useBranding } from "../../lib/branding";
import { consumePostLoginRedirect } from "../../utils/authRedirect";

/**
 * The sign-in frame. Deliberately not the library's `AuthShell`: that one is a
 * bare column on the canvas, and a login page is the one screen a person sees
 * before anything else, so here it is a card on a tinted, gridded canvas with
 * the product mark above it.
 */
function SignInFrame({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const branding = useBranding();
  const siteName = siteNameOf(branding);

  return (
    <div className="glint-auth">
      <div className="glint-auth-inner">
        <section
          className="glint-auth-card"
          aria-labelledby="glint-auth-heading"
        >
          <div className="glint-auth-card-glow" aria-hidden />

          <header className="glint-auth-head">
            <span className="glint-auth-mark">
              <img
                className="glint-auth-logo"
                src={branding?.site_logo_url?.trim() || "/favicon.svg"}
                alt=""
                onError={({ currentTarget }) => {
                  if (currentTarget.getAttribute("src") !== "/favicon.svg") {
                    currentTarget.src = "/favicon.svg";
                  }
                }}
              />
            </span>
            <h1 id="glint-auth-heading" className="glint-auth-title">
              {siteName}
            </h1>
            <p className="glint-auth-tagline">{t.tagline}</p>
          </header>

          <div className="glint-auth-body">{children}</div>

          <ul className="glint-auth-points">
            <li>{t.authPointLists}</li>
            <li>{t.authPointAssign}</li>
            <li>{t.authPointRealtime}</li>
          </ul>
        </section>

        <footer className="glint-auth-footer">
          <a
            href="https://github.com/siiway/glint"
            target="_blank"
            rel="noreferrer"
          >
            {t.footerGitHub}
          </a>
          <span aria-hidden>·</span>
          <a
            href="https://www.gnu.org/licenses/gpl-3.0.html"
            target="_blank"
            rel="noreferrer"
          >
            {t.footerLicenseName}
          </a>
        </footer>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { t } = useI18n();
  const { login, user } = useAuth();
  const [params] = useSearchParams();
  const next = params.get("redirect");

  if (user) return <Navigate to={next ?? "/"} replace />;

  return (
    <SignInFrame>
      <button
        type="button"
        className="glint-auth-action"
        onClick={() => void login()}
      >
        <span className="glint-auth-action-icon" aria-hidden>
          →
        </span>
        {t.signInWithPrism}
      </button>
      <p className="glint-auth-note">{t.authSignInNote}</p>
    </SignInFrame>
  );
}

/** Reads the provider's answer off the URL: a code with the stored state, or an
 *  error the provider sent instead. */
export function CallbackPage() {
  const { t } = useI18n();
  const { handleCallback } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;

    const fail = (reason: string, message?: string) => {
      consumePostLoginRedirect();
      const query = new URLSearchParams({ reason });
      if (message) query.set("message", message);
      navigate(`/login-failed?${query.toString()}`, { replace: true });
    };

    const providerError = params.get("error");
    if (providerError) {
      fail("provider_denied", params.get("error_description") ?? providerError);
      return;
    }

    const code = params.get("code");
    const state = params.get("state");
    const storedState = sessionStorage.getItem("pkce_state");
    const codeVerifier = sessionStorage.getItem("pkce_verifier") ?? undefined;

    sessionStorage.removeItem("pkce_verifier");
    sessionStorage.removeItem("pkce_state");

    if (!code || !state || state !== storedState) {
      fail("state_mismatch");
      return;
    }

    void handleCallback(code, codeVerifier).then((result) => {
      if (result.ok) {
        navigate(consumePostLoginRedirect() ?? "/", { replace: true });
      } else {
        fail(result.reason, result.message);
      }
    });
  }, [handleCallback, navigate, params]);

  return <LoadingPage label={t.signingIn} />;
}

export function LoginFailedPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const { login } = useAuth();

  const reason = params.get("reason") ?? "";
  const message = params.get("message") ?? "";

  const description = (() => {
    switch (reason) {
      case "not_authorized":
        return t.loginFailedDescNotAuthorized;
      case "state_mismatch":
        return t.loginFailedDescStateMismatch;
      case "provider_denied":
        return t.loginFailedDescProviderDenied;
      case "exchange_failed":
        return t.loginFailedDescExchangeFailed;
      case "network_error":
        return t.loginFailedDescNetworkError;
      default:
        return t.loginFailedDescDefault;
    }
  })();

  return (
    <StatusPage
      mark={<span className="glint-status-mark glint-error-color">!</span>}
      title={t.loginFailedTitle}
      description={description}
      hint={message || undefined}
      secondary={[{ label: t.notAuthorizedGoHome, to: "/" }]}
      primary={{ label: t.loginFailedTryAgain, onClick: () => void login() }}
    />
  );
}

export function NotAuthorizedPage() {
  const { t } = useI18n();
  return (
    <StatusPage
      mark={<span className="glint-status-mark glint-error-color">403</span>}
      title={t.notAuthorizedTitle}
      description={t.notAuthorizedDesc}
      primary={{ label: t.notAuthorizedGoHome, to: "/" }}
    />
  );
}

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <StatusPage
      mark={<span className="glint-status-mark">404</span>}
      title={t.notFoundTitle}
      description={t.notFoundDesc}
      primary={{ label: t.notAuthorizedGoHome, to: "/" }}
    />
  );
}
