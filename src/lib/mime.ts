// Minimal extension → MIME map for common upload types. Anything unknown
// falls back to application/octet-stream.
const MIME_BY_EXT: Record<string, string> = {
  apk: "application/vnd.android.package-archive",
  aab: "application/octet-stream",
  ipa: "application/octet-stream",
  zip: "application/zip",
  tar: "application/x-tar",
  gz: "application/gzip",
  tgz: "application/gzip",
  pdf: "application/pdf",
  json: "application/json",
  txt: "text/plain",
  csv: "text/csv",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  mp4: "video/mp4",
  exe: "application/vnd.microsoft.portable-executable",
  dmg: "application/x-apple-diskimage",
  bin: "application/octet-stream",
};

/** Guesses a content type from a filename extension. */
export function guessContentType(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return MIME_BY_EXT[ext] ?? "application/octet-stream";
}

/**
 * Resolves the content type to store: trusts an explicit, non-default type
 * from the client, otherwise falls back to extension-based guessing. curl's
 * `--data-binary` defaults to application/x-www-form-urlencoded, which we
 * treat as "unset".
 */
export function resolveContentType(
  provided: string | undefined,
  filename: string,
): string {
  const clean = provided?.split(";")[0].trim().toLowerCase();
  if (!clean || clean === "application/x-www-form-urlencoded") {
    return guessContentType(filename);
  }
  return clean;
}
