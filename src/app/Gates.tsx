import { type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { LoadingPage } from "@siiway/ui-react";
import { useI18n } from "../i18n";
import { useAuth } from "../lib/auth";
import { api } from "../lib/client";
import { queryKeys } from "../lib/queryKeys";
import { useSessionFlags } from "../lib/session";
import { buildLoginPath } from "../utils/authRedirect";
import { useBranding } from "../lib/branding";
import { InitPage } from "../components/pages/InitPage";
import { SignInNotices } from "./SignInNotices";

function useInitStatus() {
  return useQuery({
    queryKey: queryKeys.initStatus,
    queryFn: () => api.initStatus(),
    staleTime: 60_000,
    retry: false,
  });
}

/** Everything behind the sign-in: loading, first-run setup, then the app. */
export function AppGate({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { user, loading } = useAuth();
  const location = useLocation();
  const init = useInitStatus();
  useBranding();

  if (loading || init.isPending) return <LoadingPage label={t.loading} />;

  if (init.data && !init.data.configured) {
    return <InitPage onComplete={() => window.location.reload()} />;
  }

  if (!user) {
    const next = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={buildLoginPath(next)} replace />;
  }

  return (
    <SessionNotice>
      <SignInNotices />
      {children}
    </SessionNotice>
  );
}

function SessionNotice({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const flags = useSessionFlags();
  const { logout } = useAuth();

  if (!flags.expired) return <>{children}</>;

  return (
    <div className="glint-session-expired" role="alert">
      <strong>{t.sessionExpiredTitle}</strong>
      <span>{t.sessionExpiredBody}</span>
      <button
        type="button"
        className="glint-button-primary"
        onClick={() => {
          void logout();
        }}
      >
        {t.sessionExpiredGoLogin}
      </button>
    </div>
  );
}

export function SharedGate({ children }: { children: ReactNode }) {
  useBranding();
  return <>{children}</>;
}

export function InitGate({ children }: { children: ReactNode }) {
  useBranding();
  return <>{children}</>;
}
