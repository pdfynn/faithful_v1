"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import type { Prayer } from "@/lib/types";
import type { ParsedReflection } from "@/lib/reflection-format";
import { parseReflectionText } from "@/lib/reflection-format";
import { Tag } from "@/components/ui/Tag";
import { StarIcon, PencilIcon, TrashIcon } from "@/components/ui/icons";
import { addPrayerUpdate, deletePrayer, toggleAnswered, toggleFavorite } from "@/lib/actions/prayers";

export function EntryDetail({
  prayer,
  initialReflection,
}: {
  prayer: Prayer;
  initialReflection: ParsedReflection | null;
}) {
  const [, startTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [favorite, setFavorite] = useState(prayer.favorite);
  const [answered, setAnswered] = useState(prayer.answered);
  const [updates, setUpdates] = useState(prayer.updates);
  const [addingUpdate, setAddingUpdate] = useState(false);
  const [updateText, setUpdateText] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [reflection, setReflection] = useState(initialReflection);
  const [reflectionStreaming, setReflectionStreaming] = useState(false);
  const [reflectionError, setReflectionError] = useState(false);
  const requestedReflection = useRef(false);

  // Generate a reflection once, the first time this entry is viewed with
  // none saved yet. Guarded by a ref (not just state) so React's dev-mode
  // double-invoke of effects can't fire the request twice.
  useEffect(() => {
    if (initialReflection || requestedReflection.current) return;
    requestedReflection.current = true;
    setReflectionStreaming(true);

    async function run() {
      const res = await fetch("/api/reflect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prayerId: prayer.id }),
      });

      if (!res.ok || !res.body) {
        setReflectionError(true);
        setReflectionStreaming(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let raw = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        raw += decoder.decode(value, { stream: true });
        setReflection(parseReflectionText(raw));
      }

      setReflectionStreaming(false);
    }

    run();
  }, [initialReflection, prayer.id]);

  function handleToggleFavorite() {
    const next = !favorite;
    setFavorite(next);
    startTransition(() => toggleFavorite(prayer.id, next));
  }

  function handleToggleAnswered() {
    const next = !answered;
    setAnswered(next);
    startTransition(() => toggleAnswered(prayer.id, next));
  }

  function handleAddUpdate() {
    const text = updateText.trim();
    if (!text) return;
    setUpdates((u) => [...u, { date: "Today", text }]);
    setUpdateText("");
    setAddingUpdate(false);
    startTransition(() => addPrayerUpdate(prayer.id, text));
  }

  function handleDelete() {
    // deletePrayer redirects to /journal on success, which throws
    // internally — that's expected, not an error.
    startDeleteTransition(() => deletePrayer(prayer.id));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <Link href="/journal" className="text-sm text-sage-text inline-block">
          ← Back to journal
        </Link>
        <div className="flex items-center gap-4">
          <Link href={`/journal/${prayer.id}/edit`} aria-label="Edit prayer" className="text-muted hover:text-ink">
            <PencilIcon />
          </Link>
          {!confirmingDelete ? (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              aria-label="Delete prayer"
              className="text-danger/80 hover:text-danger"
            >
              <TrashIcon />
            </button>
          ) : (
            <div className="flex items-center gap-2.5 text-[13px]">
              <span className="text-danger-text">Delete this prayer?</span>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="font-medium text-danger"
              >
                {isDeleting ? "Deleting…" : "Confirm"}
              </button>
              <button type="button" onClick={() => setConfirmingDelete(false)} className="text-muted">
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-start justify-between mb-5 gap-4">
        <div>
          <div className="text-sm text-muted mb-2.5">{prayer.date}</div>
          <div className="flex gap-2">
            {prayer.tags.map((tag) => (
              <Tag key={tag.name} name={tag.name} hue={tag.hue} />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <button type="button" onClick={handleToggleFavorite} aria-label="Toggle favorite">
            <StarIcon filled={favorite} className={favorite ? "text-amber" : "text-muted-soft"} width={22} height={22} />
          </button>
          <label className="flex items-center gap-2.5 text-sm text-sage-text cursor-pointer select-none">
            <span>Mark as answered</span>
            <button
              type="button"
              onClick={handleToggleAnswered}
              aria-pressed={answered}
              className={`w-[42px] h-6 rounded-full relative transition-colors ${
                answered ? "bg-sage" : "bg-border-strong"
              }`}
            >
              <span
                className={`absolute top-[3px] w-[18px] h-[18px] rounded-full bg-surface transition-all ${
                  answered ? "right-[3px]" : "left-[3px]"
                }`}
              />
            </button>
          </label>
        </div>
      </div>

      <h1 className="font-serif text-2xl text-ink-strong mb-3">{prayer.title}</h1>
      <div className="font-serif text-lg leading-[1.8] text-ink-strong mb-10">{prayer.body}</div>

      <div className="bg-sage-soft rounded-[20px] px-9 py-8 mb-12">
        <div className="text-xs tracking-wider uppercase text-sage-text mb-4">AI reflection</div>
        {reflectionError ? (
          <div className="text-sm text-sage-deep/80">
            Couldn&apos;t generate a reflection right now.
          </div>
        ) : !reflection && reflectionStreaming ? (
          <div className="text-sm text-sage-deep/80">Reflecting on this prayer…</div>
        ) : (
          <>
            {reflection?.text && (
              <div className="font-serif text-[18px] leading-[1.75] text-sage-deep mb-5">
                {reflection.text}
              </div>
            )}
            {reflection?.verse && (
              <div className="font-serif italic text-base text-sage-deep border-l-2 border-sage/60 pl-4 mb-5">
                &ldquo;{reflection.verse}&rdquo; {reflection.verseRef && `— ${reflection.verseRef}`}
              </div>
            )}
            {reflection?.question && (
              <div className="text-sm text-sage-deep/80">{reflection.question}</div>
            )}
          </>
        )}
      </div>

      <div className="flex items-baseline justify-between mb-[22px]">
        <h2 className="font-serif text-xl">Prayer updates</h2>
        <button
          type="button"
          onClick={() => setAddingUpdate((v) => !v)}
          className="text-[13px] text-sage-text"
        >
          + Add update
        </button>
      </div>

      {addingUpdate && (
        <div className="bg-surface border border-border rounded-2xl p-5 mb-6">
          <textarea
            value={updateText}
            onChange={(e) => setUpdateText(e.target.value)}
            placeholder="What's changed since you started praying about this?"
            className="w-full min-h-[100px] border-none bg-transparent resize-none font-serif text-base leading-relaxed text-ink focus:outline-none"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleAddUpdate}
              disabled={!updateText.trim()}
              className="text-sm px-4 py-2 rounded-full bg-sage text-white disabled:opacity-50"
            >
              Save update
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col">
        {updates.length === 0 && (
          <div className="text-sm text-muted pb-6">No updates yet.</div>
        )}
        {updates.map((update, i) => (
          <div key={update.date + i} className="flex gap-[18px]">
            <div className="flex flex-col items-center">
              <div className="w-[9px] h-[9px] rounded-full bg-sage mt-1.5 shrink-0" />
              {i < updates.length - 1 && <div className="w-px flex-1 bg-border" />}
            </div>
            <div className="pb-[26px]">
              <div className="text-[13px] text-muted mb-1.5">{update.date}</div>
              <div className="font-serif text-base leading-relaxed text-ink">{update.text}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
