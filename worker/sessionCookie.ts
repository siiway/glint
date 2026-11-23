import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";

/**
 * Name of the session cookie.
 *
 * The `__Host-` prefix makes browsers accept the cookie only when it is
 * Secure, has `Path=/` and has no `Domain`, and only from this exact host.
 * That stops a sibling subdomain (e.g. a preview page on *.siiway.org) from
 * planting its own session cookie on the parent domain and signing the user
 * into a different Glint account.
 */
export const SESSION_COOKIE = "__Host-session";

// Hono rejects a `__Host-` cookie unless these exact attributes are present,
// so every set *and* delete must go through these options.
const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "Lax",
  path: "/",
} as const;

export function getSessionCookie(c: Context): string | undefined {
  return getCookie(c, SESSION_COOKIE);
}

export function setSessionCookie(
  c: Context,
  sessionId: string,
  maxAge: number,
): void {
  setCookie(c, SESSION_COOKIE, sessionId, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge,
  });
}

export function deleteSessionCookie(c: Context): void {
  deleteCookie(c, SESSION_COOKIE, SESSION_COOKIE_OPTIONS);
}
