"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// Reuses an existing tag with this name, or creates it on the fly —
// covers both picking a default tag and typing a brand new one.
async function resolveTagId(
  supabase: SupabaseClient,
  userId: string,
  tag: { name: string; hue: number }
): Promise<string | undefined> {
  const { data: existingTag } = await supabase
    .from("tags")
    .select("id")
    .eq("user_id", userId)
    .eq("name", tag.name)
    .maybeSingle();

  if (existingTag?.id) return existingTag.id;

  const { data: newTag } = await supabase
    .from("tags")
    .insert({ user_id: userId, name: tag.name, hue: tag.hue })
    .select("id")
    .single();

  return newTag?.id;
}

type PrayerInput = { title: string; body: string; tags: { name: string; hue: number }[] };

export async function createPrayer(input: PrayerInput) {
  const { supabase, user } = await requireUser();

  const { data: prayer, error } = await supabase
    .from("prayers")
    .insert({ user_id: user.id, title: input.title, body: input.body })
    .select("id")
    .single();

  if (error || !prayer) throw error ?? new Error("Failed to create prayer");

  for (const tag of input.tags) {
    const tagId = await resolveTagId(supabase, user.id, tag);
    if (tagId) {
      await supabase.from("prayer_tags").insert({ prayer_id: prayer.id, tag_id: tagId, user_id: user.id });
    }
  }

  revalidatePath("/journal");
  redirect(`/journal/${prayer.id}`);
}

export async function updatePrayer(prayerId: string, input: PrayerInput) {
  const { supabase, user } = await requireUser();

  const { error } = await supabase
    .from("prayers")
    .update({ title: input.title, body: input.body })
    .eq("id", prayerId);

  if (error) throw error;

  // Simplest correct approach for a small tag set: drop the existing
  // links and re-create them from the submitted selection, rather than
  // diffing which tags were added/removed.
  await supabase.from("prayer_tags").delete().eq("prayer_id", prayerId);

  for (const tag of input.tags) {
    const tagId = await resolveTagId(supabase, user.id, tag);
    if (tagId) {
      await supabase.from("prayer_tags").insert({ prayer_id: prayerId, tag_id: tagId, user_id: user.id });
    }
  }

  revalidatePath("/journal");
  redirect(`/journal/${prayerId}`);
}

export async function deletePrayer(prayerId: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("prayers").delete().eq("id", prayerId);
  if (error) throw error;
  revalidatePath("/journal");
  redirect("/journal");
}

export async function toggleFavorite(prayerId: string, favorite: boolean) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("prayers").update({ favorite }).eq("id", prayerId);
  if (error) throw error;
  revalidatePath("/journal");
  revalidatePath(`/journal/${prayerId}`);
}

export async function toggleAnswered(prayerId: string, answered: boolean) {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("prayers")
    .update({ answered, answered_at: answered ? new Date().toISOString() : null })
    .eq("id", prayerId);
  if (error) throw error;
  revalidatePath("/journal");
  revalidatePath(`/journal/${prayerId}`);
}

export async function addPrayerUpdate(prayerId: string, text: string) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("prayer_updates")
    .insert({ prayer_id: prayerId, user_id: user.id, body: text });
  if (error) throw error;
  revalidatePath(`/journal/${prayerId}`);
}
