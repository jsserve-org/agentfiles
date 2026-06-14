import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { db } from "@/db";
import { file } from "@/db/schema";
import { extractToken, validateAndConsumeKey, type KeyError } from "@/lib/upload-key";
import { writeBlob } from "@/lib/storage";
import { generateDownloadToken } from "@/lib/tokens";
import { resolveContentType } from "@/lib/mime";
import { resolveAppUrl } from "@/lib/app-url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = Number(
  process.env.MAX_UPLOAD_BYTES ?? 1024 * 1024 * 1024,
);

const KEY_ERROR_STATUS: Record<KeyError, number> = {
  missing: 401,
  invalid: 401,
  revoked: 403,
  expired: 403,
  exhausted: 403,
};

const KEY_ERROR_MESSAGE: Record<KeyError, string> = {
  missing: "No upload key provided. Send it via the X-Upload-Key header.",
  invalid: "Upload key is not valid.",
  revoked: "This upload key has been revoked.",
  expired: "This upload key has expired.",
  exhausted: "This upload key has already been used.",
};

function sanitizeName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "upload";
  const cleaned = base.replace(/[^\w.\- ]+/g, "_").trim();
  return cleaned.slice(0, 200) || "upload";
}

/**
 * Reads the uploaded payload. Supports both multipart/form-data (`-F file=@…`)
 * and a raw binary body (`--data-binary @…` with an X-Filename header).
 */
async function readPayload(req: Request): Promise<{
  bytes: Buffer;
  filename: string;
  contentType: string;
} | null> {
  const contentType = req.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const entry = form.get("file");
    if (!(entry instanceof Blob)) return null;
    const bytes = Buffer.from(await entry.arrayBuffer());
    const name = sanitizeName(
      (entry as File).name || req.headers.get("x-filename") || "upload",
    );
    return {
      bytes,
      filename: name,
      contentType: resolveContentType(entry.type, name),
    };
  }

  const bytes = Buffer.from(await req.arrayBuffer());
  if (bytes.length === 0) return null;
  const name = sanitizeName(req.headers.get("x-filename") || "upload");
  return {
    bytes,
    filename: name,
    contentType: resolveContentType(contentType, name),
  };
}

export async function POST(req: Request) {
  const token = extractToken(req);
  const result = await validateAndConsumeKey(token);
  if (!result.ok) {
    return NextResponse.json(
      { error: KEY_ERROR_MESSAGE[result.error] },
      { status: KEY_ERROR_STATUS[result.error] },
    );
  }
  const key = result.key;

  let payload;
  try {
    payload = await readPayload(req);
  } catch {
    return NextResponse.json(
      { error: "Could not read the upload body." },
      { status: 400 },
    );
  }
  if (!payload) {
    return NextResponse.json(
      { error: "No file found in the request." },
      { status: 400 },
    );
  }

  const limit = Math.min(key.maxFileSizeBytes, MAX_UPLOAD_BYTES);
  if (payload.bytes.length > limit) {
    return NextResponse.json(
      {
        error: `File is too large. Limit for this key is ${limit} bytes.`,
        sizeBytes: payload.bytes.length,
        limitBytes: limit,
      },
      { status: 413 },
    );
  }

  const id = nanoid();
  const storageKey = await writeBlob(id, payload.bytes);
  const downloadToken = generateDownloadToken();
  const expiresAt = new Date(Date.now() + key.fileExpirySeconds * 1000);

  await db.insert(file).values({
    id,
    userId: key.userId,
    uploadKeyId: key.id,
    originalName: payload.filename,
    contentType: payload.contentType,
    sizeBytes: payload.bytes.length,
    storageKey,
    downloadToken,
    expiresAt,
  });

  const downloadUrl = `${resolveAppUrl(req)}/f/${downloadToken}`;

  return NextResponse.json(
    {
      id,
      filename: payload.filename,
      contentType: payload.contentType,
      sizeBytes: payload.bytes.length,
      downloadUrl,
      expiresAt: expiresAt.toISOString(),
      usesRemaining: key.maxUses - key.uses,
    },
    { status: 201 },
  );
}
