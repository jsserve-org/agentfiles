"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/db";
import { file, uploadKey } from "@/db/schema";
import { getSession } from "@/lib/session";
import { deleteBlob } from "@/lib/storage";
import {
  generateUploadToken,
  hashToken,
  tokenPrefix,
} from "@/lib/tokens";

const DEFAULT_MAX_FILE_BYTES = Number(
  process.env.MAX_UPLOAD_BYTES ?? 1024 * 1024 * 1024,
);

export interface CreateKeyResult {
  ok: boolean;
  error?: string;
  token?: string;
  keyId?: string;
}

export async function createUploadKey(
  formData: FormData,
): Promise<CreateKeyResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Not authenticated." };

  const label = String(formData.get("label") ?? "").trim() || "Untitled key";
  const fileExpirySeconds = Number(formData.get("fileExpirySeconds"));
  const singleUse = formData.get("singleUse") === "on";
  const keyValidDays = Number(formData.get("keyValidDays") ?? 0);
  const maxFileSizeMb = Number(formData.get("maxFileSizeMb") ?? 0);

  if (!Number.isFinite(fileExpirySeconds) || fileExpirySeconds < 60) {
    return { ok: false, error: "Choose a valid file lifetime." };
  }

  const token = generateUploadToken();
  const id = nanoid();
  const maxFileSizeBytes =
    maxFileSizeMb > 0
      ? Math.round(maxFileSizeMb * 1024 * 1024)
      : DEFAULT_MAX_FILE_BYTES;
  const expiresAt =
    keyValidDays > 0
      ? new Date(Date.now() + keyValidDays * 86400 * 1000)
      : null;

  await db.insert(uploadKey).values({
    id,
    userId: session.user.id,
    label,
    tokenHash: hashToken(token),
    tokenPrefix: tokenPrefix(token),
    fileExpirySeconds,
    maxUses: singleUse ? 1 : 1_000_000,
    maxFileSizeBytes,
    expiresAt,
  });

  revalidatePath("/dashboard");
  return { ok: true, token, keyId: id };
}

export async function revokeUploadKey(keyId: string): Promise<void> {
  const session = await getSession();
  if (!session) return;

  await db
    .update(uploadKey)
    .set({ revoked: true })
    .where(
      and(eq(uploadKey.id, keyId), eq(uploadKey.userId, session.user.id)),
    );

  revalidatePath("/dashboard");
}

export async function deleteFile(fileId: string): Promise<void> {
  const session = await getSession();
  if (!session) return;

  const [record] = await db
    .select()
    .from(file)
    .where(and(eq(file.id, fileId), eq(file.userId, session.user.id)));

  if (!record) return;

  await deleteBlob(record.storageKey);
  await db.delete(file).where(eq(file.id, record.id));

  revalidatePath("/dashboard");
}
