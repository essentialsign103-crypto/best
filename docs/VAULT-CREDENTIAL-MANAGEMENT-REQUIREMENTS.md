# SecureVault Vault Credential-Management Requirements

**Document status:** Product requirements; documentation only.
**Implementation status:** Credential storage and vault cryptography are not implemented.
**Authority:** This document does not approve, authorize, or schedule cryptographic implementation.

## 1. Purpose and product definition

SecureVault is a personal, single-owner password manager. It is intended to let its owner securely manage many independent accounts used with websites, applications, email providers, social networks, financial and shopping services, developer platforms, cloud services, workplaces, and other systems.

The SecureVault Supabase account and the external credentials stored in a future vault are separate concepts. Supabase Auth authenticates the SecureVault owner; it is not a vault item and does not unlock the vault. A user's account password, future vault master password, external account passwords, and recovery key are four distinct kinds of secret. The master password and recovery key must never themselves be stored as credential records. Account authentication must not automatically create or import a vault item.

These requirements describe intended product behavior, not existing security capabilities. Until an approved, reviewed vault is implemented, users must not enter real external credentials into SecureVault.

## 2. Status vocabulary and current baseline

Each capability in this document is labeled using one or more of the following statuses:

- **EXISTING** — present in current application code or UI. This is not a security audit or provider-level verification.
- **PLANNED** — a product requirement for a future authorized implementation.
- **BLOCKED** — cannot proceed until a stated prerequisite or gate is resolved.
- **NOT IMPLEMENTED** — no working product capability currently exists.
- **REQUIRES SECURITY REVIEW** — requires a separate design/security review before implementation or release.
- **REQUIRES HUMAN APPROVAL** — an unresolved product or security-policy decision that must be explicitly approved before implementation.

### Current implementation snapshot

| Capability | Status | Evidence / limitation |
|---|---|---|
| Supabase account registration/sign-in foundation and server-side dashboard guard | **EXISTING** | Application code includes the Auth foundation and `requireAuthenticatedUser()` guard. Provider configuration, email delivery, and live account flows are not certified by this document. |
| All Items destination | **EXISTING** placeholder; credential storage **NOT IMPLEMENTED** | The page explicitly says encrypted storage is unavailable and shows no sample records. |
| Favorites destination | **EXISTING** placeholder; favorite records **NOT IMPLEMENTED** | The page has an honest unavailable state; it does not load vault data. |
| Browser password generator | **EXISTING** | Source uses Web Crypto, rejection sampling, option validation, and explicit copy. It is not connected to storage. This is source inspection, not a runtime test or independent security audit. |
| Account settings | **EXISTING** | Current page exposes account email, account password reset link, and sign-out; it does not implement vault master-password settings. |
| Vault encryption and encrypted credential persistence | **NOT IMPLEMENTED; BLOCKED; REQUIRES SECURITY REVIEW** | No encrypted credential storage is implemented. FIND-H2 and FIND-H3 remain open; Phase 3B and Phase 3C are not authorized. |
| Recovery, trusted-device management, and encrypted backup/restore | **NOT IMPLEMENTED; PLANNED; REQUIRES SECURITY REVIEW** | No recovery flow, device registry/revocation, or backup behavior is implemented. |

The current Security Center and dashboard status pages are descriptive UI, not scans, tests, or proof of security. Do not infer that any feature marked EXISTING has been independently validated.

## 3. Multiple independent credentials

**Status: PLANNED; NOT IMPLEMENTED; BLOCKED pending the approved encrypted-vault design.**

A single owner may have any number of credential records. Multiple records may represent the same service, URL, category, username, or email; for example, “Gmail Personal,” “Gmail Work,” and “Gmail Business” are distinct records. Do not enforce uniqueness based only on website URL, service name, category, username, or provider. Every record must have its own unique record ID. The UI must make duplicate-looking records distinguishable through user-controlled titles and identifiers.

The product must support multiple Gmail, Outlook, Yahoo, Facebook, Instagram, TikTok, GitHub, LinkedIn, work/professional, financial, shopping, custom website, and application accounts. This is a requirement for generic records, not a set of pre-populated or fabricated accounts.

