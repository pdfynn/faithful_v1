import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Uses the service_role key, which bypasses Row Level Security entirely —
// this client can read/write ANY user's data. Never import this file from
// a "use client" component, and never use it for anything an ordinary
// authenticated request could do instead (e.g. reading/writing the current
// user's own rows — use src/lib/supabase/server.ts for that).
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
