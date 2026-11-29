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

export async function updateDisplayName(name: string) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: name })
    .eq("id", user.id);
  if (error) throw error;
  revalidatePath("/settings");
  revalidatePath("/dashboard");
}

export async function updateReflectionTone(tone: "gentle" | "direct") {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("profiles")
    .update({ reflection_tone: tone })
    .eq("id", user.id);
  if (error) throw error;
  revalidatePath("/settings");
}
