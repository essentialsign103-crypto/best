import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabasePublicEnvironment } from "./env";

/** Creates a request-scoped server client using Next.js's async cookie store. */
export async function createServerSupabaseClient(): Promise<SupabaseClient> {
  const environment = getSupabasePublicEnvironment();
  if (!environment) {
    throw new Error("Supabase public configuration is unavailable.");
  }

  const cookieStore = await cookies();

  return createServerClient(environment.url, environment.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot write cookies; proxy.ts refreshes them per request.
        }
      },
    },
  });
}
