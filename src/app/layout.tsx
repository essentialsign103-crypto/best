import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SecureVault — One Vault. Every Password. Complete Control.",
    template: "%s · SecureVault",
  },
  description:
    "A private, single-owner password manager foundation. Account authentication is available; vault storage and encryption are not implemented.",
  applicationName: "SecureVault",
};

export const viewport: Viewport = {
  themeColor: "#080b10",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className="font-sans" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
