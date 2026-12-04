import { z } from "zod";

const emailSchema = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const passwordSchema = z.string().min(1).max(128);

export const signInSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const registrationSchema = z.object({
  email: emailSchema,
  // This is the account password for Supabase Auth, not a vault master password.
  password: z.string().min(12).max(128),
});

export const passwordResetRequestSchema = z.object({ email: emailSchema });

export const passwordUpdateSchema = z.object({
  password: z.string().min(12).max(128),
  confirmPassword: z.string().min(12).max(128),
}).refine((value) => value.password === value.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match.",
});
