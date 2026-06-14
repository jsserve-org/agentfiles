import { and, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { uploadKey, type UploadKey } from "@/db/schema";
import { hashToken } from "./tokens";

export type KeyError =
  | "missing"
  | "invalid"
  | "revoked"
  | "expired"
  | "exhausted";

export type KeyResult =
  | { ok: true; key: UploadKey }
  | { ok: false; error: KeyError };

/** Extracts the secret token from the request headers. */
export function extractToken(req: Request): string | null {
  const header = req.headers.get("x-upload-key");
  if (header) return header.trim();
  const auth = req.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return null;
}

/**
 * Validates a secret token and atomically consumes one use. The conditional
 * UPDATE guards against double-spend on single-use keys under concurrency.
 */
export async function validateAndConsumeKey(
  token: string | null,
): Promise<KeyResult> {
  if (!token) return { ok: false, error: "missing" };

  const tokenHash = hashToken(token);
  const [existing] = await db
    .select()
    .from(uploadKey)
    .where(eq(uploadKey.tokenHash, tokenHash));

  if (!existing) return { ok: false, error: "invalid" };
  if (existing.revoked) return { ok: false, error: "revoked" };
  if (existing.expiresAt && existing.expiresAt <= new Date()) {
    return { ok: false, error: "expired" };
  }
  if (existing.uses >= existing.maxUses) {
    return { ok: false, error: "exhausted" };
  }

  const now = new Date();
  const [consumed] = await db
    .update(uploadKey)
    .set({ uses: sql`${uploadKey.uses} + 1`, lastUsedAt: now })
    .where(
      and(
        eq(uploadKey.tokenHash, tokenHash),
        eq(uploadKey.revoked, false),
        lt(uploadKey.uses, uploadKey.maxUses),
        or(isNull(uploadKey.expiresAt), gt(uploadKey.expiresAt, now)),
      ),
    )
    .returning();

  // Lost the race for the last remaining use.
  if (!consumed) return { ok: false, error: "exhausted" };

  return { ok: true, key: consumed };
}
