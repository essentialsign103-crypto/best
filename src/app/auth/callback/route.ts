import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnvironment } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function safePath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/dashboard";
  }
  return value;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safePath(request.nextUrl.searchParams.get("next"));

  if (!code || !getSupabasePublicEnvironment()) {
    const destination = next === "/update-password"
      ? "/forgot-password?error=link"
      : "/sign-in?error=auth";
    return NextResponse.redirect(new URL(destination, request.url));
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const destination = next === "/update-password"
      ? "/forgot-password?error=link"
      : "/sign-in?error=auth";
    return NextResponse.redirect(new URL(destination, request.url));
  }

  return NextResponse.redirect(new URL(next, request.url));
}
