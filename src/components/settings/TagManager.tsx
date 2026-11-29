"use client";

import { useState, useTransition } from "react";
import type { TagWithId } from "@/lib/data/prayers";
import { Tag } from "@/components/ui/Tag";
import { Button } from "@/components/ui/Button";
import { PencilIcon, TrashIcon } from "@/components/ui/icons";
import { createTag, deleteTag, renameTag, updateTagHue } from "@/lib/actions/tags";

const COLOR_HUES = [150, 230, 40, 320, 90, 260];

export function TagManager({ initialTags }: { initialTags: TagWithId[] }) {
  const [tags, setTags] = useState(initialTags);
  const [, startTransition] = useTransition();

  const [name, setName] = useState("");
  const [hue, setHue] = useState(COLOR_HUES[0]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState("");

  function addTag() {
    const trimmed = name.trim();
    if (!trimmed) return;
    // Optimistic placeholder id; the real row (and its id) lands via
    // revalidatePath on the next navigation/refresh — fine for this
    // session since we don't need the real id until a further edit.
    setTags((t) => [...t, { id: `pending-${Date.now()}`, name: trimmed, hue }]);
    setName("");
    startTransition(() => createTag(trimmed, hue));
  }

  function removeTag(id: string) {
    setTags((t) => t.filter((tag) => tag.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setEditingDraft("");
    }
    startTransition(() => deleteTag(id));
  }

  function startEdit(tag: TagWithId) {
    setEditingId(tag.id);
    setEditingDraft(tag.name);
  }

  function saveEdit() {
    if (editingId == null) return;
    const trimmed = editingDraft.trim();
    const id = editingId;
    setTags((t) => t.map((tag) => (tag.id === id ? { ...tag, name: trimmed || tag.name } : tag)));
    setEditingId(null);
    setEditingDraft("");
    if (trimmed) startTransition(() => renameTag(id, trimmed));
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingDraft("");
  }

  function setEditingHue(hueValue: number) {
    if (editingId == null) return;
    const id = editingId;
    setTags((t) => t.map((tag) => (tag.id === id ? { ...tag, hue: hueValue } : tag)));
    startTransition(() => updateTagHue(id, hueValue));
  }

  return (
    <div>
      <div className="flex flex-col gap-2.5 mb-6">
        {tags.map((tag) => {
          const isEditing = tag.id === editingId;
          return (
            <div key={tag.id} className="flex items-center justify-between py-1.5 min-h-[34px]">
              {isEditing ? (
                <div className="flex items-center gap-3.5 flex-1 flex-wrap">
                  <input
                    value={editingDraft}
                    onChange={(e) => setEditingDraft(e.target.value)}
                    autoFocus
                    className="text-[13px] px-3.5 py-1.5 rounded-full border-[1.5px] border-sage bg-surface text-ink focus:outline-none w-[170px]"
                  />
                  <div className="flex gap-2">
                    {COLOR_HUES.map((h) => (
                      <button
                        key={h}
                        type="button"
                        aria-label={`Color ${h}`}
                        onClick={() => setEditingHue(h)}
                        className="w-5 h-5 rounded-full"
                        style={{
                          background: `oklch(80% 0.08 ${h})`,
                          outline: tag.hue === h ? "2px solid var(--color-ink-soft)" : undefined,
                          outlineOffset: 2,
                        }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={saveEdit}
                    className="text-xs font-medium text-sage-text"
                  >
                    Save
                  </button>
                  <button type="button" onClick={cancelEdit} className="text-xs text-muted">
                    Cancel
                  </button>
                </div>
              ) : (
                <Tag name={tag.name} hue={tag.hue} />
              )}
              <div className="flex items-center gap-4 shrink-0">
                <button
                  type="button"
                  aria-label={`Rename ${tag.name}`}
                  onClick={() => startEdit(tag)}
                  className="text-muted"
                >
                  <PencilIcon />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${tag.name}`}
                  onClick={() => removeTag(tag.id)}
                  className="text-danger/80 hover:text-danger"
                >
                  <TrashIcon />
                </button>
              </div>
            </div>
          );
        })}
        {tags.length === 0 && <div className="text-sm text-muted">No tags yet.</div>}
      </div>

      <div className="border-t border-border pt-[22px]">
        <div className="text-[13px] font-medium text-ink-soft mb-3.5">Create new tag</div>
        <div className="flex items-center gap-3.5 flex-wrap">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tag name"
            className="bg-panel border border-border-strong rounded-xl px-4 py-3 text-[15px] text-ink placeholder:text-muted focus:outline-none w-[220px]"
          />
          <div className="flex gap-2.5">
            {COLOR_HUES.map((h) => (
              <button
                key={h}
                type="button"
                aria-label={`Color ${h}`}
                onClick={() => setHue(h)}
                className="w-[26px] h-[26px] rounded-full"
                style={{
                  background: `oklch(80% 0.08 ${h})`,
                  outline: hue === h ? "2px solid var(--color-sage)" : undefined,
                  outlineOffset: 2,
                }}
              />
            ))}
          </div>
          <Button size="sm" onClick={addTag}>
            Add tag
          </Button>
        </div>
      </div>
    </div>
  );
}
