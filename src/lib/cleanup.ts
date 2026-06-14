import { lte } from "drizzle-orm";
import { db } from "@/db";
import { file } from "@/db/schema";
import { deleteBlob } from "./storage";

/**
 * Purges every file whose `expiresAt` is in the past: removes the blob from
 * disk and the row from the database. Returns the number of files purged.
 */
export async function purgeExpiredFiles(now = new Date()): Promise<number> {
  const expired = await db
    .select()
    .from(file)
    .where(lte(file.expiresAt, now));

  for (const f of expired) {
    await deleteBlob(f.storageKey);
  }

  if (expired.length > 0) {
    await db.delete(file).where(lte(file.expiresAt, now));
  }

  return expired.length;
}