## 4. Versioned logical credential-record model

**Status: PLANNED; NOT IMPLEMENTED; REQUIRES SECURITY REVIEW before persistence.**

The following are logical plaintext variants for use only inside a future unlocked client session. They are not database schemas, migrations, API contracts, or authorization to implement persistence. A future implementation must define canonical serialization and migration rules in the separately approved encrypted-vault design.

Every variant must contain:

```ts
type BaseRecordPayload = {
  record_type: "login" | "secure_note";
  payload_version: 1;
  record_id: string;
  title: string;
  category: string;
  tags: string[];
  favorite: boolean;
  created_at: string;
  modified_at: string;
  additional_metadata?: Array<{
    label: string;
    value: string;
  }>;
};
```

### Login credential payload

```ts
type LoginCredentialPayloadV1 = BaseRecordPayload & {
  record_type: "login";
  payload_version: 1;
  username: string;
  email: string;
  password: string;
  website_or_login_url: string;
  phone_number?: string;
  recovery_email?: string;
  secure_notes?: string;
};
```

Login payload requirements:

1. `username` and `email` are separate fields and remain separate for copying, editing, validation, and display.
2. Gmail Personal, Gmail Work, and Gmail Business may coexist even when their category, email domain, or username is identical.
3. `username`, `email`, `password`, `website_or_login_url`, `phone_number`, `recovery_email`, `secure_notes`, `tags`, and `favorite` are sensitive encrypted payload data.
4. Empty optional strings must follow a versioned normalization rule. The implementation must not silently preserve or reinterpret ambiguous encodings.
5. Financial, shopping, work, social, developer, cloud, Wi-Fi, software-license, and custom-website records use the same login variant unless a separately approved future variant is required.

### Secure-note payload

```ts
type SecureNotePayloadV1 = BaseRecordPayload & {
  record_type: "secure_note";
  payload_version: 1;
  note_body: string;
};
```

Secure-note payload requirements:

1. A secure note must not require a username, email, password, or login URL.
2. `note_body`, category, tags, title, timestamps, favorite state, and additional metadata are encrypted.
3. A secure note must not be misrepresented as a login credential or use login-only empty fields as a compatibility workaround.

### Future TOTP and recovery-code variants

TOTP secrets and recovery codes are **NOT IMPLEMENTED** and require separate payload variants, threat review, and human approval. They must not be stored in the login or secure-note payloads as ad hoc text fields:

- TOTP payload: dedicated fields and operations for secret material, issuer, account name, period, digits, and algorithm require separate review.
- Recovery-code payload: dedicated fields and handling for code groups, verification state, display, copy, and invalidation require separate review.
- Neither variant authorizes authenticator-code generation, recovery-cryptography implementation, or storage by this requirements document.

### Record identity and version binding

1. Every record must have a cryptographically random or otherwise globally collision-resistant opaque ID when created.
2. The public storage envelope must contain an opaque `record_id`.
3. The decrypted payload must contain the same `record_id`.
4. Before rendering or updating a record, the application must verify that public-envelope and decrypted-payload IDs match.
5. `record_type`, `payload_version`, envelope record ID, vault ID, and content revision must be bound by the approved AAD construction where the existing architecture requires AAD binding.
6. Unknown record types or payload versions, mismatched IDs, malformed payloads, failed authentication, and canonicalization failures must fail closed.
7. Record identity and versions must not be silently remapped or reinterpreted. Schema migration requires an explicitly reviewed versioned migration.

## 5. Categories, tags, and organization

**Status: PLANNED; NOT IMPLEMENTED.**

Initial categories are **Email**, **Social Media**, **Developer**, **Finance**, **Shopping**, **Work**, **Cloud Services**, **Wi-Fi**, **Software and Licenses**, **Secure Notes**, and **Other**. Multiple records may belong to the same category. Owners may create custom categories and tags in a future version; exact ordering, rename/delete behavior, and what happens to records when a category is removed require product decisions. Category names, tags, favorites, and user-created titles must be treated as sensitive vault content rather than assumed-public server metadata.

