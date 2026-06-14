import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { FileBox, KeyRound } from "lucide-react";
import { db } from "@/db";
import { file, uploadKey } from "@/db/schema";
import { getSession } from "@/lib/session";
import { resolveAppUrl } from "@/lib/app-url";
import { humanDuration } from "@/lib/prompt";
import { formatBytes, relativeTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/components/sign-out-button";
import { CreateKeyDialog } from "@/components/create-key-dialog";
import { RevokeKeyButton } from "@/components/key-actions";
import { DeleteFileButton } from "@/components/file-actions";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const appUrl = resolveAppUrl();

  const [keys, files] = await Promise.all([
    db
      .select()
      .from(uploadKey)
      .where(eq(uploadKey.userId, session.user.id))
      .orderBy(desc(uploadKey.createdAt)),
    db
      .select()
      .from(file)
      .where(eq(file.userId, session.user.id))
      .orderBy(desc(file.createdAt)),
  ]);

  const now = new Date();

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-mono text-xl font-semibold">agentfiles</h1>
          <p className="text-sm text-muted-foreground">
            Signed in as {session.user.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CreateKeyDialog appUrl={appUrl} />
          <SignOutButton />
        </div>
      </header>

      {/* Upload keys */}
      <section className="mb-10">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
          <KeyRound className="size-4" /> Upload keys
        </h2>
        {keys.length === 0 ? (
          <EmptyState
            title="No upload keys yet"
            body="Create a key to generate a prompt your agent can use to upload files."
          />
        ) : (
          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Label</TableHead>
                  <TableHead>Key</TableHead>
                  <TableHead>File lifetime</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {keys.map((k) => {
                  const expired = k.expiresAt && k.expiresAt <= now;
                  const exhausted = k.uses >= k.maxUses;
                  const status = k.revoked
                    ? { label: "Revoked", variant: "destructive" as const }
                    : expired
                      ? { label: "Expired", variant: "secondary" as const }
                      : exhausted
                        ? { label: "Used", variant: "secondary" as const }
                        : { label: "Active", variant: "default" as const };
                  const active = status.label === "Active";
                  return (
                    <TableRow key={k.id}>
                      <TableCell className="font-medium">{k.label}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {k.tokenPrefix}
                      </TableCell>
                      <TableCell>
                        {humanDuration(k.fileExpirySeconds)}
                      </TableCell>
                      <TableCell>
                        {k.maxUses === 1
                          ? "Single use"
                          : `${k.uses} / multi`}
                      </TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {active && <RevokeKeyButton keyId={k.id} />}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {/* Files */}
      <section>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
          <FileBox className="size-4" /> Files
        </h2>
        {files.length === 0 ? (
          <EmptyState
            title="No files uploaded yet"
            body="Once your agent uploads a file, it will appear here with a shareable link."
          />
        ) : (
          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Downloads</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {files.map((f) => {
                  const expired = f.expiresAt <= now;
                  return (
                    <TableRow key={f.id}>
                      <TableCell className="font-medium">
                        {f.originalName}
                      </TableCell>
                      <TableCell>{formatBytes(f.sizeBytes)}</TableCell>
                      <TableCell>{f.downloadCount}</TableCell>
                      <TableCell>
                        {expired ? (
                          <Badge variant="secondary">Expired</Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            {relativeTime(f.expiresAt, now)}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="flex justify-end gap-1">
                        {!expired && (
                          <Button variant="outline" size="sm" asChild>
                            <a href={`/f/${f.downloadToken}`}>Download</a>
                          </Button>
                        )}
                        <DeleteFileButton fileId={f.id} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-dashed p-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
