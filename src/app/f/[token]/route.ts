import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { file } from "@/db/schema";
import { Readable } from "node:stream";
import { blobExists, deleteBlob, readBlobStream } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;

  const [record] = await db
    .select()
    .from(file)
    .where(eq(file.downloadToken, token));

  if (!record) {
    return new Response("Not found", { status: 404 });
  }

  // Expired (or blob missing): purge and report gone.
  if (record.expiresAt <= new Date() || !(await blobExists(record.storageKey))) {
    await deleteBlob(record.storageKey);
    await db.delete(file).where(eq(file.id, record.id));
    return new Response("This file has expired.", { status: 410 });
  }

  await db
    .update(file)
    .set({ downloadCount: sql`${file.downloadCount} + 1` })
    .where(eq(file.id, record.id));

  const nodeStream = readBlobStream(record.storageKey);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

  return new Response(webStream, {
    status: 200,
    headers: {
      "Content-Type": record.contentType,
      "Content-Length": String(record.sizeBytes),
      "Content-Disposition": `attachment; filename="${record.originalName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
