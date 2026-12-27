import { useEffect, type ReactNode } from "react";
import { UiProvider, type UiRouter } from "@siiway/ui-react";
import { Link, useMatch, useNavigate } from "react-router-dom";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { I18nProvider, useI18n } from "../i18n";
import { AuthProvider } from "../lib/auth";
import { setDocumentPageTitle } from "../lib/documentTitle";
import { useAccentColor } from "../lib/accent";
import { ToastProvider } from "../lib/toast";

// eslint-disable-next-line react-refresh/only-export-components
export const ROUTER: UiRouter = {
  Link,
  useNavigate,
  useMatch: (to, end) => useMatch({ path: to, end }) !== null,
};

function LocaleSync() {
  const { locale } = useI18n();
  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  }, [locale]);
  return null;
}

function ThemedApp({ children }: { children: ReactNode }) {
  const { locale } = useI18n();
  const accent = useAccentColor();

  return (
    <UiProvider
      page
      themeMode={{ storageKey: "glint_theme_mode" }}
      accent={accent}
      locale={locale}
      router={ROUTER}
      onPageTitle={setDocumentPageTitle}
    >
      <LocaleSync />
      <ToastProvider maxVisible={3}>{children}</ToastProvider>
    </UiProvider>
  );
}

export function Providers({
  queryClient,
  children,
}: {
  queryClient: QueryClient;
  children: ReactNode;
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <ThemedApp>
          <AuthProvider>{children}</AuthProvider>
        </ThemedApp>
      </I18nProvider>
    </QueryClientProvider>
  );
}
