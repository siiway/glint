import { useEffect, useState } from "react";
import {
  Routes,
  Route,
  useParams,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  FluentProvider,
  Spinner,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  MessageBarActions,
  Button,
  Dialog,
  DialogSurface,
  DialogTitle,
  DialogBody,
  DialogContent,
  DialogActions,
} from "@fluentui/react-components";
import { AuthProvider, useAuth } from "./auth";
import { I18nProvider, useI18n } from "./i18n";
import { useThemeMode } from "./store/theme";
import { useAccentColor } from "./store/accent";
import { getTheme } from "./theme";
import { PageLayout } from "./components/PageLayout";
import { InitPage } from "./components/InitPage";
import { LoginPage } from "./components/LoginPage";
import { TodoPage } from "./components/TodoPage";
import { SharedPage } from "./components/SharedPage";
import { CallbackPage } from "./components/CallbackPage";
import { LoginFailedPage } from "./components/LoginFailedPage";
import { NotAuthorizedPage } from "./components/NotAuthorizedPage";
import { buildLoginPath } from "./utils/authRedirect";

function useColorScheme() {
  const themeMode = useThemeMode();
  const [osDark, setOsDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
  );

  useEffect(() => {
    if (themeMode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setOsDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [themeMode]);

  const dark =
    themeMode === "light" ? false : themeMode === "dark" ? true : osDark;

  // Keep the <html> data-theme attribute in sync so the out-of-tree canvas
  // background (overscroll, load flash, scrollbars) follows the active theme.
  useEffect(() => {
    if (dark) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, [dark]);

  return dark;
}

function useInitStatus() {
  const [configured, setConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/init/status")
      .then((res) => res.json())
      .then((data: { configured: boolean }) => setConfigured(data.configured))
      .catch(() => setConfigured(false));
  }, []);

  return { configured, markConfigured: () => setConfigured(true) };
}

function SharedRoute() {
  const { token } = useParams<{ token: string }>();
  return (
    <PageLayout>
      <SharedPage token={token!} />
    </PageLayout>
  );
}

function AppShell() {
  const {
    user,
    loading,
    sessionExpiredNotice,
    appTokenWarning,
    dismissAppTokenWarning,
    welcomeMessage,
    dismissWelcome,
    goToLogin,
    logout,
  } = useAuth();
  const { configured, markConfigured } = useInitStatus();
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = `${location.pathname}${location.search}${location.hash}`;
  const loginPath = buildLoginPath(currentPath);

  if (loading || configured === null) {
    return (
      <PageLayout>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: "100%",
          }}
        >
          <Spinner size="large" label={t.loading} />
        </div>
      </PageLayout>
    );
  }

  if (!configured) {
    return (
      <PageLayout footer={false}>
        <InitPage onComplete={markConfigured} />
      </PageLayout>
    );
  }

  if (!user) {
    return <Navigate to={loginPath} replace />;
  }

  return (
    <PageLayout footer={false}>
      {sessionExpiredNotice && (
        <MessageBar intent="error" style={{ margin: "12px 16px 0" }}>
          <MessageBarBody>
            <MessageBarTitle>{t.sessionExpiredTitle}</MessageBarTitle>
            {t.sessionExpiredBody}
          </MessageBarBody>
          <MessageBarActions
            containerAction={
              <Button
                appearance="primary"
                onClick={() => {
                  void goToLogin();
                  navigate(loginPath, { replace: true });
                }}
              >
                {t.sessionExpiredGoLogin}
              </Button>
            }
          />
        </MessageBar>
      )}
      <Dialog open={appTokenWarning} modalType="alert">
        <DialogSurface>
          <DialogBody>
            <DialogTitle>{t.appTokenWarningTitle}</DialogTitle>
            <DialogContent>{t.appTokenWarningBody}</DialogContent>
            <DialogActions>
              <Button appearance="secondary" onClick={dismissAppTokenWarning}>
                {t.continue}
              </Button>
              <Button appearance="primary" onClick={() => void logout()}>
                {t.signOut}
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
      <Dialog
        open={!!welcomeMessage}
        onOpenChange={(_, d) => !d.open && dismissWelcome()}
      >
        <DialogSurface>
          <DialogBody>
            <DialogTitle>{t.welcomeDialogTitle}</DialogTitle>
            <DialogContent>
              <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                {welcomeMessage}
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="primary" onClick={dismissWelcome}>
                {t.welcomeDialogDismiss}
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
      <TodoPage />
    </PageLayout>
  );
}

export default function App() {
  const dark = useColorScheme();
  const accent = useAccentColor();
  const theme = getTheme(dark, accent);

  return (
    <FluentProvider
      theme={theme}
      style={{ height: "100%" }}
    >
      <I18nProvider>
        <AuthProvider>
          <Routes>
            <Route path="/shared/:token" element={<SharedRoute />} />
            <Route path="/callback" element={<CallbackPage />} />
            <Route
              path="/login"
              element={
                <PageLayout footer={false}>
                  <LoginPage />
                </PageLayout>
              }
            />
            <Route
              path="/login-failed"
              element={
                <PageLayout footer={false}>
                  <LoginFailedPage />
                </PageLayout>
              }
            />
            <Route
              path="/not-authorized"
              element={
                <PageLayout footer={false}>
                  <NotAuthorizedPage />
                </PageLayout>
              }
            />
            <Route path="*" element={<AppShell />} />
          </Routes>
        </AuthProvider>
      </I18nProvider>
    </FluentProvider>
  );
}
