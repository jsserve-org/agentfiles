"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CopyButton } from "@/components/copy-button";
import { createUploadKey } from "@/app/dashboard/actions";
import { buildAgentPrompt } from "@/lib/prompt";

const LIFETIME_PRESETS: { label: string; seconds: number }[] = [
  { label: "1 hour", seconds: 3600 },
  { label: "6 hours", seconds: 21600 },
  { label: "24 hours", seconds: 86400 },
  { label: "3 days", seconds: 259200 },
  { label: "7 days", seconds: 604800 },
];

export function CreateKeyDialog({ appUrl }: { appUrl: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [label, setLabel] = useState("");
  const [lifetime, setLifetime] = useState("86400");
  const [singleUse, setSingleUse] = useState("true");
  const [maxSizeMb, setMaxSizeMb] = useState("");
  const [keyValidDays, setKeyValidDays] = useState("7");

  // populated after a key is created
  const [created, setCreated] = useState<{
    token: string;
    prompt: string;
  } | null>(null);

  function resetForm() {
    setLabel("");
    setLifetime("86400");
    setSingleUse("true");
    setMaxSizeMb("");
    setKeyValidDays("7");
    setCreated(null);
  }

  async function handleCreate() {
    setLoading(true);
    const fd = new FormData();
    fd.set("label", label);
    fd.set("fileExpirySeconds", lifetime);
    if (singleUse === "true") fd.set("singleUse", "on");
    if (maxSizeMb) fd.set("maxFileSizeMb", maxSizeMb);
    fd.set("keyValidDays", keyValidDays);

    const res = await createUploadKey(fd);
    setLoading(false);

    if (!res.ok || !res.token) {
      toast.error(res.error ?? "Could not create key.");
      return;
    }

    const prompt = buildAgentPrompt({
      token: res.token,
      appUrl,
      fileExpirySeconds: Number(lifetime),
      singleUse: singleUse === "true",
    });
    setCreated({ token: res.token, prompt });
    router.refresh();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) resetForm();
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          New upload key
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        {created ? (
          <>
            <DialogHeader>
              <DialogTitle>Key created</DialogTitle>
              <DialogDescription>
                Copy the prompt below and hand it to your agent. This secret key
                is shown only once — store it now.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Upload key</Label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate rounded-md border bg-muted px-3 py-2 font-mono text-sm">
                    {created.token}
                  </code>
                  <CopyButton value={created.token} size="icon" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Agent prompt</Label>
                  <CopyButton value={created.prompt} label="Copy prompt" />
                </div>
                <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md border bg-muted p-3 font-mono text-xs leading-relaxed">
                  {created.prompt}
                </pre>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => resetForm()}>
                Create another
              </Button>
              <Button onClick={() => setOpen(false)}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <KeyRound className="size-5" /> New upload key
              </DialogTitle>
              <DialogDescription>
                Configure how long uploaded files live and how many times this
                key can be used.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="label">Label</Label>
                <Input
                  id="label"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Nightly APK build"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>File lifetime</Label>
                  <Select value={lifetime} onValueChange={setLifetime}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LIFETIME_PRESETS.map((p) => (
                        <SelectItem key={p.seconds} value={String(p.seconds)}>
                          {p.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Usage</Label>
                  <Select value={singleUse} onValueChange={setSingleUse}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Single use</SelectItem>
                      <SelectItem value="false">Multi-use</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxSize">Max file size (MB)</Label>
                  <Input
                    id="maxSize"
                    type="number"
                    min={1}
                    value={maxSizeMb}
                    onChange={(e) => setMaxSizeMb(e.target.value)}
                    placeholder="default"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="validDays">Key valid for (days)</Label>
                  <Input
                    id="validDays"
                    type="number"
                    min={0}
                    value={keyValidDays}
                    onChange={(e) => setKeyValidDays(e.target.value)}
                    placeholder="0 = no expiry"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button onClick={handleCreate} disabled={loading}>
                {loading ? "Creating…" : "Create key"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
