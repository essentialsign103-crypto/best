# Phase 3A — SecureVault Key Lifecycle

**Status:** Finalized lifecycle design proposal for human approval. No key operations are implemented. `APPROVED` in the register means a design default was selected, not that a user has ratified it or that it is production-secure.

## Key inventory and ownership

| Material | Purpose | Owner/location | Persistence |
|---|---|---|---|
| Supabase account password/session | Account authentication | Supabase Auth / browser session | Separate provider-managed auth state; never a vault key |
| Master password | Derive PWK | User and transient browser input | Never sent to Supabase or persisted by SecureVault |
| Argon2id salt/profile | Reproduce PWK | Public key envelope | Persist with wrap; non-secret |
| Password wrapping key (PWK) | Wrap/unwrap DEK | Browser only | Never persisted or transmitted |
| Recovery code | Independently recover DEK | User-held secret | Display once; user stores separately; application does not persist/transmit |
| Recovery wrapping key (RWK) | Wrap/unwrap DEK through recovery path | Browser only | Never persisted or transmitted |
| Data Encryption Key (DEK) | Encrypt/decrypt record payloads | Browser while unlocked | Persist only within independently authenticated encrypted wraps |
| Plaintext records | User credentials and notes | Browser UI/memory while unlocked | Never server-side or in web storage/cache/logs/telemetry |

The hierarchy, distinct password and recovery wraps, and 32-byte DEK are defined in the [cryptographic architecture](PHASE-3-CRYPTOGRAPHIC-ARCHITECTURE.md). Account authentication never derives, unwraps, or recovers the DEK.

## States and creation

```text
No vault -> Creating -> Locked -> Unlocking -> Unlocked -> Locking -> Locked
                                  ^                 |
                                  |-- recovery -----|
```

1. Generate 32-byte DEK, 32-byte recovery secret, 16-byte KDF salt, and separate 12-byte GCM nonces with the browser CSPRNG.
2. Process password as NFC-normalized UTF-8, no trimming or case-folding; reject empty, malformed surrogate input, and >1024 normalized UTF-8 bytes. The format ID is `unicode-nfc-utf8-v1`.
3. Derive 32-byte PWK with Argon2id v1.3 and exact v1 profile `m=65536 KiB, t=3, p=4, salt=16 bytes, output=32 bytes`. Store only algorithm/version/profile ID/salt and encrypted wrap. Reject any other tuple for v1.
4. Encode recovery entropy using `SV1` strict unpadded Base32: 52 symbols for 32 bytes plus seven Base32 checksum symbols derived from the first 32 bits of SHA-256 over the secret bytes. Group 52 entropy symbols into thirteen groups of four and display a final seven-character checksum group. Normalize ASCII lowercase to uppercase; reject all other noncanonical syntax, invalid pad bits, bad lengths, and checksum mismatch locally. The checksum detects accidental transcription errors only; it is not a MAC. Before implementation, test correct vector acceptance, incorrect checksum rejection, invalid Base32 rejection, noncanonical unused pad-bit rejection, and single-character mutations at multiple canonical body/checksum positions. See the architecture document for the corrected all-zero code; documentation does not prove implementation correctness.
5. Derive RWK with HKDF-SHA-256: IKM is the decoded 32-byte recovery secret; salt is UTF-8 `SecureVault/recovery-wrap/salt/v1`; info is UTF-8 `SecureVault/recovery-wrap/v1`; output is 32 bytes. Never substitute BIP-39 PBKDF2 mnemonic-to-seed processing.
6. AES-GCM encrypt the raw DEK under PWK and RWK with separate fresh nonces and the matching purpose-specific 49-byte AAD. Import the DEK as a non-extractable Web Crypto key for item operations.
7. Display the recovery code once and require a local decode + successful unwrap check before marking recovery ready. Do not copy it silently, log it, send it, or store it.
8. Clear temporary buffers best-effort. Do not claim guaranteed secure erasure.