## 6. Credential-management operations

All operations below are **PLANNED; NOT IMPLEMENTED; BLOCKED** until encrypted vault storage is separately authorized and reviewed.

| Operation | Requirement |
|---|---|
| Create | Create a unique record ID and a valid versioned record; encrypt before any network submission. Do not save a generated password without explicit user confirmation. |
| View | Decrypt and render only in the owner's unlocked client session; verify authentication before displaying any plaintext. |
| Reveal/hide | Hide passwords by default. Reveal only on an explicit action; restore masking when leaving the detail view, lock, tab-change policy, or approved reveal timeout. |
| Copy password | Separate explicit action from copying username or email. Never copy automatically on reveal or page load. |
| Copy username | Provide a separate explicit copy action for `username`. |
| Copy email | Provide a separate explicit copy action for `email`. |
| Edit | Protect unsaved changes, validate and version the complete updated payload, verify record identity, check concurrency state, and encrypt the complete payload before submission. |
| Delete | Require clear confirmation. Use the approved deletion/tombstone and anti-rollback policy; never silently discard unresolved concurrent edits. |
| Favorite | Add/remove the record's favorite state only by explicit user action. Favorites is a view/filter, not a separate credential store. |
| Search | Search decrypted data locally while unlocked. Do not send plaintext search terms or decrypted fields to server search, analytics, logs, or telemetry. Search-index persistence is not allowed unless separately reviewed. |
| Filter | Filter locally by category and favorite status after unlock. |
| Sort | Offer useful, deterministic sorting (for example title or modification time) locally. Do not leak plaintext sort keys to the server by default. |
| Open website | Open the selected URL only after a user action, with safe new-tab behavior (`noopener`/equivalent). Validate schemes and reject dangerous schemes; never infer a URL from a service label alone. |
| Generate password | Allow generation without saving. Saving a generated value into a selected record requires a distinct, explicit user confirmation after a vault exists. |

No feature may be presented as working when it is only a placeholder. Empty, loading, locked, error, and no-results states must explain what is happening without exposing records or implying successful storage.

## 7. Clipboard handling

**Current status:** Generator copy action is **EXISTING** in source; credential copy features are **PLANNED** and **NOT IMPLEMENTED**. The required clipboard disclosure is **PLANNED**.

- Access or write to the clipboard only after a clear, explicit user action.
- Provide separate actions for copying password, username, and email.
- Each reveal action must have an approved automatic reveal timeout; default values are unresolved human decisions.
- Automatically mask or hide revealed passwords after the approved timeout and on detail-view exit or lock.
- Never log clipboard contents, include them in analytics/telemetry, or send them to a server.
- Never persist copied values in localStorage, sessionStorage, IndexedDB, URLs, or application caches.
- Explain that the operating system, browser, clipboard history, clipboard synchronization, or other applications may retain copied values.
- Clipboard clearing is **REQUIRES HUMAN APPROVAL**. If implemented, only clear the clipboard when the current content still exactly matches the value this application wrote.
- Clearing must never overwrite newer unrelated or user-modified clipboard content.
- Do not promise guaranteed clipboard erasure. A clear action is best-effort and may not remove OS history or synchronized copies.
- Do not silently copy the recovery key or any credential.

## 8. Password generator requirements

**Status: EXISTING browser-only generator; additional integration/clipboard-disclosure work PLANNED.**

The current implementation in `src/features/password-generator/` is inspected as source and supports configurable length (8–64), uppercase/lowercase/numbers/symbols, validation of length and at least one selected character class, Web Crypto `crypto.getRandomValues`, rejection sampling to avoid modulo bias, explicit copy, hide/show, clear, and best-effort clearing of the temporary random byte buffer. The page states the value is local and does not connect it to vault storage. This inspection does not substitute for execution tests, a security audit, or proof about browser/OS memory and clipboard behavior.

Required behavior to preserve and verify in a future implementation:

