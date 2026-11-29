import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Hit when a user clicks the confirmation link in Supabase's default
// signup email. That link goes to Supabase's own /auth/v1/verify
// endpoint first, which verifies the token and redirects here with a
// `code` param (PKCE flow). Exchanging it for a session sets our
// auth cookie via the server client's cookie handlers.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/journal";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/login?error=${encodeURIComponent("That confirmation link is invalid or has expired.")}`
  );
}
