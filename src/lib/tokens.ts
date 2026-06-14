import { createHash, randomBytes } from "node:crypto";

/** Generates a new upload-key secret. Shown to the user only once. */
export function generateUploadToken(): string {
  // url-safe base64, ~43 chars of entropy.
  const raw = randomBytes(32).toString("base64url");
  return `ak_${raw}`;
}

/** Generates a public, unguessable token for a file download URL. */
export function generateDownloadToken(): string {
  return randomBytes(24).toString("base64url");
}

/** Deterministic sha-256 hash used to store/look up secret tokens. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Short, human-readable prefix kept for display ("ak_AbCd…"). */
export function tokenPrefix(token: string): string {
  return `${token.slice(0, 9)}…`;
}
