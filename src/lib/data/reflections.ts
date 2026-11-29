import { createClient } from "@/lib/supabase/server";
import type { ParsedReflection } from "@/lib/reflection-format";

export async function getReflection(prayerId: string): Promise<ParsedReflection | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_reflections")
    .select("text, verse, verse_ref, question")
    .eq("prayer_id", prayerId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return { text: data.text, verse: data.verse, verseRef: data.verse_ref, question: data.question };
}
