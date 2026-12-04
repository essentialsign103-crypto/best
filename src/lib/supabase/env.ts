import { z } from "zod";

const publicEnvironmentSchema = z.object({
  url: z.string().trim().url(),
  publishableKey: z.string().trim().min(1),
  siteUrl: z.string().trim().url(),
});

export type SupabasePublicEnvironment = z.infer<typeof publicEnvironmentSchema>;

/** Returns null when public Supabase configuration is absent or malformed. */
export function getSupabasePublicEnvironment(): SupabasePublicEnvironment | null {
  const result = publicEnvironmentSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  });

  return result.success ? result.data : null;
}

export function hasSupabasePublicEnvironment(): boolean {
  return getSupabasePublicEnvironment() !== null;
}

/** A fixed local default makes unconfigured development links predictable. Set this for each deployed origin. */
export function getApplicationOrigin(): string {
  return getSupabasePublicEnvironment()?.siteUrl ?? "http://localhost:3000";
}
