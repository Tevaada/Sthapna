"use client";

import {
  KeyRound,
  Copy,
} from "lucide-react";

import Button from "@/components/ui/Button";

import { useToast } from "@/components/ui/feedback/ToastProvider";

export default function WorkspaceInviteCode({
  inviteCode,
}) {
  const { showToast } = useToast();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(inviteCode);

      showToast({
        type: "success",
        title: "Invitation code copied",
        description:
          "Share this code with your team members.",
      });
    } catch {
      showToast({
        type: "error",
        title: "Unable to copy invitation code",
        description:
          "Please select and copy the code manually.",
      });
    }
  }

  if (!inviteCode) {
    return null;
  }

  return (
    <div
      className="
        rounded-lg border border-border
        bg-background p-3
      "
    >
      <div className="flex items-center gap-2">
        <KeyRound
          size={14}
          className="text-muted"
          aria-hidden="true"
        />

        <p className="text-xs font-semibold text-muted">
          INVITATION CODE
        </p>
      </div>

      <div className="mt-2 flex items-center justify-between gap-3">
        <span
          className="
            select-all break-all font-mono
            text-lg font-semibold
            tracking-wider text-foreground
          "
        >
          {inviteCode}
        </span>

        <Button
          variant="outline"
          size="sm"
          icon={Copy}
          onClick={handleCopy}
          aria-label="Copy invitation code"
        >
          Copy
        </Button>
      </div>

      <p className="mt-2 text-xs text-muted">
        Share this code with your team members.
      </p>
    </div>
  );
}