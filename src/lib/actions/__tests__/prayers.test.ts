import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMockSupabase, createQueryBuilder, redirectError } from "@/test/supabase-mock";

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(redirectError(url));
  }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

import { createClient } from "@/lib/supabase/server";
import { createPrayer, toggleAnswered, deletePrayer } from "../prayers";

const baseInput = { title: "Test prayer", body: "Please help with...", tags: [] as { name: string; hue: number }[] };

describe("createPrayer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects to /login and never inserts anything when signed out", async () => {
    const supabase = createMockSupabase({ user: null });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    await expect(createPrayer(baseInput)).rejects.toThrow(redirectError("/login"));
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("inserts the prayer under the caller's own user_id, not anything from input", async () => {
    const prayersBuilder = createQueryBuilder({ data: { id: "prayer-1" }, error: null });
    const supabase = createMockSupabase({ user: { id: "user-1" }, from: { prayers: prayersBuilder } });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    await expect(createPrayer(baseInput)).rejects.toThrow(redirectError("/journal/prayer-1"));

    expect(prayersBuilder.insert).toHaveBeenCalledWith({
      user_id: "user-1",
      title: "Test prayer",
      body: "Please help with...",
    });
  });

  it("reuses an existing tag by name instead of creating a duplicate", async () => {
    const prayersBuilder = createQueryBuilder({ data: { id: "prayer-1" }, error: null });
    const tagsBuilder = createQueryBuilder();
    tagsBuilder.maybeSingle = vi.fn(async () => ({ data: { id: "existing-tag" }, error: null }));
    const prayerTagsBuilder = createQueryBuilder();
    const supabase = createMockSupabase({
      user: { id: "user-1" },
      from: { prayers: prayersBuilder, tags: tagsBuilder, prayer_tags: prayerTagsBuilder },
    });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    const input = { ...baseInput, tags: [{ name: "Thanksgiving", hue: 45 }] };
    await expect(createPrayer(input)).rejects.toThrow(redirectError("/journal/prayer-1"));

    expect(tagsBuilder.insert).not.toHaveBeenCalled();
    expect(prayerTagsBuilder.insert).toHaveBeenCalledWith({
      prayer_id: "prayer-1",
      tag_id: "existing-tag",
      user_id: "user-1",
    });
  });

  it("creates a new tag when no existing tag matches the name", async () => {
    const prayersBuilder = createQueryBuilder({ data: { id: "prayer-1" }, error: null });
    const tagsBuilder = createQueryBuilder();
    tagsBuilder.maybeSingle = vi.fn(async () => ({ data: null, error: null }));
    tagsBuilder.single = vi.fn(async () => ({ data: { id: "new-tag" }, error: null }));
    const prayerTagsBuilder = createQueryBuilder();
    const supabase = createMockSupabase({
      user: { id: "user-1" },
      from: { prayers: prayersBuilder, tags: tagsBuilder, prayer_tags: prayerTagsBuilder },
    });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    const input = { ...baseInput, tags: [{ name: "Gratitude", hue: 30 }] };
    await expect(createPrayer(input)).rejects.toThrow(redirectError("/journal/prayer-1"));

    expect(tagsBuilder.insert).toHaveBeenCalledWith({ user_id: "user-1", name: "Gratitude", hue: 30 });
    expect(prayerTagsBuilder.insert).toHaveBeenCalledWith({
      prayer_id: "prayer-1",
      tag_id: "new-tag",
      user_id: "user-1",
    });
  });

  it("throws and never touches tags if the prayer insert itself fails", async () => {
    const prayersBuilder = createQueryBuilder({ data: null, error: new Error("insert failed") });
    const tagsBuilder = createQueryBuilder();
    const supabase = createMockSupabase({
      user: { id: "user-1" },
      from: { prayers: prayersBuilder, tags: tagsBuilder },
    });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    const input = { ...baseInput, tags: [{ name: "Gratitude", hue: 30 }] };
    await expect(createPrayer(input)).rejects.toThrow("insert failed");

    expect(tagsBuilder.select).not.toHaveBeenCalled();
    expect(tagsBuilder.insert).not.toHaveBeenCalled();
  });
});

describe("toggleAnswered", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("stamps answered_at with the current time when marking answered", async () => {
    const prayersBuilder = createQueryBuilder({ data: null, error: null });
    const supabase = createMockSupabase({ from: { prayers: prayersBuilder } });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    await toggleAnswered("prayer-1", true);

    const call = prayersBuilder.update.mock.calls[0][0];
    expect(call.answered).toBe(true);
    expect(typeof call.answered_at).toBe("string");
    expect(new Date(call.answered_at).toString()).not.toBe("Invalid Date");
  });

  it("clears answered_at when un-marking answered", async () => {
    const prayersBuilder = createQueryBuilder({ data: null, error: null });
    const supabase = createMockSupabase({ from: { prayers: prayersBuilder } });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    await toggleAnswered("prayer-1", false);

    expect(prayersBuilder.update).toHaveBeenCalledWith({ answered: false, answered_at: null });
  });
});

describe("deletePrayer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deletes the given prayer and redirects to the journal", async () => {
    const prayersBuilder = createQueryBuilder({ data: null, error: null });
    const supabase = createMockSupabase({ from: { prayers: prayersBuilder } });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    await expect(deletePrayer("prayer-1")).rejects.toThrow(redirectError("/journal"));

    expect(prayersBuilder.delete).toHaveBeenCalled();
    expect(prayersBuilder.eq).toHaveBeenCalledWith("id", "prayer-1");
  });
});
