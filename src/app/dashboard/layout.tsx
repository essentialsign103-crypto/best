import type { ReactNode } from "react";
import { requireAuthenticatedUser } from "@/features/auth/require-user";

export default async function ProtectedDashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  await requireAuthenticatedUser();
  return children;
}
