import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  displayName: string;
  email: string;
  reflectionTone: "gentle" | "direct";
};

export async function getProfile(): Promise<Profile> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("profiles")
    .select("display_name, reflection_tone")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;

  return {
    displayName: data?.display_name ?? "",
    email: user.email ?? "",
    reflectionTone: (data?.reflection_tone as "gentle" | "direct") ?? "gentle",
  };
}
