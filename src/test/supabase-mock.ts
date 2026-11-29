import { vi } from "vitest";

// Supabase's real query builder is awaitable at any point in the chain
// (e.g. `await supabase.from("x").update(...).eq("id", y)`, with no
// terminal method like `.single()`) via its own `.then()` implementation --
// this fake reproduces that so it works as a drop-in stand-in.
export function createQueryBuilder(result: { data?: unknown; error?: unknown } = { data: null, error: null }) {
  const builder = {
    select: vi.fn(() => builder),
    insert: vi.fn(() => builder),
    update: vi.fn(() => builder),
    delete: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    order: vi.fn(() => builder),
    limit: vi.fn(() => builder),
    single: vi.fn(async () => result),
    maybeSingle: vi.fn(async () => result),
    then: (onFulfilled: (value: typeof result) => unknown, onRejected?: (reason: unknown) => unknown) =>
      Promise.resolve(result).then(onFulfilled, onRejected),
  };
  return builder;
}

type FromMap = Record<string, ReturnType<typeof createQueryBuilder>>;

export function createMockSupabase(options: {
  user?: { id: string } | null;
  from?: FromMap;
} = {}) {
  const { user = { id: "user-1" }, from = {} } = options;

  return {
    auth: {
      getUser: vi.fn(async () => ({ data: { user } } )),
      signOut: vi.fn(async () => ({ error: null })),
    },
    // Falls back to an empty-result builder for any table a test doesn't
    // care about, so tests only need to configure the tables they assert on.
    from: vi.fn((table: string) => from[table] ?? createQueryBuilder()),
  };
}

export function redirectError(url: string) {
  return `REDIRECT:${url}`;
}
