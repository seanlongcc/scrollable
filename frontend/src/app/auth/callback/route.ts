import { NextResponse } from "next/server";

import { safeNextPath } from "@/components/auth/auth-helpers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data.session) {
        const destination = new URL(next, origin);
        destination.searchParams.set("signedIn", "1");
        return NextResponse.redirect(destination);
      }
    } catch {
      // A network failure should offer the same retry as an expired code.
    }
  }

  const retry = new URL("/login", origin);
  retry.searchParams.set("error", "callback");
  retry.searchParams.set("next", next);
  return NextResponse.redirect(retry);
}
