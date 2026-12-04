# SecureVault Application Architecture

**Status:** Phase 1 target architecture; not evidence of a completed secure implementation.

## Architectural shape

SecureVault will be one Next.js App Router application organized as a modular monolith. Each domain owns its rules and use cases; the application uses shared runtime/process and deployment boundaries rather than premature microservices. The route/UI layer calls application services, which depend on domain contracts and data-access interfaces. Adapters implement persistence and Supabase interactions. Zod schemas validate untrusted input at boundaries; React Hook Form may consume those schemas in interactive forms.

```text
Browser UI (Next.js client components only where interaction requires them)
  -> Server Components / Server Actions / Route Handlers
    -> Feature application services (use cases)
      -> Feature domain rules + ports
        -> Data adapters (Supabase SSR / PostgreSQL)

Browser-only cryptographic operations
  -> key-management and encryption boundary
  -> authenticated ciphertext envelope only over the network
```

The diagram describes intended boundaries. Phase 1C adds a Supabase account-authentication foundation (SSR clients, email callback/reset flows, session refresh, and protected dashboard routes). Vault, cryptographic, and credential-data operations remain unimplemented.

## Module boundaries

| Module | Owns | Must not own |
| --- | --- | --- |
| `auth` | Supabase account identity, email verification, and session lifecycle | Vault master password, decrypted vault state, or vault encryption keys |
| `vault` | Credential/secure-item domain concepts, item lifecycle, categories and favorites | Plaintext persistence or cryptographic primitives embedded in UI components |
| `encryption` | Client-side key derivation/encryption interfaces and key lifecycle contracts | Server-visible plaintext keys or master passwords; implementation is deferred pending a reviewed design |
| `recovery` | Recovery-key enrollment and recovery use cases, state transitions, and wrapped-key contract | Plaintext recovery material persisted or transmitted to the application server |
| `password-health` | Local health-analysis rules and non-secret findings/recommendations | Sending decrypted credentials to a remote analyzer |
| `trusted-devices` | Device/session inventory, revocation workflows, and security-event metadata | Claims that revocation erases previously copied data or provides hardware identity without a verified mechanism |
| `backups` | Versioned encrypted backup envelope, integrity checks, import/export orchestration | Plaintext export by default or persistence of decrypted backup contents |

### Cross-cutting folders

- `src/app/` owns App Router pages, layouts, and thin route adapters; it does not contain domain policy.
- `src/components/` owns reusable presentation components and shadcn/ui-derived primitives; it does not own database or key-management logic.
- `src/lib/supabase/` owns separate server and browser client construction using Supabase SSR. Server operations use a server-side client; browser clients exist only where necessary. No privileged service-role credential is configured or exposed.
- `src/schemas/` owns shared Zod boundary schemas. Feature-specific schemas may live with their owning feature when that preserves encapsulation.
- `supabase/migrations/` is the sole home for database schema changes. Migrations must include and preserve strict Row Level Security policies before any credential records are introduced.

Within an implemented feature, keep presentation, application use cases, domain rules, data-access ports/adapters, and validation separate. Prefer feature-local ownership over a broad shared utility layer.

## Trust boundaries and data flow

1. Supabase Auth authenticates the account and issues the application session. The vault master password is a separate secret used locally and is never an account password substitute.
2. A future browser vault session derives/unwraps the necessary key material in the browser. The master password, unlocked DEK, plaintext encryption keys, and decrypted vault items must not be put in localStorage, server logs, telemetry, or server requests.
3. Sensitive item content is to be encrypted in the owner’s browser before it leaves that browser. PostgreSQL is to receive only an authenticated ciphertext envelope plus the minimum metadata required for ownership, versioning, and synchronization. Which metadata is safe to expose—including titles, categories, URLs, or search fields—remains a threat-model decision and must not be assumed public by default.
4. Server-side Supabase operations use the SSR server client and the authenticated user context. Browser-side Supabase access is limited to operations that need a browser client and is always subject to PostgreSQL RLS. Never use a service-role key as a shortcut around RLS.
5. Password health analysis and password generation are planned to operate locally in the browser. Security events and device/session metadata require minimization and a documented retention policy.
6. Backup files contain only a versioned encrypted payload with integrity protection. Import validates structure and authentication before any replacement; conflicts and rollback semantics need a later design decision.

## Cryptographic and persistence design constraints

The product brief requires Argon2id for master-password key derivation, AES-256-GCM for authenticated encryption, random 256-bit vault encryption keys, and recovery-key-based key wrapping. These are requirements for a later reviewed implementation—not permission to create an improvised protocol in Phase 1. Before implementing them, specify algorithm parameters and versioning, nonce generation/uniqueness, key wrapping and rotation, recovery-key entropy/encoding, authenticated associated data, verifier handling, concurrency, browser memory lifetime, backup format, and migration/compatibility behavior. Select a maintained, audited implementation and review its browser/runtime support. Do not roll cryptographic primitives or claim zero-knowledge security before security review and testing.

Database models must not contain plaintext credential fields. Every owner-scoped table must use RLS with explicit policies and tests; UI filtering is not an authorization boundary. Do not add migrations until the data model and RLS policy are reviewed. Keep schema changes in migration files, never ad-hoc production SQL.

## Configuration and secrets

TypeScript strictness is enabled in `tsconfig.json`. `.env.example` contains the local application origin and empty placeholders for the Supabase URL and browser-safe publishable key. Real development values belong in ignored local environment files; deployed origins and Auth redirect allow-lists must be configured in the Supabase project. A service-role key is intentionally absent. Application integration code does not configure email delivery or claim provider-side verification has been tested. No deployment was changed or provisioned.

## Folder map

```text
.
├── docs/
│   ├── ARCHITECTURE.md
│   └── PHASE-1-REPORT.md
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   │   ├── auth/
│   │   ├── backups/
│   │   ├── encryption/
│   │   ├── password-health/
│   │   ├── recovery/
│   │   ├── trusted-devices/
│   │   └── vault/
│   ├── lib/
│   │   └── supabase/
│   └── schemas/
├── supabase/
│   └── migrations/
├── .env.example
├── .gitignore
├── README.md
├── TODO.md
└── tsconfig.json
```

The `src` tree now contains the landing page, auth routes, Supabase SSR clients, auth schemas/actions, session proxy, and protected dashboard foundation. Vault, encryption, recovery, health, trusted-device, and backup modules remain deferred. `supabase/migrations/` contains no database schema changes from Phase 1C.

## Deferred design decisions

The later phases must finalize the server action versus route-handler policy; vault item schema and metadata leakage; Argon2id parameters and audited browser implementation; recovery wrapping format; device identity model; event retention; backup interchange format; migration/rotation compatibility; and threat-model and security review criteria. Supabase project creation is external to this repository; email delivery, redirect allow-lists, and provider-side account flows still need verification. No database schema or deployment was changed in Phase 1C.