1. Use Web Crypto `crypto.getRandomValues`; never use `Math.random()`.
2. Use unbiased selection (rejection sampling or another reviewed unbiased method) and validate all options, length bounds, and unavailable secure randomness.
3. Offer length and independent uppercase, lowercase, number, and symbol options. Define whether each selected class is guaranteed to appear; the current implementation attempts to ensure every selected group appears.
4. Copy only after explicit user action. Warn about clipboard history/synchronization and never claim guaranteed clipboard clearing.
5. Do not transmit generated values, persist them in localStorage/sessionStorage/IndexedDB/cache/URLs, log them, or expose them to analytics. Do not save automatically.
6. Keep generated material only in the current page's volatile state for the minimum practical time; clear on explicit reset and best-effort when leaving the page. Do not promise secure erasure from JavaScript, browser, OS, or clipboard memory.
7. Once an approved encrypted vault exists, saving a generated value requires the owner to choose a record and confirm the save. Generator output remains unsaved until that action completes.

## 9. Encryption, storage, and server boundaries

**Status: NOT IMPLEMENTED; BLOCKED; REQUIRES SECURITY REVIEW.**

When and only when separately authorized after all required gates and reviews:

- Encrypt the complete credential or secure-note payload on the client before it leaves the browser. By default this includes record ID, record type, payload version, title, category, username, email, password, URL, phone, recovery email, note body, tags, favorite state, additional metadata, and timestamps. Do not put plaintext fields in database columns, indexes, server actions, route-handler payloads, logs, analytics, telemetry, URLs, or error reporting.
- Use an explicit metadata inventory. Values are either public envelope metadata, encrypted payload data, optional metadata requiring approval, or prohibited plaintext metadata.
- Use only the separately human-approved cryptographic design and reviewed implementation. The architecture document currently describes a proposal; a documented design choice is not implementation approval.
- Use strict owner-scoped authorization and database Row Level Security before any storage work. UI filtering is not an authorization boundary. No database tables or migrations are authorized by this requirements document.
- Keep the vault locked after account authentication until the owner unlocks it using the approved vault cryptographic design. Supabase account recovery must not recreate or replace vault keys.
- Keep master password, recovery key, usable wrapping keys, raw DEK, and decrypted records out of server requests and persistent browser storage. Plaintext may exist only in the unlocked client session for the shortest practical period; lock/sign-out/timeout cleanup is best effort and must not be described as guaranteed memory erasure.
- Do not claim zero-knowledge security, production security, guaranteed erasure, or independent audit completion from requirements or UI status alone.

### Existing cryptographic gates (preserve exactly)

- **FIND-H2: OPEN.** Argon2id conformance/library optional-input support remains unresolved.
- **FIND-H3: OPEN.** The authoritative atomic nonce reservation design remains unresolved and is a separate gate before encryption writes.
- **Phase 3B cryptographic implementation: NOT AUTHORIZED.**
- **Phase 3C: NOT AUTHORIZED.**

Do not implement Argon2id, AES-GCM, DEK wrapping, recovery-key cryptography, credential persistence, vault database tables/migrations, or Supabase changes under this requirements task. Do not treat this document as authorization to do so.

### Metadata inventory

Every synchronization or storage field must be classified explicitly:

| Item | Classification | Requirement |
|---|---|---|
| Authenticated owner identity | Required public metadata | Required by authorization and RLS; must be tightly owner-scoped and must not be used as vault-key material. |
| Vault ID | Required public metadata | Required for envelope scoping, AAD binding, and owner isolation; exact representation requires architecture/database review. |
| Record ID | Required public metadata | Opaque stable identifier; must also exist in the decrypted payload and match before use. |
| Record type | Encrypted payload data or required envelope metadata | If public, approved record variants and a threat decision are required. Public type should not reveal more than necessary. |
| Payload version | Required public metadata | Required for format validation and migration selection. |
| Record count | Optional metadata requiring decision | A public count reveals vault size; padding or concealment policy remains unresolved. |
| Ciphertext length | Optional metadata requiring decision | Payload length can leak field shape and stored secret types. Payload padding policy is unresolved. |
| Algorithm and nonce metadata | Required public metadata | Must use the separately approved non-secret algorithm and nonce format. |
| Creation timestamp | Encrypted payload data by default | Public creation time is prohibited by default because it can reveal usage behavior. |
| Modification timestamp | Encrypted payload data by default | Public modification time is prohibited by default unless an approved synchronization need is established. |
| Update frequency | Optional metadata requiring decision | Public update history is sensitive; no implementation may publish this as activity data. |
| Revision number | Optional metadata requiring decision | May be needed for concurrency and anti-rollback, but must be approved and minimized; it must not expose plaintext fields. |
| Deletion tombstone | Optional metadata requiring decision | Any tombstone form must satisfy deletion, synchronization, retention, and anti-rollback requirements. |
| Synchronization state | Optional metadata requiring decision | Sync protocol or error state must not contain plaintext, stale ciphertext identifiers, or leak account fields. |

