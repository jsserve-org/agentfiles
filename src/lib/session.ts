import { headers } from "next/headers";
import { auth } from "@/lib/auth";

/** Returns the current session (or null) for a server component / action. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}
