import { createMiddleware } from "hono/factory";
import { PrismClient } from "@siiway/prism";
import type {
  Bindings,
  Variables,
  AppConfig,
  SessionData,
  TeamInfo,
  TeamRole,
} from "./types";
import { getAppConfig } from "./config";
import {
  getSessionCookie,
  setSessionCookie,
  deleteSessionCookie,
} from "./sessionCookie";

export const PERSONAL_SPACE_PREFIX = "personal:";
export const SESSION_MIN_TTL_SECONDS = 24 * 60 * 60;
export const SESSION_RENEW_WINDOW_SECONDS = 30 * 60;

export function resolveSessionTtl(configTtl?: number, tokenExpiresIn?: number) {
  return Math.max(
    configTtl != null ? configTtl : (tokenExpiresIn ?? SESSION_MIN_TTL_SECONDS),
    SESSION_MIN_TTL_SECONDS,
  );
}

export async function renewSessionIfExpiring(
  kv: KVNamespace,
  sessionId: string,
  session: SessionData,
): Promise<{ session: SessionData; renewed: boolean }> {
  if (session.expiresAt - Date.now() > SESSION_RENEW_WINDOW_SECONDS * 1000) {
    return { session, renewed: false };
  }

  const renewedSession: SessionData = {
    ...session,
    expiresAt: Date.now() + SESSION_MIN_TTL_SECONDS * 1000,
  };

  await kv.put(`session:${sessionId}`, JSON.stringify(renewedSession), {
    expirationTtl: SESSION_MIN_TTL_SECONDS,
  });

  return { session: renewedSession, renewed: true };
}

export function getPersonalSpaceId(userId: string): string {
  return `${PERSONAL_SPACE_PREFIX}${userId}`;
}

export function isPersonalSpaceId(spaceId: string, userId: string): boolean {
  return spaceId === getPersonalSpaceId(userId);
}

export function getPrism(config: AppConfig) {
  return new PrismClient({
    baseUrl: config.prism_base_url,
    clientId: config.prism_client_id,
    clientSecret: config.prism_client_secret || undefined,
    redirectUri: config.prism_redirect_uri,
    scopes: [
      "openid",
      "profile",
      "email",
      "teams:read",
      "site:user:read",
      "offline_access",
    ],
  });
}

/**
 * Prism's OIDC `picture` claim is rewritten to a Prism-hosted proxy URL
 * (`/api/proxy/image/<id>`), which may be unreachable from Glint's users or
 * expire when the Prism-side mapping is pruned. The profile resource API
 * (`/api/oauth/me/profile`) also exposes the original avatar URL, so prefer
 * that and fall back to the `picture` claim.
 */
export async function fetchOwnAvatarUrl(
  prism: PrismClient,
  accessToken: string,
  fallback?: string,
): Promise<string | undefined> {
  try {
    const profile = await prism.request<{
      avatar_url?: string | null;
      unproxied_avatar_url?: string | null;
    }>("GET", "/api/oauth/me/profile", { token: accessToken });
    return (
      profile.unproxied_avatar_url ??
      profile.avatar_url ??
      fallback ??
      undefined
    );
  } catch {
    return fallback;
  }
}

export async function fetchUserTeams(
  prism: PrismClient,
  accessToken: string,
): Promise<TeamInfo[]> {
  try {
    const teams = await prism.teams.oauthList(accessToken);
    return teams.map((t) => {
      return {
        id: t.id,
        name: t.name,
        role: (t.role as TeamRole) ?? "member",
        avatarUrl: t.unproxied_avatar_url ?? t.avatar_url ?? undefined,
      };
    });
  } catch {
    return [];
  }
}

/** Refresh the Prism access token using the stored refresh token and update KV. */
export async function refreshAccessToken(
  kv: KVNamespace,
  sessionId: string,
  session: SessionData,
  env: Bindings,
): Promise<SessionData> {
  const config = await getAppConfig(kv, env);
  const prism = getPrism(config);
  const newTokens = await prism.refreshToken(session.refreshToken!);
  const refreshed: SessionData = {
    ...session,
    accessToken: newTokens.access_token,
    refreshToken: newTokens.refresh_token ?? session.refreshToken,
    accessTokenExpiresAt: newTokens.expires_in
      ? Date.now() + newTokens.expires_in * 1000
      : session.accessTokenExpiresAt,
  };
  const ttl = Math.max(
    Math.ceil((refreshed.expiresAt - Date.now()) / 1000),
    SESSION_MIN_TTL_SECONDS,
  );
  await kv.put(`session:${sessionId}`, JSON.stringify(refreshed), {
    expirationTtl: ttl,
  });
  return refreshed;
}

const TOKEN_REFRESH_WINDOW_MS = 5 * 60 * 1000; // refresh when < 5 min remaining

declare const __GLINT_DEV_BYPASS__: boolean;
declare const __GLINT_DEV_BYPASS_HOSTS__: string[];

export function devSession(url: string): SessionData | null {
  if (typeof __GLINT_DEV_BYPASS__ === "undefined" || !__GLINT_DEV_BYPASS__)
    return null;
  const hostname = new URL(url).hostname;
  const extra =
    typeof __GLINT_DEV_BYPASS_HOSTS__ !== "undefined"
      ? __GLINT_DEV_BYPASS_HOSTS__
      : [];
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(hostname) &&
    !extra.includes(hostname)
  )
    return null;
  return {
    userId: "glint-local-dev",
    username: "dev",
    displayName: "Glint Dev",
    accessToken: "",
    expiresAt: Date.now() + 3600000,
    teams: [],
  };
}

export const requireAuth = createMiddleware<{
  Bindings: Bindings;
  Variables: Variables;
}>(async (c, next) => {
  const local = devSession(c.req.url);
  if (local) {
    c.set("session", local);
    return next();
  }
  const sessionId = getSessionCookie(c);
  if (!sessionId) return c.json({ error: "Unauthorized" }, 401);

  const cached = await c.env.KV.get(`session:${sessionId}`, "json");
  if (!cached) {
    deleteSessionCookie(c);
    return c.json({ error: "Session expired" }, 401);
  }

  const session = cached as SessionData;
  if (Date.now() > session.expiresAt) {
    await c.env.KV.delete(`session:${sessionId}`);
    deleteSessionCookie(c);
    return c.json({ error: "Session expired" }, 401);
  }

  const { session: activeSession, renewed } = await renewSessionIfExpiring(
    c.env.KV,
    sessionId,
    session,
  );
  if (renewed) {
    setSessionCookie(c, sessionId, SESSION_MIN_TTL_SECONDS);
  }

  // Proactively refresh the Prism access token when it's about to expire.
  let finalSession = activeSession;
  if (
    finalSession.refreshToken &&
    finalSession.accessTokenExpiresAt &&
    Date.now() > finalSession.accessTokenExpiresAt - TOKEN_REFRESH_WINDOW_MS
  ) {
    try {
      finalSession = await refreshAccessToken(
        c.env.KV,
        sessionId,
        finalSession,
        c.env,
      );
    } catch {
      // Refresh failed — continue with the existing token.
    }
  }

  c.set("session", finalSession);
  await next();
});

export function getTeamRole(
  session: SessionData,
  teamId: string,
): TeamRole | null {
  if (isPersonalSpaceId(teamId, session.userId)) return "owner";
  return session.teams.find((t) => t.id === teamId)?.role ?? null;
}
