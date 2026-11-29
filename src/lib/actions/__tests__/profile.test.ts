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
import { updateDisplayName, updateReflectionTone } from "../profile";

describe("updateDisplayName", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("updates only the caller's own profile row", async () => {
    const profilesBuilder = createQueryBuilder({ data: null, error: null });
    const supabase = createMockSupabase({ user: { id: "user-1" }, from: { profiles: profilesBuilder } });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    await updateDisplayName("New Name");

    expect(profilesBuilder.update).toHaveBeenCalledWith({ display_name: "New Name" });
    expect(profilesBuilder.eq).toHaveBeenCalledWith("id", "user-1");
  });
});

describe("updateReflectionTone", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects to /login and never updates when signed out", async () => {
    const supabase = createMockSupabase({ user: null });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    await expect(updateReflectionTone("direct")).rejects.toThrow(redirectError("/login"));
    expect(supabase.from).not.toHaveBeenCalled();
  });
});
