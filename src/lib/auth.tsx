import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PrismClient } from "@siiway/prism";
import { api } from "../lib/client";
import { queryKeys } from "../lib/queryKeys";
import {
  clearSessionExpired,
  setWelcomeMessage,
  showAppTokenWarning,
} from "../lib/session";
import type { User } from "../types";
import {
  readRedirectFromSearch,
  rememberPostLoginRedirect,
} from "../utils/authRedirect";

export type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  handleCallback: (
    code: string,
    codeVerifier?: string,
  ) => Promise<
    { ok: true } | { ok: false; reason: LoginFailureReason; message?: string }
  >;
};

export type LoginFailureReason =
  | "not_authorized"
  | "exchange_failed"
  | "network_error";

const AuthContext = createContext<AuthContextType | null>(null);

let prismPromise: Promise<PrismClient> | null = null;

function getPrism(): Promise<PrismClient> {
  if (!prismPromise) {
    prismPromise = api.authConfig().then(
      (cfg) =>
        new PrismClient({
          baseUrl: cfg.baseUrl,
          clientId: cfg.clientId,
          redirectUri: cfg.redirectUri || `${window.location.origin}/callback`,
          scopes: [
            "openid",
            "profile",
            "email",
            "teams:read",
            "site:user:read",
          ],
        }),
    );
  }
  return prismPromise;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api.me(),
    staleTime: 60_000,
    retry: false,
  });

  const user = meQuery.data?.user ?? null;
  const [callbackPending, setCallbackPending] = useState(false);

  useEffect(() => {
    if (meQuery.data?.user?.isAppToken) showAppTokenWarning();
  }, [meQuery.data]);

  const login = useCallback(async () => {
    const cfg = await api.authConfig();
    const prism = await getPrism();
    const redirectFromSearch = readRedirectFromSearch(window.location.search);
    const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    rememberPostLoginRedirect(
      redirectFromSearch ??
        (window.location.pathname === "/login" ? null : currentPath),
    );

    if (cfg.usePkce) {
      const { url, pkce } = await prism.createAuthorizationUrl();
      sessionStorage.setItem("pkce_verifier", pkce.codeVerifier);
      sessionStorage.setItem("pkce_state", pkce.state);
      window.location.href = url;
      return;
    }

    const state = PrismClient.generateState();
    const params = new URLSearchParams({
      response_type: "code",
      client_id: cfg.clientId,
      redirect_uri: cfg.redirectUri,
      scope: "openid profile email teams:read site:user:read offline_access",
      optional_scope: "site:user:read offline_access",
      state,
    });
    sessionStorage.setItem("pkce_state", state);
    window.location.href = `${cfg.baseUrl}/api/oauth/authorize?${params}`;
  }, []);

  const handleCallback = useCallback(
    async (code: string, codeVerifier?: string) => {
      setCallbackPending(true);
      try {
        let res: { user: User; welcomeMessage?: string };
        try {
          res = await api.completeCallback({ code, codeVerifier });
        } catch (error) {
          const status =
            typeof error === "object" && error && "status" in error
              ? (error as { status: number }).status
              : 0;
          if (status === 0) {
            return { ok: false, reason: "network_error" as const };
          }
          return {
            ok: false,
            reason:
              status === 403
                ? ("not_authorized" as const)
                : ("exchange_failed" as const),
            message: error instanceof Error ? error.message : String(error),
          };
        }

        clearSessionExpired();
        queryClient.setQueryData(queryKeys.me, { user: res.user });
        if (res.user.isAppToken) showAppTokenWarning();
        setWelcomeMessage(
          res.welcomeMessage?.trim() ? res.welcomeMessage : null,
        );
        return { ok: true as const };
      } finally {
        setCallbackPending(false);
      }
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    await api.logout().catch(() => undefined);
    // Drop everything cached for the person who just left, then seed the
    // session query so the next page does not ask for a profile it no longer
    // has — a 401 there would raise the expired notice on the login screen.
    queryClient.clear();
    queryClient.setQueryData(queryKeys.me, { user: null });
    clearSessionExpired();
  }, [queryClient]);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      loading: meQuery.isPending || callbackPending,
      login,
      logout,
      handleCallback,
    }),
    [user, meQuery.isPending, callbackPending, login, logout, handleCallback],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
