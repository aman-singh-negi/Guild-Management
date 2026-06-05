const PRODUCTION_URL = "https://lords-mobile-guild-manager.vercel.app";

/**
 * Canonical site URL for OAuth redirects.
 * Prefer NEXT_PUBLIC_SITE_URL, then request origin, then production default.
 */
export function getSiteUrl(request?: Request | { url: string }): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;

  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  if (request) {
    return new URL(request.url).origin;
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return PRODUCTION_URL;
}

export function getAuthCallbackUrl(
  request?: Request | { url: string },
  next = "/dashboard"
): string {
  const base = getSiteUrl(request);
  return `${base}/auth/callback?next=${encodeURIComponent(next)}`;
}

export { PRODUCTION_URL };