## Exact cryptographic context used by lifecycle operations

The common AES-GCM AAD is exactly 49 bytes:

```text
8 bytes ASCII SVLT-AAD
2 bytes protocol version 0001 (unsigned big-endian)
2 bytes envelope format version 0001 (unsigned big-endian)
1 byte purpose: 01 item, 02 password-DEK-wrap, 03 recovery-DEK-wrap
16 bytes vault UUID in RFC 4122/network byte order
16 bytes record UUID; all zero for key wraps
4 bytes content version unsigned big-endian; positive for item, zero for key wraps
```

No variable fields or alternate serializations are permitted in v1. UUID text is parsed into 16 raw bytes. Password and recovery wraps use different purpose bytes and cannot substitute for each other. See the architecture document for complete byte-for-byte test vectors.

AES-GCM uses 256-bit keys, fresh random 96-bit nonce and 128-bit tag. The cap is `2^20` reserved encryption attempts per DEK epoch. A future server operation must atomically allocate a unique reservation under concurrency, e.g. with compare-and-swap or a serializable transaction keyed to owner/vault/immutable epoch, and preserve its state across reload, device, failover, and restore. A local counter cannot coordinate devices or resist rollback. Reserve before each new encryption; failures consume a reservation. Retransmit the identical ciphertext envelope for an idempotent network retry; never re-encrypt with a reused nonce. If re-encrypting, reserve again and generate a new nonce. Reservation failure or uncertain state fails closed; at the cap, stop writes pending reviewed DEK rotation. No offline writes are allowed. This counter caps attempts but does not prove random nonce uniqueness or prevent a malicious client from bypassing policy.

## Unlock and record use

1. Establish the account session separately, then fetch versioned key envelope/ciphertext. Treat all server fields as untrusted.
2. Reject unknown algorithm/profile/version, noncanonical encodings, malformed identifiers, oversized data, or profile parameters that do not exactly match the v1 allowlist before KDF/allocation.
3. Derive PWK in a Worker, unwrap DEK with the password-wrap nonce/AAD, and fail with a generic local unlock error if authentication fails.
4. Import DEK as non-extractable AES-GCM `CryptoKey`; decrypt records locally with their nonce and exact AAD. Expose plaintext only after tag verification.
5. Never send plaintext password, decrypted record, master password, recovery code, PWK/RWK, or raw DEK to server actions, route handlers, Supabase, telemetry, logs, or server-rendered props.

## Argon2id validation and low-memory behavior

`hash-wasm` Argon2id v1.3 is the selected prototype candidate, not an independently audited library. Prior to adoption, inspect code/provenance/license, package lock and advisories, test vector support, WebAssembly memory behavior, and Next.js bundler output. The RFC 9106 vector includes optional secret and associated-data inputs; explicitly test whether the chosen library supports both. No compatibility is claimed. If unsupported, select an appropriate official conformance vector using supported inputs and independently verify it before implementation. Compare OpenPGP.js's Argon2id implementation and libsodium.js sumo build. Pin the selected version; do not load runtime crypto code from a CDN.

V1 has one exact profile: version 0x13, m=65536 KiB, t=3, p=4, salt 16 bytes, output 32 bytes. Safe parameter validation is an exact allowlist, not a broad range: any mismatch rejects before KDF. Future profiles require a new reviewed ID/version and cannot be supplied freely by stored data.

Calibration must measure p50/p95 latency, peak memory, UI responsiveness, cancellation, worker failure, memory pressure, and concurrency on the declared minimum supported real browsers/devices. Proposed target is p95 <=3 seconds and a hard 10-second timeout without main-thread blocking; these are acceptance targets, not measured results. The worker runs bounded concurrency (one derivation per vault/unlock context). Use RFC 9106's Argon2id test vector and project vectors in each browser. A device that cannot run the fixed profile gets a clear unsupported/retry message and cannot lower KDF cost silently. Do not unlock/create until the profile runs successfully.

