"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Deletes the signed-in user's auth.users row via the Admin API. Every app
// table (profiles, tags, prayers, prayer_tags, prayer_updates,
// ai_reflections) has `on delete cascade` back to auth.users, so this one
// call is enough to erase everything the account owns.
export async function deleteAccount() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) throw error;

  await supabase.auth.signOut();
  redirect("/login");
}
