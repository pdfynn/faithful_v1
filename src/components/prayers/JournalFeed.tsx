"use client";

import { useMemo, useState } from "react";
import type { Prayer, Tag as TagType } from "@/lib/types";
import { Tag } from "@/components/ui/Tag";
import { PrayerCard } from "@/components/prayers/PrayerCard";
import { CheckIcon, FilterIcon, SearchIcon } from "@/components/ui/icons";

type SortOrder = "newest" | "oldest";

type JournalFeedProps = {
  prayers: Prayer[];
  tagPalette: TagType[];
};

export function JournalFeed({ prayers, tagPalette }: JournalFeedProps) {
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [onlyAnswered, setOnlyAnswered] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    let list = prayers;
    if (activeTag) list = list.filter((p) => p.tags.some((t) => t.name === activeTag));
    if (onlyAnswered) list = list.filter((p) => p.answered);
    if (onlyFavorites) list = list.filter((p) => p.favorite);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) => p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q)
      );
    }
    if (sortOrder === "oldest") list = [...list].reverse();
    return list;
  }, [prayers, activeTag, onlyAnswered, onlyFavorites, sortOrder, query]);

  return (
    <div>
      <div className="relative mb-5">
        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-soft" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your prayers…"
          className="w-full bg-panel border border-border-strong rounded-full pl-10 pr-4 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-sage/40"
        />
      </div>

      <div className="flex items-start justify-between gap-4 mb-8">
        <div className="flex gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTag(null)}
            className={`text-[13px] px-4 py-2 rounded-full ${
              activeTag === null
                ? "bg-ink text-cream"
                : "bg-panel border border-border text-ink-soft"
            }`}
          >
            All
          </button>
          {tagPalette.map((tag) => (
            <button
              key={tag.name}
              type="button"
              onClick={() => setActiveTag(tag.name === activeTag ? null : tag.name)}
              className="rounded-full"
            >
              <Tag name={tag.name} hue={tag.hue} selected={activeTag === tag.name || activeTag === null} />
            </button>
          ))}
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setFilterOpen((v) => !v)}
            className="flex items-center gap-2 text-[13px] px-4 py-2 rounded-full bg-panel border border-border text-ink-soft"
          >
            <FilterIcon />
            Filter
          </button>

          {filterOpen && (
            <div className="absolute top-[calc(100%+10px)] right-0 w-60 bg-surface border border-border rounded-2xl p-5 shadow-[0_16px_40px_rgba(0,0,0,0.14)] z-10">
              <div className="text-xs tracking-wider uppercase text-muted mb-3">Status</div>
              <div className="flex flex-col gap-2.5 mb-5">
                <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
                  <span
                    className={`w-4 h-4 rounded-[5px] border-[1.5px] flex items-center justify-center ${
                      onlyAnswered ? "bg-sage border-sage text-white" : "border-border-strong"
                    }`}
                  >
                    {onlyAnswered && <CheckIcon />}
                  </span>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={onlyAnswered}
                    onChange={(e) => setOnlyAnswered(e.target.checked)}
                  />
                  Answered
                </label>
                <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
                  <span
                    className={`w-4 h-4 rounded-[5px] border-[1.5px] flex items-center justify-center ${
                      onlyFavorites ? "bg-sage border-sage text-white" : "border-border-strong"
                    }`}
                  >
                    {onlyFavorites && <CheckIcon />}
                  </span>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={onlyFavorites}
                    onChange={(e) => setOnlyFavorites(e.target.checked)}
                  />
                  Favorites
                </label>
              </div>

              <div className="text-xs tracking-wider uppercase text-muted mb-3">Sort by</div>
              <div className="flex flex-col gap-2">
                {(["newest", "oldest"] as SortOrder[]).map((order) => (
                  <button
                    key={order}
                    type="button"
                    onClick={() => setSortOrder(order)}
                    className={`text-left text-sm px-2.5 py-2 rounded-lg ${
                      sortOrder === order
                        ? "font-medium text-ink bg-sage-softer"
                        : "text-muted"
                    }`}
                  >
                    {order === "newest" ? "Newest first" : "Oldest first"}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {filtered.map((prayer) => (
          <PrayerCard key={prayer.id} prayer={prayer} variant="list" />
        ))}
        {filtered.length === 0 && (
          <div className="text-center text-muted text-sm py-16">
            No prayers match these filters.
          </div>
        )}
      </div>
    </div>
  );
}
