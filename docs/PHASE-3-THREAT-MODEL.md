# Phase 3A — SecureVault Threat Model

**Status:** Finalized design proposal for human approval. It describes future controls, not implemented protections. SecureVault is not currently zero-knowledge or production-secure.

## System, assets, and intended property

The proposed system has a browser application, Supabase Auth, Supabase/PostgreSQL storage, and a single owner using one or more devices. The browser performs Argon2id key derivation and AES-256-GCM encryption/decryption. The server stores ciphertext envelopes and limited synchronization metadata. Account authentication and vault unlocking are separate.

Assets include master password, recovery code, password/recovery wrapping keys, plaintext DEK, decrypted credential fields, account session, ciphertext integrity, metadata, and encrypted backups. The intended zero-knowledge property means the server does not receive plaintext vault data or usable vault keys. It does **not** mean that SecureVault implements formal zero-knowledge proofs. This is a design objective, not a current product claim.

## Trust boundaries and adversaries

1. **User to browser:** master password and recovery secret enter browser memory. Malicious page code can read them.
2. **Browser to Supabase:** only ciphertext envelopes, public KDF metadata, and minimum account/sync metadata may cross. TLS protects network transport, not a hostile client bundle.
3. **Database:** administrators or attackers may see ciphertext and exposed metadata. RLS isolates owners but is not encryption.
4. **Application delivery/build chain:** first-party JavaScript/WASM, dependencies, CI artifacts, deploy credentials, CDN/hosting, and update channels execute with origin privileges.
5. **Device:** malware, extensions, OS snapshots, browser crashes, input capture, and clipboard/history may expose data.
6. **Backup:** ciphertext copies may be stolen, altered, replayed, or retained after key rotation.

Threat actors include database-only attackers, authenticated users modifying/replaying rows, online account attackers, malicious application/dependency/build/deployment operators, local device compromise, and user loss of credentials. The system does not claim protection when the unlocked device or same-origin code is compromised, or when an attacker knows the master password/recovery code.

## Threats, controls, and residual risks

