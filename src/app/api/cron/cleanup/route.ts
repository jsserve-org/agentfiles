import { NextResponse } from "next/server";
import { purgeExpiredFiles } from "@/lib/cleanup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Purges expired files. Intended to be hit on a schedule (e.g. the bundled
 * cleanup container). Protected by CRON_SECRET when that env var is set.
 */
async function handle(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const provided =
      req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
      new URL(req.url).searchParams.get("secret");
    if (provided !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const purged = await purgeExpiredFiles();
  return NextResponse.json({ purged });
}

export const GET = handle;
export const POST = handle;
