import { redirect } from "next/navigation";
import { getSupabasePublicEnvironment } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/** Must be called by every protected server route; client-side state is not authorization. */
export async function requireAuthenticatedUser() {
  if (!getSupabasePublicEnvironment()) {
    redirect("/sign-in?setup=1");
  }

  const supabase = await createServerSupabaseClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    redirect("/sign-in?error=auth");
  }

  return user;
}
