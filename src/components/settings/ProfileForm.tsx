"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { updateDisplayName } from "@/lib/actions/profile";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [displayName, setDisplayName] = useState(name);
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setSaved(false);
    startTransition(async () => {
      await updateDisplayName(displayName.trim());
      setSaved(true);
    });
  }

  return (
    <div>
      <div className="flex items-center gap-5 mb-6">
        <div className="w-14 h-14 rounded-full bg-blue-avatar shrink-0" />
        <div className="flex-1">
          <div className="text-[13px] font-medium text-ink-soft mb-2">Display name</div>
          <div className="flex gap-2.5 items-center">
            <input
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                setSaved(false);
              }}
              className="flex-1 max-w-[320px] bg-panel border border-border-strong rounded-xl px-4 py-3 text-[15px] text-ink focus:outline-none"
            />
            <Button size="sm" onClick={handleSave} disabled={isPending || !displayName.trim()}>
              {isPending ? "Saving…" : saved ? "Saved" : "Save"}
            </Button>
          </div>
        </div>
      </div>
      <div>
        <div className="text-[13px] font-medium text-ink-soft mb-2">Email</div>
        <div className="text-[15px] text-muted">{email}</div>
        <div className="text-xs text-muted-soft mt-1.5">Managed by your account provider.</div>
      </div>
    </div>
  );
}
