import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard-shell";
import { PageIntro } from "@/components/dashboard-content";
import { PasswordGenerator } from "@/features/password-generator/password-generator";

export const metadata: Metadata = {
  title: "Password Generator",
  description: "Generate random passwords locally in this browser using Web Crypto.",
};

export default function PasswordGeneratorPage() {
  return (
    <DashboardShell pageTitle="Password Generator" activeHref="/dashboard/password-generator">
      <div className="space-y-7">
        <PageIntro
          title="Password Generator"
          description="Create a random password in this browser without connecting it to vault storage."
        />
        <PasswordGenerator />
      </div>
    </DashboardShell>
  );
}
