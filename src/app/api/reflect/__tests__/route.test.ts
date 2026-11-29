import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { createMockSupabase, createQueryBuilder } from "@/test/supabase-mock";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/claude", () => ({
  streamReflection: vi.fn(),
}));

import { createClient } from "@/lib/supabase/server";
import { streamReflection } from "@/lib/claude";
import { POST } from "../route";

function postRequest(body: unknown) {
  return new NextRequest("http://localhost/api/reflect", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// Anthropic's SDK stream yields events like this; the route only reacts to
// content_block_delta / text_delta ones and ignores everything else.
async function* fakeClaudeStream(chunks: string[]) {
  yield { type: "message_start" };
  for (const text of chunks) {
    yield { type: "content_block_delta", delta: { type: "text_delta", text } };
  }
  yield { type: "message_stop" };
}

const REFLECTION_CHUNKS = [
  "REFLECTION: God sees you in this.\n",
  "VERSE: Cast all your anxiety on him.\n",
  "VERSE_REF: 1 Peter 5:7\n",
  "QUESTION: What is God inviting you to release?",
];

describe("POST /api/reflect", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects a request with no prayerId", async () => {
    const res = await POST(postRequest({}));
    expect(res.status).toBe(400);
  });

  it("rejects an unauthenticated request", async () => {
    const supabase = createMockSupabase({ user: null });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    const res = await POST(postRequest({ prayerId: "prayer-1" }));
    expect(res.status).toBe(401);
    expect(streamReflection).not.toHaveBeenCalled();
  });

  it("refuses to regenerate a reflection that already exists", async () => {
    const aiReflectionsBuilder = createQueryBuilder({ data: { id: "existing-reflection" }, error: null });
    const supabase = createMockSupabase({
      user: { id: "user-1" },
      from: { ai_reflections: aiReflectionsBuilder },
    });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    const res = await POST(postRequest({ prayerId: "prayer-1" }));
    expect(res.status).toBe(409);
    expect(streamReflection).not.toHaveBeenCalled();
  });

  it("404s when the prayer doesn't exist (or isn't the caller's)", async () => {
    const aiReflectionsBuilder = createQueryBuilder({ data: null, error: null });
    const prayersBuilder = createQueryBuilder({ data: null, error: null });
    const supabase = createMockSupabase({
      user: { id: "user-1" },
      from: { ai_reflections: aiReflectionsBuilder, prayers: prayersBuilder },
    });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    const res = await POST(postRequest({ prayerId: "prayer-1" }));
    expect(res.status).toBe(404);
  });

  it("streams the reflection text and saves the parsed result after completion", async () => {
    const aiReflectionsBuilder = createQueryBuilder({ data: null, error: null });
    const prayersBuilder = createQueryBuilder({
      data: {
        id: "prayer-1",
        title: "Morning prayer",
        body: "Lord, thank you.",
        prayer_tags: [{ tags: { name: "Thanksgiving" } }, { tags: null }],
      },
      error: null,
    });
    const profilesBuilder = createQueryBuilder({ data: { reflection_tone: "gentle" }, error: null });
    const supabase = createMockSupabase({
      user: { id: "user-1" },
      from: { ai_reflections: aiReflectionsBuilder, prayers: prayersBuilder, profiles: profilesBuilder },
    });
    vi.mocked(createClient).mockResolvedValue(supabase as never);
    vi.mocked(streamReflection).mockReturnValue(fakeClaudeStream(REFLECTION_CHUNKS) as never);

    const res = await POST(postRequest({ prayerId: "prayer-1" }));
    expect(res.status).toBe(200);

    const streamedText = await res.text();
    expect(streamedText).toBe(REFLECTION_CHUNKS.join(""));

    // The route saves before closing the stream, so by the time res.text()
    // resolves (stream closed), the insert has already happened.
    expect(aiReflectionsBuilder.insert).toHaveBeenCalledWith({
      prayer_id: "prayer-1",
      user_id: "user-1",
      text: "God sees you in this.",
      verse: "Cast all your anxiety on him.",
      verse_ref: "1 Peter 5:7",
      question: "What is God inviting you to release?",
    });

    // Null tag links (a prayer_tags row whose joined tag was itself deleted)
    // must be filtered out rather than passed through to Claude as "null".
    const streamCall = vi.mocked(streamReflection).mock.calls[0][0];
    expect(streamCall.tags).toEqual(["Thanksgiving"]);
  });

  it("falls back to 'gentle' tone when the profile has none set", async () => {
    const aiReflectionsBuilder = createQueryBuilder({ data: null, error: null });
    const prayersBuilder = createQueryBuilder({
      data: { id: "prayer-1", title: "T", body: "B", prayer_tags: [] },
      error: null,
    });
    const profilesBuilder = createQueryBuilder({ data: null, error: null });
    const supabase = createMockSupabase({
      user: { id: "user-1" },
      from: { ai_reflections: aiReflectionsBuilder, prayers: prayersBuilder, profiles: profilesBuilder },
    });
    vi.mocked(createClient).mockResolvedValue(supabase as never);
    vi.mocked(streamReflection).mockReturnValue(fakeClaudeStream(["REFLECTION: x"]) as never);

    await POST(postRequest({ prayerId: "prayer-1" }));

    const streamCall = vi.mocked(streamReflection).mock.calls[0][0];
    expect(streamCall.tone).toBe("gentle");
  });

  it("respects the profile's 'direct' tone preference", async () => {
    const aiReflectionsBuilder = createQueryBuilder({ data: null, error: null });
    const prayersBuilder = createQueryBuilder({
      data: { id: "prayer-1", title: "T", body: "B", prayer_tags: [] },
      error: null,
    });
    const profilesBuilder = createQueryBuilder({ data: { reflection_tone: "direct" }, error: null });
    const supabase = createMockSupabase({
      user: { id: "user-1" },
      from: { ai_reflections: aiReflectionsBuilder, prayers: prayersBuilder, profiles: profilesBuilder },
    });
    vi.mocked(createClient).mockResolvedValue(supabase as never);
    vi.mocked(streamReflection).mockReturnValue(fakeClaudeStream(["REFLECTION: x"]) as never);

    await POST(postRequest({ prayerId: "prayer-1" }));

    const streamCall = vi.mocked(streamReflection).mock.calls[0][0];
    expect(streamCall.tone).toBe("direct");
  });
});
