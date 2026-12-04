# Feature modules

Each child module owns its domain model, use cases, data-access contracts/adapters, and feature-specific validation. Keep dependencies pointed inward to domain/application contracts; share only stable cross-cutting primitives. See [application architecture](../../docs/ARCHITECTURE.md) for data flow and security constraints.

Modules: `auth`, `vault`, `encryption`, `recovery`, `password-health`, `trusted-devices`, and `backups`. All are documentation-only boundaries in Phase 1.
