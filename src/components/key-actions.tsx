"use client";

import { useTransition } from "react";
import { Ban } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { revokeUploadKey } from "@/app/dashboard/actions";

export function RevokeKeyButton({ keyId }: { keyId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await revokeUploadKey(keyId);
          toast.success("Key revoked");
        })
      }
    >
      <Ban className="size-4" />
      Revoke
    </Button>
  );
}
