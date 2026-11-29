"use client";

import { useState, useTransition } from "react";
import type { Prayer, Tag as TagType } from "@/lib/types";
import { Tag } from "@/components/ui/Tag";
import { Button } from "@/components/ui/Button";
import { createPrayer, updatePrayer } from "@/lib/actions/prayers";

const COLOR_HUES = [150, 230, 40, 320, 90, 260];

function todayLabel() {
  const now = new Date();
  const date = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${date} · ${time}`;
}

type NewPrayerFormProps = {
  tagPalette: TagType[];
  // Pass the existing prayer to switch the form into edit mode: fields
  // are prefilled and saving calls updatePrayer instead of createPrayer.
  prayer?: Prayer;
};

export function NewPrayerForm({ tagPalette, prayer }: NewPrayerFormProps) {
  const isEditing = !!prayer;
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState(prayer?.title ?? "");
  const [text, setText] = useState(prayer?.body ?? "");
  const [tags, setTags] = useState<TagType[]>(() => {
    const known = new Set(tagPalette.map((t) => t.name));
    const extra = (prayer?.tags ?? []).filter((t) => !known.has(t.name));
    return [...tagPalette, ...extra];
  });
  const [selected, setSelected] = useState<string[]>(prayer?.tags.map((t) => t.name) ?? []);
  const [addingTag, setAddingTag] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagHue, setNewTagHue] = useState(COLOR_HUES[0]);

  function toggleTag(name: string) {
    setSelected((s) => (s.includes(name) ? s.filter((n) => n !== name) : [...s, name]));
  }

  function addTag() {
    const name = newTagName.trim();
    if (!name) return;
    setTags((t) => [...t, { name, hue: newTagHue }]);
    setSelected((s) => [...s, name]);
    setNewTagName("");
    setAddingTag(false);
  }

  function handleSave() {
    if (!title.trim() || !text.trim()) return;
    const selectedTags = tags.filter((t) => selected.includes(t.name));
    const input = { title: title.trim(), body: text, tags: selectedTags };
    // createPrayer/updatePrayer redirect on success, which throws
    // internally — that's expected, not an error, so no try/catch here.
    startTransition(() =>
      isEditing ? updatePrayer(prayer.id, input) : createPrayer(input)
    );
  }

  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <h1 className="font-serif text-[28px]">{isEditing ? "Edit prayer" : "New prayer"}</h1>
        <Button size="sm" onClick={handleSave} disabled={isPending || !title.trim() || !text.trim()}>
          {isPending ? "Saving…" : isEditing ? "Save changes" : "Save prayer"}
        </Button>
      </div>
      <div className="text-[13px] text-muted mb-7">{todayLabel()}</div>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Give this prayer a title"
        className="w-full bg-surface border border-border rounded-2xl px-6 py-4 mb-4 font-serif text-xl text-ink-strong placeholder:text-muted focus:outline-none focus:border-border-strong"
      />

      <div className="bg-surface border border-border rounded-2xl p-1 mb-7">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Lord, I come to you today..."
          className="w-full min-h-[260px] border-none bg-transparent resize-none p-6 font-serif text-lg leading-relaxed text-ink focus:outline-none"
        />
      </div>

      <div className="mb-3.5 text-sm font-medium text-ink-soft">Tags</div>
      <div className="flex flex-wrap gap-2.5 mb-6">
        {tags.map((tag) => (
          <button key={tag.name} type="button" onClick={() => toggleTag(tag.name)} className="rounded-full">
            <Tag name={tag.name} hue={tag.hue} size="md" selected={selected.includes(tag.name)} />
          </button>
        ))}
        <button
          type="button"
          onClick={() => setAddingTag((v) => !v)}
          className="text-sm px-[18px] py-[9px] rounded-full bg-panel border-[1.5px] border-dashed border-border-strong text-muted"
        >
          + New tag
        </button>
      </div>

      {addingTag && (
        <div className="bg-surface border border-border rounded-2xl px-6 py-5">
          <div className="text-[13px] text-muted mb-3">
            Choose a color{newTagName ? ` for "${newTagName}"` : ""}
          </div>
          <div className="flex items-center gap-3 mb-4">
            <input
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="Tag name"
              className="bg-panel border border-border-strong rounded-xl px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none w-48"
            />
            <div className="flex gap-3">
              {COLOR_HUES.map((hue) => (
                <button
                  key={hue}
                  type="button"
                  onClick={() => setNewTagHue(hue)}
                  aria-label={`Color ${hue}`}
                  className="w-[30px] h-[30px] rounded-full"
                  style={{
                    background: `oklch(80% 0.08 ${hue})`,
                    outline: newTagHue === hue ? "2px solid var(--color-sage)" : undefined,
                    outlineOffset: 2,
                  }}
                />
              ))}
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={addTag}>
            Add tag
          </Button>
        </div>
      )}
    </div>
  );
}