Client-side search, category filtering, favorites filtering, and sorting must operate only after a successful vault unlock and on decrypted records held in volatile memory. Server-side plaintext search indexes are prohibited. Server-side indexing of sensitive categories, titles, URLs, usernames, emails, favorites, tags, or note content is prohibited.

The default policy is to minimize public metadata. All exceptions require a versioned, justified, threat-reviewed decision. Ciphertext padding and size-leakage policy is **REQUIRES HUMAN APPROVAL**.

## 10. Vault experience requirements

**Status: PLANNED; NOT IMPLEMENTED, except where the current dashboard placeholder is explicitly marked EXISTING above.**

The future responsive dashboard should provide All Items, Favorites, category navigation, local search, credential details, add/edit forms, password reveal/hide, separately labeled copy actions, clear copy feedback, empty/loading/error/no-results states, a locked-vault state, and confirmation for destructive actions.

Locking requirements:

1. Manual lock must immediately mask plaintext UI, close or discard decrypted detail state, clear owned temporary buffers, drop unlocked key references, and prevent queued writes from exposing plaintext.
2. Inactivity-based lock requires a human-approved timeout and a clearly disclosed activity definition.
3. Browser tab visibility changes may trigger masking or locking according to an explicitly reviewed policy; implementation must not infer reliable page-hide delivery.
4. A page refresh must return the vault to locked state unless a separately reviewed design explicitly preserves unlock state, which is not approved by this document.
5. Sign-out must lock the vault before account-session invalidation or navigation.
6. Decrypted records must not be written to localStorage, sessionStorage, IndexedDB, Cache API, service workers, ordinary state persistence, URLs, logs, or telemetry. React or framework memory state is permitted only as volatile unlocked UI state.
7. Cleanup is best-effort. JavaScript, WebAssembly, GC, browser, OS, and crash snapshots may retain copies; no feature may promise perfect erasure.
8. The default inactivity timeout is **REQUIRES HUMAN APPROVAL** and must not be invented by implementation.

Use accessible controls, keyboard navigation, clear focus states, and non-misleading status messages. Do not fabricate credentials, activity, security scores, trusted devices, or recovery readiness.

## 11. Privacy, account separation, and operational controls

**Status: PLANNED; NOT IMPLEMENTED for vault behavior.**

- Supabase account authentication, vault master-password unlock, external-account passwords, and recovery key must remain clearly distinguishable in UI, documentation, storage, and user flows.
- Never store the master password itself. Do not imply that resetting the account password changes or recovers the vault master password.
- No plaintext credentials in logs, analytics, telemetry, crash reports, server-rendered props, browser storage, or third-party scripts.
- The service is single-owner and personal. No other account may read the owner's vault; enforce this in server-side authorization and database policy, not merely UI state.
- Device/session management, event retention, clipboard behavior, memory lifetime, and lock semantics require explicit security/privacy review and user-facing limits.
- The browser application and its dependencies execute with access to secrets while unlocked. XSS, compromised application code, dependencies, build/deployment systems, browser extensions, malware, OS snapshots, and clipboard managers remain relevant risks; Web Crypto, WASM, Workers, HTTPS, and CSP do not prove a benign application or guarantee secret erasure.

## 12. Editing, duplication and deletion