The RFC 9106 Argon2id v19 test vector uses `m=32 KiB, t=3, p=4`, password 32 bytes of `01`, salt 16 bytes of `02`, secret 8 bytes of `03`, associated data 12 bytes of `04`, output 32 bytes; expected output:

```text
0d640df58d78766c08c037a34a8b53c9d01ef0452d75b65eb52520e96b01e659
```

This validates implementation only; it is not the deployed cost profile.

## Master-password change

Unlock with the old password. Preserve DEK. Apply the same versioned password processing to the new password, generate new salt, derive PWK under the approved profile, and create a new password-DEK wrap with a fresh nonce and exact password-wrap AAD. Leave recovery wrap unchanged. Update with optimistic concurrency. Old envelopes can remain in backups/history; password change does not invalidate old copied wraps. If cryptographic parameters or password processing change, require a versioned migration after successful unlock; never silently reinterpret an existing password.

## Recovery and recovery-key loss

To recover, validate/decode the recovery code in-browser, derive RWK using the specified HKDF context, authenticate/decrypt the recovery wrap, import the DEK, and create a new password wrap locally. Recovery code, RWK, and DEK never go to Supabase.

If both master password and recovery code are lost, the vault and ciphertext-only backups are unrecoverable. Supabase account recovery does not recover the DEK. Explain this consequence before vault setup.

The recovery format is exact, but recovery-key **replacement** and old-key invalidation are intentionally deferred. A previously copied backup/envelope can retain an old recovery wrap; replacement cannot erase external copies.

## Device and session revocation boundary

Supabase session revocation can stop future requests made with that session after server-side enforcement; it cannot revoke a DEK already copied to a device. Server-side access revocation can prevent future ciphertext fetches but cannot recall ciphertext already downloaded. Changing the master password updates its wrap, not a copied DEK, plaintext, or old wrap. DEK rotation may protect newly encrypted data under the new epoch, but cannot erase a previously copied DEK, ciphertext, or decrypted plaintext. Remote revocation must never be described as erasing offline copies. Device revocation and crash-safe DEK rotation remain separate designs required before their implementation: specify device/session identity and server enforcement, concurrent/offline behavior, all-record re-encryption and wrap transition, recovery/backup semantics, and interruption tests.

## Lock, sign-out, and memory cleanup

Lock on user request, before sign-out, inactivity timeout, page hide where reliable, or account-session loss. Clear visible/uncontrolled form inputs, decrypted records, caches/query state, queued writes, worker jobs, object URLs, and clipboard only when the app itself wrote to it and clearing is safe. Overwrite owned typed arrays and drop all references to key objects. Never store unlocked DEK/master/recovery material in localStorage, sessionStorage, IndexedDB, Cache API, service workers, or browser history.

This is best-effort only. `fill(0)` affects only that buffer; JavaScript copies, WASM pages, GC, CryptoKey internals, browser/OS snapshots, extensions, and crash dumps may retain material. A tab reload/close can aid cleanup but does not prove zeroization. A Worker is not a security boundary against malicious same-origin code.

## Backup and rotation gates

Backup format, restore conflicts, import idempotency, and anti-rollback are **DEFERRED** until before any backup/restore implementation. Later design must specify an authenticated versioned ciphertext-only package; all required AAD/key-wrap metadata; size/algorithm bounds before processing; duplicate/import identity behavior; explicit conflict preview; replay/rollback controls; atomic commit/rollback on partial import; and tests proving no plaintext is exported or logged.

Crash-safe DEK rotation and interrupted-rotation recovery are **DEFERRED** until before any DEK rotation implementation. Later design must specify a versioned state machine; atomic journal/commit semantics; how each record is re-encrypted with fresh nonce and new key epoch; handling for crashes between records/wraps; concurrent tabs/devices; recovery/backup restore; counter epoch changes; and a tested way to resume or roll back without losing the only decryptable key.

