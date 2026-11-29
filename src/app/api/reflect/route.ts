import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { streamReflection } from "@/lib/claude";
import { parseReflectionText } from "@/lib/reflection-format";

export async function POST(request: NextRequest) {
  const { prayerId } = await request.json();
  if (typeof prayerId !== "string") {
    return NextResponse.json({ error: "Missing prayerId" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Never regenerate — a reflection already saved for this prayer is final.
  const { data: existing } = await supabase
    .from("ai_reflections")
    .select("id")
    .eq("prayer_id", prayerId)
    .maybeSingle();
  if (existing) {
    return NextResponse.json({ error: "Reflection already exists" }, { status: 409 });
  }

  const { data: prayer, error: prayerError } = await supabase
    .from("prayers")
    .select("id, title, body, prayer_tags ( tags ( name ) )")
    .eq("id", prayerId)
    .maybeSingle();
  if (prayerError || !prayer) {
    return NextResponse.json({ error: "Prayer not found" }, { status: 404 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("reflection_tone")
    .eq("id", user.id)
    .maybeSingle();

  const prayerTags = prayer.prayer_tags as unknown as { tags: { name: string } | null }[];
  const tags = prayerTags.map((pt) => pt.tags?.name).filter((name): name is string => !!name);

  const claudeStream = streamReflection({
    title: prayer.title,
    body: prayer.body,
    tags,
    tone: (profile?.reflection_tone as "gentle" | "direct" | undefined) ?? "gentle",
  });

  const encoder = new TextEncoder();
  let full = "";

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      for await (const event of claudeStream) {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          full += event.delta.text;
          controller.enqueue(encoder.encode(event.delta.text));
        }
      }

      // Save before closing the stream, so a client that reads to the end
      // can rely on the reflection already being persisted.
      const parsed = parseReflectionText(full);
      await supabase.from("ai_reflections").insert({
        prayer_id: prayerId,
        user_id: user.id,
        text: parsed.text,
        verse: parsed.verse,
        verse_ref: parsed.verseRef,
        question: parsed.question,
      });

      controller.close();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
