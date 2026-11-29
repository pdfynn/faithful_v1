"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { deleteAccount } from "@/lib/actions/account";

export function DangerZone() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, startTransition] = useTransition();
  const canDelete = confirmText.trim().toLowerCase() === "delete";

  function handleDelete() {
    // deleteAccount redirects to /login on success, which throws
    // internally — that's expected, not an error.
    startTransition(() => deleteAccount());
  }

  return (
    <div className="border-t border-border mt-8 pt-7">
      {!confirmOpen ? (
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="text-sm text-danger-text"
        >
          Delete account
        </button>
      ) : (
        <div className="text-sm text-danger-text">Delete account</div>
      )}
      <p className="text-[13px] text-muted-soft mt-1.5 max-w-[480px] leading-relaxed">
        This permanently removes your prayers, tags, and reflections. This can&apos;t be undone.
      </p>

      {confirmOpen && (
        <div className="mt-[18px] bg-danger-soft border border-danger-border rounded-2xl px-[22px] py-[18px] max-w-[480px]">
          <p className="text-[13px] text-danger-text leading-relaxed mb-3.5">
            Are you sure? Type &ldquo;delete&rdquo; to confirm — this will permanently erase your journal.
          </p>
          <div className="flex items-center gap-2.5">
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder='Type "delete"'
              className="flex-1 bg-surface border border-danger-border rounded-[10px] px-3.5 py-2.5 text-[13px] text-ink placeholder:text-muted focus:outline-none"
            />
            <Button
              size="sm"
              variant="ghost"
              onClick={handleDelete}
              disabled={!canDelete || isDeleting}
              className={`text-danger! ${canDelete && !isDeleting ? "" : "opacity-40 cursor-not-allowed"}`}
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </Button>
            <button
              type="button"
              onClick={() => {
                setConfirmOpen(false);
                setConfirmText("");
              }}
              disabled={isDeleting}
              className="text-[13px] text-muted px-3.5 py-2.5"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