**Status: PLANNED; NOT IMPLEMENTED; REQUIRES HUMAN APPROVAL and SECURITY REVIEW.**

### Unsaved edits and validation

- Track dirty edit state and warn before accidental navigation or destructive UI actions.
- Validate the complete payload locally before encryption.
- Keep form validation errors local and never send plaintext values, form state, passwords, or notes to logs or server validation endpoints.
- Preserve stable `record_id`, `record_type`, and `payload_version` while editing.
- Encrypt the complete updated payload; do not transmit partially plaintext fields.

### Duplicate detection

- Duplicate-looking records must remain separate unless the owner explicitly merges or chooses to overwrite one.
- Duplicate detection must run after decryption in the unlocked client.
- Detection may compare title, normalized website URL, username, email, and category only locally.
- Candidate duplicate results must be user-reviewable and must not reveal search values or candidate identities to the server.
- Automatic merge behavior is prohibited. Merge approval, conflict review, and deletion of old records require a dedicated confirmed action.

### Concurrency

- Concurrent edits must not silently overwrite newer content.
- Optimistic concurrency checks, revision numbers, conflict copies, or another separately reviewed strategy are required.
- The selected concurrent-edit strategy is **REQUIRES HUMAN APPROVAL**.
- Last-write-wins is not approved automatically.
- The application must detect stale writes and present an explicit conflict or merge/retry state.
- The server must enforce whichever anti-overwrite and revision policy is approved; UI checks are not authorization or concurrency boundaries.

### Deletion

- Deletion requires explicit confirmation.
- The user must be informed that account/device/session revocation is separate from deleting copied ciphertext or plaintext.
- The approved deletion model may use local removal, tombstones, or an authenticated revocation record.
- Tombstone retention, purge behavior, backup handling, and recovery are **REQUIRES HUMAN APPROVAL**.
- Restoration and rollback must not resurrect stale ciphertext or permit anti-rollback bypass.
- Anti-rollback and anti-replay design is **REQUIRES HUMAN APPROVAL** and remains tied to the existing Phase 3 nonce, backup, and synchronization gates.

## 13. Input and data normalization

**Status: PLANNED; NOT IMPLEMENTED; REQUIRES SECURITY REVIEW.**

Future implementation must separately review:

- UTF-8 byte-length limits for each string field, including password fields and secure-note bodies.
- Unicode normalization for title, username, email, URL, category, tag, and note text. Do not reuse the master-password PWD-01 rule merely because it handles Unicode.
- Login credential password-field validation separately from vault master-password validation. Credential passwords are external account secrets and must not be interpreted or normalized as the vault master password.
- URL validation and canonicalization for supported login schemes. Dangerous schemes and ambiguous protocol-relative or lookalike URLs require rejection or an explicit confirmation.
- Category and tag limits, reserved category identities, custom-category deletion/rename behavior, and tag normalization.
- Additional identifier structure: stable label/type, display label, value, and field limits. Additional values remain sensitive ciphertext.
- Timestamp format and precision. The implementation must avoid locale-dependent interpretation and define monotonic revision semantics separately.
- Record payload size limits and encryption-envelope limits. Limits must be bounded to prevent denial of service without silently truncating sensitive fields.
- Malformed payload and canonical-serialization behavior must fail closed or use an explicitly approved migration.

No arbitrary field-size, URL, Unicode, timestamp, or category limit is approved here. Limits must be proposed and reviewed together for all target browsers and devices.

## 14. Future capabilities (not current implementations)

