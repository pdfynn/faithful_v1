import { createBrowserClient } from "@supabase/ssr";

// Used inside Client Components (anything with "use client").
// Reads the same env vars as the server client, but manages the
// session via document.cookie instead of Next's request/response cookies.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
