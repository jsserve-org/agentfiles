import Link from "next/link";
import { ArrowRight, KeyRound, Clock, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/session";

export default async function Home() {
  const session = await getSession();

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <span className="font-mono text-lg font-semibold tracking-tight">
          agentfiles
        </span>
        <nav className="flex items-center gap-2">
          {session ? (
            <Button asChild>
              <Link href="/dashboard">Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/sign-in">Sign in</Link>
              </Button>
              <Button asChild>
                <Link href="/sign-up">Get started</Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-12 px-6 py-16 text-center">
        <div className="space-y-6">
          <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-6xl">
            Temporary file uploads, built for AI agents
          </h1>
          <p className="mx-auto max-w-2xl text-balance text-lg text-muted-foreground">
            Mint a single-use key, hand the generated prompt to your agent, and
            let it <code className="font-mono">curl</code> a build straight to a
            shareable link. Every file self-destructs when it expires.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Button size="lg" asChild>
              <Link href={session ? "/dashboard" : "/sign-up"}>
                {session ? "Open dashboard" : "Create your first key"}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid w-full gap-4 sm:grid-cols-3">
          <Feature
            icon={<KeyRound className="size-5" />}
            title="Single-use keys"
            body="Each key uploads exactly once (or set it to multi-use). Revoke any key instantly."
          />
          <Feature
            icon={<Terminal className="size-5" />}
            title="Agent-ready prompt"
            body="Copy a ready-made prompt with the key and curl command baked in."
          />
          <Feature
            icon={<Clock className="size-5" />}
            title="Auto-expiring"
            body="Choose how long a file lives — 24 hours by default — then it's gone."
          />
        </div>
      </main>

      <footer className="px-6 py-6 text-center text-sm text-muted-foreground">
        Self-hostable · Next.js + better-auth + Drizzle
      </footer>
    </div>
  );
}

function Feature({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-5 text-left">
      <div className="mb-3 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
