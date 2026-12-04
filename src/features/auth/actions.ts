"use server";

import { redirect } from "next/navigation";
import { getApplicationOrigin, hasSupabasePublicEnvironment } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { authService } from "./service";
import {
  passwordResetRequestSchema,
  passwordUpdateSchema,
  registrationSchema,
  signInSchema,
} from "./schemas";

function value(formData: FormData, key: string): unknown {
  const entry = formData.get(key);
  return typeof entry === "string" ? entry : "";
}

async function configuredClient(fallback: string) {
  if (!hasSupabasePublicEnvironment()) redirect(fallback);
  return createServerSupabaseClient();
}

function callbackUrl(nextPath: string): string {
  const url = new URL("/auth/callback", getApplicationOrigin());
  url.searchParams.set("next", nextPath);
  return url.toString();
}

export async function signIn(formData: FormData): Promise<void> {
  const parsed = signInSchema.safeParse({
    email: value(formData, "email"),
    password: value(formData, "password"),
  });
  if (!parsed.success) redirect("/sign-in?error=credentials");

  const client = await configuredClient("/sign-in?setup=1");
  const { error } = await authService.signIn(client, parsed.data);
  if (error) redirect("/sign-in?error=credentials");
  redirect("/dashboard");
}

export async function register(formData: FormData): Promise<void> {
  const parsed = registrationSchema.safeParse({
    email: value(formData, "email"),
    password: value(formData, "password"),
  });
  if (!parsed.success) redirect("/register?error=registration");

  const client = await configuredClient("/sign-in?setup=1");
  const { error } = await authService.register(client, {
    ...parsed.data,
    emailRedirectTo: callbackUrl("/dashboard"),
  });
  if (error) redirect("/register?error=registration");
  redirect("/verify-email");
}

export async function requestPasswordReset(formData: FormData): Promise<void> {
  const parsed = passwordResetRequestSchema.safeParse({ email: value(formData, "email") });
  if (!parsed.success) redirect("/forgot-password?error=request");

  const client = await configuredClient("/sign-in?setup=1");
  const { error } = await authService.requestPasswordReset(client, {
    ...parsed.data,
    redirectTo: callbackUrl("/update-password"),
  });
  if (error) redirect("/forgot-password?error=request");
  redirect("/forgot-password?sent=1");
}

export async function updatePassword(formData: FormData): Promise<void> {
  const parsed = passwordUpdateSchema.safeParse({
    password: value(formData, "password"),
    confirmPassword: value(formData, "confirmPassword"),
  });
  if (!parsed.success) redirect("/update-password?error=password");

  const client = await configuredClient("/sign-in?setup=1");
  const { data: { user }, error: userError } = await client.auth.getUser();
  if (userError || !user) redirect("/forgot-password?error=link");

  const { error } = await authService.updatePassword(client, parsed.data.password);
  if (error) redirect("/update-password?error=password");
  redirect("/sign-in?updated=1");
}

export async function signOut(): Promise<void> {
  const client = await configuredClient("/sign-in?setup=1");
  await authService.signOut(client);
  redirect("/sign-in?signedOut=1");
}
