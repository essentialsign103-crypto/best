"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicEnvironment } from "./env";

/** Creates the browser client on demand; it never accepts a service-role credential. */
export function createBrowserSupabaseClient(): SupabaseClient {
  const environment = getSupabasePublicEnvironment();
  if (!environment) {
    throw new Error("Supabase public configuration is unavailable.");
  }

  return createBrowserClient(environment.url, environment.publishableKey);
}
