"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteFile } from "@/app/dashboard/actions";

export function DeleteFileButton({ fileId }: { fileId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await deleteFile(fileId);
          toast.success("File deleted");
        })
      }
    >
      <Trash2 className="size-4" />
    </Button>
  );
}
