import type { SupabaseClient } from "@supabase/supabase-js";

export type AuthClient = SupabaseClient;

/** Provider details remain inside this service; callers should return generic messages. */
export const authService = {
  signIn(client: AuthClient, input: { email: string; password: string }) {
    return client.auth.signInWithPassword(input);
  },

  register(client: AuthClient, input: { email: string; password: string; emailRedirectTo: string }) {
    return client.auth.signUp({
      email: input.email,
      password: input.password,
      options: { emailRedirectTo: input.emailRedirectTo },
    });
  },

  requestPasswordReset(client: AuthClient, input: { email: string; redirectTo: string }) {
    return client.auth.resetPasswordForEmail(input.email, {
      redirectTo: input.redirectTo,
    });
  },

  updatePassword(client: AuthClient, password: string) {
    return client.auth.updateUser({ password });
  },

  signOut(client: AuthClient) {
    return client.auth.signOut();
  },
};
