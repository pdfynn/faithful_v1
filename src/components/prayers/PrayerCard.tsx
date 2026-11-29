"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Prayer } from "@/lib/types";
import { Tag } from "@/components/ui/Tag";
import { StarIcon, MoreVerticalIcon, PencilIcon, TrashIcon } from "@/components/ui/icons";
import { AnsweredBadge } from "./AnsweredBadge";
import { deletePrayer, toggleFavorite } from "@/lib/actions/prayers";

type PrayerCardProps = {
  prayer: Prayer;
  variant?: "compact" | "list";
};

export function PrayerCard({ prayer, variant = "list" }: PrayerCardProps) {
  const isCompact = variant === "compact";
  const router = useRouter();
  const [favorite, setFavorite] = useState(prayer.favorite);
  const [, startTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setConfirmingDelete(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  function handleToggleFavorite(e: React.MouseEvent) {
    // Stop the click from bubbling to the surrounding <Link> so starring
    // a prayer doesn't also navigate into its detail page.
    e.preventDefault();
    e.stopPropagation();
    const next = !favorite;
    setFavorite(next);
    startTransition(() => toggleFavorite(prayer.id, next));
  }

  function handleMenuToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setMenuOpen((v) => !v);
    setConfirmingDelete(false);
  }

  function handleEdit(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    router.push(`/journal/${prayer.id}/edit`);
  }

  function handleDelete(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    // deletePrayer redirects on success, which throws internally — that's
    // expected, not an error, so no try/catch here.
    startDeleteTransition(() => deletePrayer(prayer.id));
  }

  const menu = (
    <div className="relative shrink-0" ref={menuRef}>
      <button type="button" onClick={handleMenuToggle} aria-label="Prayer options" className="text-muted-soft hover:text-ink">
        <MoreVerticalIcon />
      </button>
      {menuOpen && (
        <div
          className="absolute top-[calc(100%+6px)] right-0 w-40 bg-surface border border-border rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.14)] z-10 py-1.5 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {!confirmingDelete ? (
            <>
              <button
                type="button"
                onClick={handleEdit}
                className="flex items-center gap-2.5 w-full text-left text-sm px-3.5 py-2 text-ink hover:bg-panel"
              >
                <PencilIcon /> Edit
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setConfirmingDelete(true);
                }}
                className="flex items-center gap-2.5 w-full text-left text-sm px-3.5 py-2 text-danger hover:bg-danger-soft"
              >
                <TrashIcon /> Delete
              </button>
            </>
          ) : (
            <div className="px-3.5 py-2">
              <div className="text-[13px] text-danger-text mb-2">Delete this prayer?</div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="text-sm font-medium text-danger"
                >
                  {isDeleting ? "Deleting…" : "Confirm"}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setConfirmingDelete(false);
                  }}
                  className="text-sm text-muted"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <Link
      href={`/journal/${prayer.id}`}
      className="block bg-surface border border-border rounded-2xl px-6 py-5 hover:border-border-strong transition-colors"
    >
      {isCompact ? (
        <div className="flex items-start justify-between gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5 mb-2">
              <span className="text-sm text-muted">{prayer.date}</span>
              {prayer.tags.map((tag) => (
                <Tag key={tag.name} name={tag.name} hue={tag.hue} />
              ))}
            </div>
            <div className="font-serif text-[17px] text-ink leading-snug truncate">
              {prayer.title || prayer.preview}
            </div>
          </div>
          {prayer.answered && <AnsweredBadge />}
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-sm text-muted">{prayer.date}</span>
              {prayer.tags.map((tag) => (
                <Tag key={tag.name} name={tag.name} hue={tag.hue} />
              ))}
            </div>
            <div className="flex items-center gap-3.5">
              {prayer.answered && <AnsweredBadge />}
              <button type="button" onClick={handleToggleFavorite} aria-label="Toggle favorite">
                <StarIcon filled={favorite} className={favorite ? "text-amber" : "text-muted-soft"} />
              </button>
              {menu}
            </div>
          </div>
          {prayer.title && (
            <div className="font-serif text-[17px] text-ink-strong mb-1">{prayer.title}</div>
          )}
          <div className="font-serif text-[17px] leading-relaxed text-ink">
            {prayer.preview}
          </div>
        </div>
      )}
    </Link>
  );
}
