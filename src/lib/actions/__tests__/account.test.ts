import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMockSupabase, redirectError } from "@/test/supabase-mock";

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    // Mirrors what Next.js really does: redirect() throws to unwind the call stack.
    throw new Error(redirectError(url));
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteAccount } from "../account";

describe("deleteAccount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects to /login and never touches the admin client when signed out", async () => {
    const supabase = createMockSupabase({ user: null });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    await expect(deleteAccount()).rejects.toThrow(redirectError("/login"));

    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it("deletes exactly the caller's own account, derived from their session", async () => {
    const supabase = createMockSupabase({ user: { id: "user-1" } });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    const deleteUser = vi.fn(async () => ({ error: null }));
    vi.mocked(createAdminClient).mockReturnValue({
      auth: { admin: { deleteUser } },
    } as never);

    await expect(deleteAccount()).rejects.toThrow(redirectError("/login"));

    // The critical property: the admin API is only ever asked to delete
    // the ID that came from the verified session -- never anything that
    // could be influenced by caller-supplied input.
    expect(deleteUser).toHaveBeenCalledWith("user-1");
    expect(deleteUser).toHaveBeenCalledTimes(1);
    expect(supabase.auth.signOut).toHaveBeenCalledTimes(1);
  });

  it("does not sign out or redirect if the admin delete fails", async () => {
    const supabase = createMockSupabase({ user: { id: "user-1" } });
    vi.mocked(createClient).mockResolvedValue(supabase as never);

    const deleteUser = vi.fn(async () => ({ error: new Error("boom") }));
    vi.mocked(createAdminClient).mockReturnValue({
      auth: { admin: { deleteUser } },
    } as never);

    // A failed deletion must surface as an error, not silently proceed to
    // sign the user out of an account that still exists.
    await expect(deleteAccount()).rejects.toThrow("boom");
    expect(supabase.auth.signOut).not.toHaveBeenCalled();
  });
});
