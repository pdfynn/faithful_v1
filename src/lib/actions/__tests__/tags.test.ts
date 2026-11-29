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
import { createTag, deleteTag } from "../tags";

describe("createTag", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects to /login and never inserts when signed out", async () => {
    const supabase = createMockSupabase({ user: null });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    await expect(createTag("Gratitude", 30)).rejects.toThrow(redirectError("/login"));
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("inserts the tag under the caller's own user_id", async () => {
    const tagsBuilder = createQueryBuilder({ data: null, error: null });
    const supabase = createMockSupabase({ user: { id: "user-1" }, from: { tags: tagsBuilder } });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    await createTag("Gratitude", 30);

    expect(tagsBuilder.insert).toHaveBeenCalledWith({ user_id: "user-1", name: "Gratitude", hue: 30 });
  });
});

describe("deleteTag", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deletes the given tag by id", async () => {
    const tagsBuilder = createQueryBuilder({ data: null, error: null });
    const supabase = createMockSupabase({ from: { tags: tagsBuilder } });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    await deleteTag("tag-1");

    expect(tagsBuilder.delete).toHaveBeenCalled();
    expect(tagsBuilder.eq).toHaveBeenCalledWith("id", "tag-1");
  });
});