| Capability | Status | Constraint |
|---|---|---|
| Encrypted backup and restore | **PLANNED; NOT IMPLEMENTED; REQUIRES SECURITY REVIEW** | Requires a versioned ciphertext-only format, conflict/rollback/freshness handling, and separate approval. |
| Secure password import | **PLANNED; NOT IMPLEMENTED; REQUIRES SECURITY REVIEW** | Import plaintext exists transiently; define local parsing, explicit review/confirmation, no plaintext logs, and safe disposal before implementation. |
| Encrypted export | **PLANNED; NOT IMPLEMENTED; REQUIRES SECURITY REVIEW** | No plaintext export by default; define authenticated encrypted format and key handling. |
| Password reuse/weak-password detection | **PLANNED; NOT IMPLEMENTED; REQUIRES SECURITY REVIEW** | Perform locally while unlocked; do not transmit plaintext credentials. |
| Compromised-password checks | **PLANNED; NOT IMPLEMENTED; REQUIRES SECURITY REVIEW** | Use a separately reviewed privacy-preserving approach; never transmit plaintext passwords. |
| Password-change reminders | **PLANNED; NOT IMPLEMENTED** | Avoid unnecessary forced rotation claims; define user-controlled reminder semantics. |
| Secure notes | **PLANNED; NOT IMPLEMENTED; BLOCKED** | Sensitive note content must be encrypted like other records. |
| Recovery-code management | **PLANNED; NOT IMPLEMENTED; BLOCKED; REQUIRES SECURITY REVIEW** | Recovery cryptography and replacement semantics remain gated. |
| TOTP secrets and recovery codes | **PLANNED; NOT IMPLEMENTED; REQUIRES SECURITY REVIEW** | Separately review storage, display, copy, generation, and recovery; no authenticator-code generation is authorized here. |
| Device and session management | **PLANNED; NOT IMPLEMENTED; REQUIRES SECURITY REVIEW** | Do not fabricate devices or promise remote erasure/revocation of already copied data. |

### Backup, restore, import and export requirements

- Encrypted backups must contain only a versioned ciphertext-only package or an explicitly approved authenticated envelope format.
- Restore must validate format, versions, IDs, signatures/tags, conflict state, freshness, and anti-rollback controls before making restored records authoritative.
- Import of browser password-export formats is permitted only after a separately approved parser and explicit preview. Plaintext import data exists transiently and must not enter logs, analytics, server requests, URLs, ordinary storage, or temporary files where avoidable.
- Encrypted export must not silently include plaintext credential fields or recovery/master secrets.
- Plaintext temporary-file exposure must be considered. The application should avoid writing plaintext exports or imports to disk; if unavoidable, the design requires explicit user warning and secure lifecycle review.
- Import/export and restore must handle duplicate IDs, conflicting revisions, partially completed operations, stale backups, and rollback without silent data loss.
- BACKUP-01 remains deferred. No backup, restore, import, or export implementation is authorized by this requirements document.

## 15. Open product and architecture decisions

The following decisions are unresolved. A recommended approach may be recorded only as a proposed design and does not become approval.