Recovery-key replacement and old-key invalidation are **DEFERRED** until before recovery implementation. Later design must specify generating/confirming a new 256-bit code; validating the new wrap before atomic replacement; handling concurrent clients; retiring database and backup copies where possible; honestly communicating that previously copied envelopes cannot be revoked; and tests for interruption, rollback, and wrong old/new codes.

## Decision register

The statuses record Phase 3A design choices and do not mean implementation has happened. Human approval is required before Phase 3B.

| ID | Decision | Rationale | Security implications | Status | Phase permitted |
|---|---|---|---|---|---|
| REC-01 | `SV1` strict unpadded Base32 + 32-bit SHA-256 checksum for 32-byte secret | Full 256-bit entropy, canonical direct decode, stronger typo detection than BIP-39 checksum | Checksum does not authenticate; secret must remain user-held | APPROVED | Phase 3B after human sign-off and vectors |
| REC-02 | BIP-39 mnemonic-to-seed PBKDF2 is not a derivation path | Recovery uses explicit HKDF context only | Prevents incompatible derivation semantics | REJECTED | Not permitted |
| HKDF-01 | HKDF-SHA-256 with raw recovery bytes as IKM, UTF-8 salt `SecureVault/recovery-wrap/salt/v1`, UTF-8 info `SecureVault/recovery-wrap/v1`, 32-byte output | Exact domain-separated recovery-wrap derivation | Context changes require a new version and vectors | APPROVED | Phase 3B after derivation vectors and human sign-off |
| NONCE-01 | CSPRNG 96-bit nonce; 2^20 global reservations per DEK epoch; fail closed | Coordinates tabs/devices and bounds accidental random-collision probability | Requires server counter, no offline writes, residual risks persist | APPROVED | Phase 3B after backend reservation review |
| AAD-01 | Fixed 49-byte canonical AAD and distinct purposes | Prevents ambiguity and wrap substitution | Version migration required for any changes | APPROVED | Phase 3B after test vectors |
| KDF-01 | `hash-wasm` v1.3 candidate; fixed RFC 9106 constrained profile | Browser-capable candidate, strict bounds | Not independently audited; must pass provenance, vector, memory and browser review | APPROVED | Phase 3B prototype only after gates |
| PWD-01 | NFC -> UTF-8, no trim/case-fold, reject invalid scalar/empty/>1024 bytes | Stable processing with explicit test cases | Never change without a versioned migration | APPROVED | Phase 3B after cross-browser tests |
| BACKUP-01 | Backup/restore format and freshness semantics | Requires separate design | AEAD alone cannot prevent rollback | DEFERRED | Before backup/restore implementation |
| ROTATE-01 | Crash-safe DEK rotation protocol | Requires separate atomic state machine | Partial rotation can cause permanent data loss | DEFERRED | Before DEK rotation implementation |
| REC-03 | Recovery-code replacement and old-copy invalidation | Copies can survive outside system control | Previously copied wraps cannot be revoked | DEFERRED | Before recovery implementation |
| DEV-01 | Device/session revocation distinct from DEK rotation | Requires device identity and server-side authorization propagation | Cannot erase copied DEKs, ciphertext, or plaintext from offline devices | DEFERRED | Before trusted-device/revocation implementation |

## References

[1]: https://www.rfc-editor.org/rfc/rfc4648.html "RFC 4648 Base-N Encodings"
[2]: https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki "BIP-39 specification"
[3]: https://github.com/Daninet/hash-wasm "hash-wasm project documentation"
[4]: https://github.com/openpgpjs/argon2id "OpenPGP.js Argon2id implementation"
[5]: https://github.com/jedisct1/libsodium.js "libsodium.js repository documentation"
[6]: https://www.rfc-editor.org/rfc/rfc9106.html "RFC 9106 Argon2"
[7]: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html "OWASP Password Storage Cheat Sheet"
[8]: https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams "MDN AES-GCM parameters"
[9]: https://csrc.nist.gov/pubs/sp/800/38/d/final "NIST SP 800-38D GCM and GMAC"
