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

export async function createTag(name: string, hue: number) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("tags").insert({ user_id: user.id, name, hue });
  if (error) throw error;
  revalidatePath("/settings");
}

export async function renameTag(tagId: string, name: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tags").update({ name }).eq("id", tagId);
  if (error) throw error;
  revalidatePath("/settings");
  revalidatePath("/journal");
}

export async function updateTagHue(tagId: string, hue: number) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tags").update({ hue }).eq("id", tagId);
  if (error) throw error;
  revalidatePath("/settings");
  revalidatePath("/journal");
}

export async function deleteTag(tagId: string) {
  const { supabase } = await requireUser();
  // prayer_tags rows referencing this tag cascade-delete automatically.
  const { error } = await supabase.from("tags").delete().eq("id", tagId);
  if (error) throw error;
  revalidatePath("/settings");
  revalidatePath("/journal");
}