| Decision | Status | PROPOSED — NOT APPROVED approach | Human/security decision required |
|---|---|---|---|
| Record type and payload variant structure | REQUIRES HUMAN APPROVAL | Separate versioned `login` and `secure_note` payload types with a common record header | Confirm whether future TOTP/recovery variants require separate payload families or remain out of v1. |
| Public envelope metadata | REQUIRES HUMAN APPROVAL / SECURITY REVIEW | Expose only owner/vault/record IDs, versions, nonce, ciphertext, and the minimum synchronization fields needed by an approved design | Decide the minimal public field set and binding requirements. |
| Record-count leakage | REQUIRES HUMAN APPROVAL | Keep the count private to the client where practical, recognizing that storage/sync state may still reveal it | Decide whether observable record count is acceptable or must be mitigated. |
| Ciphertext padding and size leakage | REQUIRES HUMAN APPROVAL | Introduce approved payload padding only after size, bundle, performance, and storage costs are reviewed | Decide whether padding is required or variable ciphertext sizes are accepted. |
| Timestamp exposure | REQUIRES HUMAN APPROVAL | Keep creation and modification timestamps encrypted; use only approved synchronization revisions for conflict handling | Decide canonical precision and whether any timestamp is public. |
| Password reveal timeout | REQUIRES HUMAN APPROVAL | Automatically mask revealed credential passwords after a short approved timeout | Approve the timeout and behavior on tab switch/page hide. |
| Clipboard clearing policy | REQUIRES HUMAN APPROVAL | Offer best-effort clearing only for a matching clipboard value, never overwriting newer content | Approve whether clearing is offered and define platform disclosures. |
| Auto-lock timeout | REQUIRES HUMAN APPROVAL | Lock only after an explicitly disclosed inactivity threshold and reviewed visibility behavior | Approve the idle timeout and tab/background policy. |
| Duplicate detection behavior | REQUIRES HUMAN APPROVAL | Detect local duplicate candidates after unlock and require explicit merge confirmation | Approve matching fields, thresholds, and candidate presentation. |
| Concurrent edit strategy | REQUIRES HUMAN APPROVAL / SECURITY REVIEW | Require optimistic revision checks and create explicit conflict copies; do not silently overwrite | Approve conflict detection, merge UX, and server enforcement. |
| Deleted-record retention | REQUIRES HUMAN APPROVAL / SECURITY REVIEW | Retain only the minimum authenticated tombstone state for an approved retention period | Approve tombstone format, purge, recovery, and backup behavior. |
| Anti-rollback and anti-replay | REQUIRES HUMAN APPROVAL / SECURITY REVIEW | Require monotonic approved revisions and server-verified freshness, with fail-closed uncertain state | Approve synchronization and backup rollback controls. |
| URL and Unicode canonicalization | REQUIRES HUMAN APPROVAL | Use explicit versioned canonical rules and reject ambiguous unsafe URLs/Unicode | Approve exact rules, scheme allowlist, NFC/NFKC policy, and migration behavior. |
| Field size limits | REQUIRES HUMAN APPROVAL | Review limits per field and enforce them before encryption or network submission | Approve maximum title, username, email, password, URL, note, tag, identifier, category, and payload sizes. |
| TOTP and recovery-code support | REQUIRES HUMAN APPROVAL / SECURITY REVIEW | Keep both variants outside v1 until dedicated threat review | Approve scope, fields, display/copy restrictions, and cryptographic handling. |
| Import/export and backup design | REQUIRES HUMAN APPROVAL / SECURITY REVIEW | Defer all formats; favor reviewed ciphertext-only backup/export and explicit plaintext-import confirmation | Approve format, key handling, rollback, temporary plaintext exposure, and conflict behavior. |

No unresolved product choice may be silently encoded as a security guarantee. The security-sensitive choices must be incorporated into the relevant reviewed design before implementation.

## 16. Acceptance criteria before a future release

A future credential-management release is not complete until authorized implementation and independent evidence demonstrate all applicable items below:

- Multiple independent records, including duplicate services/categories, are supported with unique stable IDs and the versioned model.
- Login payload variants keep username and email separate; secure-note payload variants do not require login fields.
- The public envelope and decrypted payload record IDs match and both are bound where required by the approved AAD construction.
- Every sensitive field is encrypted before network submission; captured network/database/log/telemetry artifacts contain no plaintext credential fields.
- Locked/unlocked state, account/vault separation, lock/sign-out behavior, and authorization are tested directly.
- Password reveal automatically masks after the approved timeout.
- Explicit password, username, and email copy actions work without logging or transmission; cleanup never overwrites newer clipboard contents.
- Create/view/reveal/hide/copy/edit/delete/favorite/search/filter/sort/open-site flows work with safe empty, loading, error, and confirmation states.
- Duplicate candidates are detected only locally after decryption and require explicit merge confirmation.
- Concurrent edits cannot silently overwrite newer records.
- Deletion uses the approved tombstone, recovery, rollback, and anti-replay policy.
- Ordinary browser storage contains no decrypted credential or secure-note data.
- Generated passwords use Web Crypto with unbiased selection, validation, and only explicit copy/save actions; tests show no plaintext persistence, transmission, or logging.
- Clipboard disclosures address OS history/sync and do not promise erasure.
- Owner isolation and RLS/authorization are verified beyond client-side navigation.
- Applicable security gates, format/version compatibility, concurrency, rollback, recovery, dependency, browser, accessibility, and privacy reviews have passed.
- All documentation and UI distinguish implemented, planned, blocked, not implemented, and review-required features without implying a security audit or zero-knowledge guarantee.

Passing a build or displaying a status badge alone is not evidence that these security acceptance criteria pass.
