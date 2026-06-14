import { mkdir, writeFile, unlink, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";

const STORAGE_DIR = process.env.STORAGE_DIR
  ? path.resolve(process.env.STORAGE_DIR)
  : path.resolve(process.cwd(), "data/uploads");

/** Absolute path on disk for a given relative storage key. */
export function absolutePath(storageKey: string): string {
  return path.join(STORAGE_DIR, storageKey);
}

/**
 * Writes bytes to disk under a sharded directory layout and returns the
 * relative storage key. The key embeds the owning file id so blobs are easy
 * to locate, while the two-char shard keeps any single directory small.
 */
export async function writeBlob(
  fileId: string,
  data: Buffer | Uint8Array,
): Promise<string> {
  const shard = fileId.slice(0, 2);
  const dir = path.join(STORAGE_DIR, shard);
  await mkdir(dir, { recursive: true });
  const storageKey = path.join(shard, fileId);
  await writeFile(absolutePath(storageKey), data);
  return storageKey;
}

/** Opens a readable stream for a stored blob. */
export function readBlobStream(storageKey: string) {
  return createReadStream(absolutePath(storageKey));
}

/** Removes a stored blob; ignores files that are already gone. */
export async function deleteBlob(storageKey: string): Promise<void> {
  try {
    await unlink(absolutePath(storageKey));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
}

/** Returns true if the blob still exists on disk. */
export async function blobExists(storageKey: string): Promise<boolean> {
  try {
    await stat(absolutePath(storageKey));
    return true;
  } catch {
    return false;
  }
}
