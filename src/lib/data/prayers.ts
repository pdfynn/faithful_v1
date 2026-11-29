import { createClient } from "@/lib/supabase/server";
import type { Prayer, PrayerUpdate, Tag } from "@/lib/types";

// Row shape returned by Supabase's nested-select syntax below — the
// `prayer_tags(tags(...))` join comes back as an array of wrapper objects,
// not a flat tag list, so we unwrap it in toPrayer().
type PrayerRow = {
  id: string;
  title: string;
  body: string;
  favorite: boolean;
  answered: boolean;
  answered_at: string | null;
  created_at: string;
  prayer_tags: { tags: { name: string; hue: number } | null }[];
  prayer_updates: { id: string; body: string; created_at: string }[];
};

const PRAYER_SELECT = `
  id, title, body, favorite, answered, answered_at, created_at,
  prayer_tags ( tags ( name, hue ) ),
  prayer_updates ( id, body, created_at )
`;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function relativeDuration(fromISO: string, toISO: string): string {
  const days = Math.round((new Date(toISO).getTime() - new Date(fromISO).getTime()) / 86_400_000);
  if (days <= 0) return "same day";
  if (days === 1) return "1 day";
  if (days < 14) return `${days} days`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  return `${Math.round(days / 30)} months`;
}

function toPrayer(row: PrayerRow): Prayer {
  const updates: PrayerUpdate[] = [...row.prayer_updates]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((u) => ({ date: formatDate(u.created_at), text: u.body }));

  return {
    id: row.id,
    date: formatDate(row.created_at),
    tags: row.prayer_tags
      .map((pt) => pt.tags)
      .filter((t): t is { name: string; hue: number } => t !== null),
    title: row.title,
    preview: row.body.length > 140 ? `${row.body.slice(0, 140)}…` : row.body,
    body: row.body,
    favorite: row.favorite,
    answered: row.answered,
    answeredAfter:
      row.answered && row.answered_at ? relativeDuration(row.created_at, row.answered_at) : undefined,
    updates,
  };
}

export async function getPrayers(): Promise<Prayer[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prayers")
    .select(PRAYER_SELECT)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as unknown as PrayerRow[]).map(toPrayer);
}

export async function getFavoritePrayers(): Promise<Prayer[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prayers")
    .select(PRAYER_SELECT)
    .eq("favorite", true)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as unknown as PrayerRow[]).map(toPrayer);
}

export async function getAnsweredPrayers(): Promise<Prayer[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prayers")
    .select(PRAYER_SELECT)
    .eq("answered", true)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as unknown as PrayerRow[]).map(toPrayer);
}

export async function getPrayerById(id: string): Promise<Prayer | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prayers")
    .select(PRAYER_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? toPrayer(data as unknown as PrayerRow) : null;
}

export async function getTags(): Promise<Tag[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tags")
    .select("name, hue")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data;
}

export type TagWithId = Tag & { id: string };

// Used by the settings page's tag manager, which needs a stable id to
// target rename/delete actions at (getTags() only returns name+hue,
// which is all the journal feed and new-prayer form need).
export async function getTagsWithIds(): Promise<TagWithId[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tags")
    .select("id, name, hue")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data;
}

export type Stats = {
  totalPrayers: number;
  answeredRate: number;
  mostUsedTag: Tag | null;
  currentStreak: number;
};

export async function getStats(): Promise<Stats> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("prayers")
    .select("created_at, answered, prayer_tags ( tags ( name, hue ) )");

  if (error) throw error;

  const total = data.length;
  const answeredCount = data.filter((p) => p.answered).length;
  const answeredRate = total > 0 ? Math.round((answeredCount / total) * 100) : 0;

  const tagCounts = new Map<string, { count: number; hue: number }>();
  for (const prayer of data) {
    for (const pt of prayer.prayer_tags) {
      const tag = pt.tags as unknown as { name: string; hue: number } | null;
      if (!tag) continue;
      const current = tagCounts.get(tag.name);
      tagCounts.set(tag.name, { count: (current?.count ?? 0) + 1, hue: tag.hue });
    }
  }
  let mostUsedTag: Tag | null = null;
  let bestCount = 0;
  for (const [name, { count, hue }] of tagCounts) {
    if (count > bestCount) {
      bestCount = count;
      mostUsedTag = { name, hue };
    }
  }

  // Current streak: consecutive calendar days with at least one prayer,
  // counting back from today. Resets to 0 if nothing was logged today.
  const dayKeys = new Set(data.map((p) => new Date(p.created_at).toDateString()));
  let currentStreak = 0;
  const cursor = new Date();
  while (dayKeys.has(cursor.toDateString())) {
    currentStreak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { totalPrayers: total, answeredRate, mostUsedTag, currentStreak };
}