| Threat | Proposed control | Residual risk / verification |
|---|---|---|
| Database theft reveals credentials | Browser encrypts sensitive fields using random 256-bit DEK and AES-256-GCM before network submission. | Metadata, sizes, record counts, timing, and intentionally public fields may leak. Inspect network payloads and logs. |
| Offline master-password guessing | Argon2id v1 profile with random 128-bit salt; no separate verifier. | Wrapped-DEK AEAD tag permits offline candidate testing. Weak passwords remain vulnerable; Argon2id adds cost, not entropy. |
| Master-password phishing / fake site | Use a canonical bookmarked origin, verify the browser URL bar and origin before entering the separate vault master password, and educate users never to follow sign-in links to enter it. Keep account authentication and vault unlock clearly distinct. FIDO2/WebAuthn may protect the account sign-in ceremony but does not automatically protect a separate master password typed into a phishing page. | URL checks and education can fail; lookalike domains, compromised legitimate origin, malicious extensions, and real-time phishing remain risks. HTTPS only authenticates/encrypts to the visited origin; it does not establish that the origin is SecureVault. No anti-phishing guarantee is claimed. Test the UX and phishing warnings before release. |
| Ciphertext tampering or record substitution | GCM 128-bit tag and deterministic AAD binding protocol/version/vault/record/content-version/purpose. | Valid old ciphertext can be replayed without freshness/anti-rollback state. |
| GCM nonce reuse | Fresh random 96-bit nonce; unique `(key, nonce)` required; server-authoritative atomic compare-and-swap/serializable reservation capped at 2^20 attempts per DEK epoch; fail closed at limit or uncertain state. | A local counter cannot coordinate devices or resist reload/storage rollback. The reservation operation must atomically provide unique reservation sequence values across concurrent tabs/devices and persist across failover/restore. A reservation cap does not itself ensure random nonce uniqueness or stop malicious clients; same-key nonce reuse remains catastrophic. |
| Recovery-code typo or theft | Full 256-bit random secret, strict versioned Base32 decode, 32-bit SHA-256 checksum; local verification; no upload/logging. | Checksum is typo detection, not authentication. Anyone with code plus copied envelope can recover offline. Paper/display handling remains sensitive. |
| XSS or malicious JavaScript captures secrets | Safe React rendering, no unsafe HTML, reviewed CSP, Trusted Types where supported, minimal third-party code, regression tests. | A successful same-origin script can read input/rendered plaintext or invoke available crypto. CSP is not sufficient by itself. [1] |
| Dependency/build pipeline compromise | Lockfile/version pinning, source/advisory/provenance review, minimal dependencies, restricted release access, artifact review, no runtime CDN crypto. | A compromised registry, maintainer, CI, deployment credential, or application origin can serve malicious code. WASM runs under the same page trust boundary. [2] |
| HTTPS treated as proof of client integrity | HTTPS required for transport confidentiality and origin authentication only; do not treat it as proof of benign code. | A trusted origin can still deliver malicious or compromised code. |
| CSP treated as complete protection | CSP is defense-in-depth, tailored and tested; combine with safe DOM/data flow and dependency/build controls. | CSP can be misconfigured and cannot establish that all first-party delivered code is trustworthy. OWASP explicitly cautions against sole reliance on CSP. [1] |
| Browser remote attestation assumed | Remote attestation is not part of this design. | Ordinary browser web applications have no design here that proves to the server which exact JS bundle executed or that prevents a compromised origin from lying. Adding platform-specific attestation would create separate compatibility, privacy, trust-root, and threat-model decisions and still not prove code harmless. |
| Attacker supplies extreme KDF parameters | Accept only allowlisted profile IDs; v1 has exact fixed values; validate sizes before KDF/allocation; limit concurrency; worker and timeout. | Bounded CPU/memory denial remains possible. Unknown profiles must fail closed. |
| Secrets remain after lock | Clear UI/caches/jobs, overwrite owned typed arrays, drop references, prohibit persistent storage/logging. | No guaranteed JavaScript/WASM/OS zeroization. |
| Account reset confused with vault recovery | Supabase auth reset never creates/replaces DEK; separate recovery wrap required. | UX confusion may cause irreversible loss; user testing required. |
| Session/device revocation mistaken for data erasure | Revoke server session/access and, if needed, separately rotate DEK under a reviewed all-record protocol. | Revocation blocks future server access only after enforcement; it cannot erase previously copied DEKs, ciphertext, or plaintext. Master-password change alone only changes its wrap. Test server-side authorization propagation; never claim remote erasure. |
| Backup rollback/collision | Versioned envelopes, authenticated import preview, explicit conflicts and anti-rollback design before implementation. | AEAD alone does not prove freshness; backup implementation is deferred. |
| Master password and recovery code both lost | No server escrow/backdoor; explicitly explain unrecoverability. | Permanent data loss is intentional and must be acknowledged before vault setup. |
| Oversized master-password input | Passwords that normalize to more than 1024 UTF-8 bytes are rejected before the KDF. This is not a cryptographic limit; it bounds Argon2id input size and prevents a long-input denial-of-service. Users whose passwords exceed the limit receive a clear rejection; they are not silently truncated or accepted with reduced entropy. | The 1024-byte ceiling is a protocol constant. Any change requires a new versioned processing rule and a migration, not a silent adjustment. |

## Browser application-code compromise

Client-side encryption cannot protect secrets from the code that performs decryption. XSS, a malicious dependency, a compromised first-party release, a hostile browser extension, or local malware can capture input, read the unlocked UI, invoke cryptographic operations, or alter data before encryption. Moving derivation to a Worker, using WebAssembly, importing non-extractable `CryptoKey`s, and avoiding localStorage can reduce accidental exposure or isolate routine computation. None creates a boundary against hostile same-origin JavaScript that can message the Worker, control the UI, or change the delivered app.

HTTPS establishes a protected connection to an origin and helps authenticate that origin; it does not attest that the origin's JavaScript is trustworthy. CSP restricts some script execution/loading paths and is important defense-in-depth, but policy gaps, allowed script sources, application bugs, or a compromised allowed bundle can still defeat the trust assumption. Neither should be described as a guarantee of benign app code. [1] [3]

Browser-based remote attestation is excluded. This web design has no trusted measurement chain or attested execution environment binding the precise user-visible JS, WASM, DOM, and browser state to a server-verifiable quote. Even platform-specific hardware attestation would not prove that code is safe or that plaintext is not exposed after an authorized decrypt. Any future attestation proposal requires a separate threat/privacy/compatibility review.

Documentation findings must be classified accurately: an incorrect expected test-vector string is a documentation defect, not proof of an implementation vulnerability; an untested library capability is an unverified assumption; and deferred backup, rotation, or revocation semantics are design gates, not implemented controls. No implementation security claim follows from these documents alone.

## Security assumptions

