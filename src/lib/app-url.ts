/**
 * Resolves the app's public base URL at runtime. Prefers explicit runtime env
 * vars over the request origin. NEXT_PUBLIC_APP_URL is intentionally avoided
 * here because it is inlined at build time and cannot change per deployment.
 */
export function resolveAppUrl(req?: Request): string {
  const fromEnv = process.env.APP_URL ?? process.env.BETTER_AUTH_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (req) return new URL(req.url).origin;
  return "http://localhost:3000";
}
