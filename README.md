# SecureVault

**One Vault. Every Password. Complete Control.**

SecureVault is a single-owner, security-first password manager in early development. This repository contains a Next.js application foundation and a Supabase Auth integration foundation. It does not contain vault storage, encryption, recovery, device management, or backup behavior.

## Project status

Account registration, sign-in, password-reset request/update routes, email callback handling, SSR clients, session refresh, and server-side dashboard authorization are implemented as application code. They require a configured Supabase development project and have not yet been validated against the provider. Email delivery and verification are not claimed to work until tested in that project.

The dashboard does not load vault data. No vault credentials or cryptographic operations are active. Zero-knowledge security is **not implemented or independently verified**. Do not enter real vault credentials.

## Architecture and security

- [Application architecture](docs/ARCHITECTURE.md) defines modular boundaries, data flow, and security constraints.
- [Phase 1 inspection report](docs/PHASE-1-REPORT.md) records the initial workspace and architecture deliverables.
- [TODO](TODO.md) tracks approved product requirements and deferred features.
- [Vault credential-management requirements](docs/VAULT-CREDENTIAL-MANAGEMENT-REQUIREMENTS.md) defines the planned personal password-manager behavior and current implementation limits.
- Supabase browser and server clients are separate; server cookies use the async App Router API and `src/proxy.ts` refreshes sessions.
- Protected routes must call a server-side `auth.getUser()` guard. Client session state is not an authorization boundary.
- Only the public Supabase URL and publishable key are supported. No service-role credential is accepted or exposed.

The stack is Next.js App Router, strict TypeScript, Tailwind CSS v4, shadcn/ui, Supabase JS and SSR, Zod, React Hook Form, and Lucide React. Dependencies are pinned in `package.json` and `package-lock.json`.

## Local development

Use Node.js 20.9 or newer and npm. Install dependencies with `npm ci`, then run `npm run dev`. Run `npm run lint`, `npm run typecheck`, and `npm run build` for checks. The local server is intended to bind to `127.0.0.1` on the port selected for the current preview.

## Supabase development configuration

Copy `.env.example` to `.env.local`, then set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the **development** Supabase project. Set `NEXT_PUBLIC_SITE_URL` to the application origin for the current environment.

In the Supabase project, configure the Site URL and allow-listed redirect URLs to include the application origin and `/auth/callback` (including the exact localhost port used in development). Configure Auth email delivery and templates for signup verification and password recovery. Provider-side settings, email delivery, callback behavior, and session refresh have not been tested in this repository session.

`.env.local` is excluded from Git. Never add a service-role key to a `NEXT_PUBLIC_*` variable or to the browser client. The Supabase account password is not a vault master password.

Database changes, once designed and authorized, belong in `supabase/migrations/`. Vault authentication, encryption, storage, and zero-knowledge properties are separate future work and must not be inferred from account authentication.