The proposal assumes a reasonably uncompromised user device/browser at unlock, sound browser CSPRNG and Web Crypto, a reviewed Argon2id implementation, a secure HTTPS origin, accurate input/serialization validation, and independently tested database ownership policies. These are assumptions until supported by implementation evidence and testing.

## Decision register

The statuses below describe selected or deferred Phase 3A design positions, not implementation state. Human approval is still required before Phase 3B.

| ID | Decision | Rationale | Security implications | Status | Phase permitted |
|---|---|---|---|---|---|
| REC-01 | Versioned Base32 32-byte recovery secret with 32-bit SHA-256 checksum | Preserves 256 bits and gives stronger typo detection than BIP-39's 8-bit checksum | Checksum is not a MAC; recovery secret stays client/user side | APPROVED | Phase 3B after human sign-off and test vectors |
| REC-02 | Do not use BIP-39 PBKDF2 mnemonic-to-seed process | Recovery bytes feed the explicitly defined HKDF context instead | Prevents derivation ambiguity; BIP-39 representation must not be mistaken for key derivation | REJECTED | Not permitted |
| HKDF-01 | HKDF-SHA-256, raw recovery bytes as IKM, UTF-8 salt `SecureVault/recovery-wrap/salt/v1`, UTF-8 info `SecureVault/recovery-wrap/v1`, 32-byte output | Fixes a domain-separated recovery-wrap derivation | Context changes require a new version and vectors; derivation remains client-side | APPROVED | Phase 3B after derivation vectors and human sign-off |
| NONCE-01 | Random 96-bit IV and globally reserved 2^20 attempt cap per DEK epoch | Bounds accidental random-collision exposure and coordinates tabs/devices | Requires authoritative server counter and no offline writes; residual collision risk remains | APPROVED | Phase 3B after reservation design review |
| AAD-01 | Fixed 49-byte binary canonical AAD, big-endian fields, purpose codes 1/2/3 | Unambiguous binding and wrap-purpose domain separation | Any change requires a new version; AAD metadata is visible | APPROVED | Phase 3B after vector tests |
| KDF-01 | `hash-wasm` Argon2id v1.3 candidate; exact RFC 9106 64 MiB/t3/p4 profile; strict allowlist | Browser/WASM candidate and explicit supported profile | Not independently audited; provenance, vectors, memory, browser performance remain gates | APPROVED | Phase 3B isolated prototype/review only |
| PWD-01 | NFC, UTF-8, no trim/case-fold, reject unpaired surrogates/empty/>1024 bytes | Stable protocol byte processing | Compatibility vectors required; never silently change | APPROVED | Phase 3B after browser conformance tests |
| BACKUP-01 | Backup format, restore conflicts, idempotency, anti-rollback | Requires separate import/freshness semantics | AEAD does not prevent replay or rollback | DEFERRED | Before backup/restore implementation |
| ROTATE-01 | Crash-safe DEK rotation and interrupted-rotation recovery | Requires atomic state machine across all encrypted records and wraps | Partial rotation risks permanent data loss | DEFERRED | Before DEK rotation implementation |
| REC-03 | Recovery-code replacement and invalidation of older copies | Old backups may retain old recovery wraps | Rotation cannot invalidate envelopes already copied by an attacker | DEFERRED | Before recovery implementation |
| DEV-01 | Device/session revocation and server-side future-access enforcement, separate from DEK rotation | Requires device identity and authorization propagation design | Cannot erase copied DEKs, ciphertext, or plaintext on offline/compromised devices | DEFERRED | Before trusted-device/revocation implementation |

## Implementation gates

Before Phase 3B integrates cryptography: human ratification of this architecture; source/license/provenance/advisory review for the Argon2id candidate; independently verify an HKDF-SHA-256 vector using two implementations; test Argon2 optional secret/associated-data input support or independently verify an appropriate official supported-input vector; pass official and custom format/AAD/password vectors; cross-browser KDF/normalization tests; measured performance on minimum devices; browser network/storage inspection; CSP/XSS/dependency/build review; and test coverage for wrong keys, modified AAD/tags, malformed envelopes, nonce reservation failures, concurrency, and lock behavior.

BACKUP-01 must be resolved before backup or restore work. ROTATE-01 must be resolved before DEK rotation. REC-03 must be resolved before recovery-key replacement. No implementation is authorized by this document alone.

## References

[1]: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html "OWASP Cross Site Scripting Prevention Cheat Sheet"
[2]: https://owasp.org/projects/top-10-client-side-security-risks "OWASP Top 10 Client-Side Security Risks"
[3]: https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts "MDN Secure Contexts"
