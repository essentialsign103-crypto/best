# Phase 3A — Zero-Knowledge Cryptographic Architecture

**Status:** Finalized design proposal for human approval. No cryptography, vault storage, recovery flow, or zero-knowledge security claim is implemented. `APPROVED` in the decision register means this document selects a design default; implementation remains prohibited until human approval and the listed Phase 3B gates are satisfied.

## Scope and design goals

This design is for a personal, single-owner password manager. The browser performs key derivation, key wrapping, item encryption, and item decryption. Supabase Auth remains account authentication only. Supabase/PostgreSQL may receive ciphertext envelopes and minimum synchronization/account metadata, but must never receive the vault master password, recovery secret, plaintext Data Encryption Key (DEK), derived usable key, or decrypted item contents.

The intended zero-knowledge property means the server is not given plaintext vault data or usable vault keys. It does **not** mean SecureVault implements formal zero-knowledge proofs. The current product does not implement this architecture and must not claim that it is zero-knowledge or production-secure.

The design uses a random 256-bit DEK, Argon2id for password-derived key material, AES-256-GCM for wrapping and item encryption, and an independent recovery-key wrap of the same DEK. Wire formats and cryptographic contexts are versioned and deterministic.

## Key hierarchy and ownership

```text
Master password (transient browser input; never account password)
  └─ Argon2id v1 (salt + fixed approved profile)
      └─ 256-bit password wrapping key (PWK)
          └─ AES-256-GCM wraps the random 256-bit DEK

Random 256-bit recovery secret (user-held, never sent to server)
  └─ HKDF-SHA-256 with fixed, versioned recovery-wrap context
      └─ 256-bit recovery wrapping key (RWK)
          └─ AES-256-GCM independently wraps the same DEK

Random 256-bit DEK (browser only while unlocked)
  └─ AES-256-GCM encrypts each record payload
```

Generate the DEK, recovery secret, KDF salt, and each GCM nonce using the browser CSPRNG. PWK and RWK are distinct and are only used to wrap/unwrap the DEK. The recovery secret is high-entropy and does not use a human-password KDF. After decoding, derive RWK as HKDF-SHA-256 with IKM equal to the original 32 secret bytes, salt equal to the UTF-8 bytes of `SecureVault/recovery-wrap/salt/v1`, info equal to the UTF-8 bytes of `SecureVault/recovery-wrap/v1`, and output length 32 bytes. This is **not** BIP-39 mnemonic-to-seed processing.

Import AES keys as non-extractable Web Crypto `CryptoKey` objects where feasible. Since `wrapKey()` requires its wrapped key to be extractable, the proposed v1 path AES-GCM-encrypts the 32-byte DEK byte buffer under PWK/RWK, imports the unwrapped DEK as a non-extractable AES-GCM key for records, and overwrites temporary typed arrays best-effort. Browser JavaScript/WASM cannot guarantee erasure of all copies or engine-managed memory.

## Recovery-secret format — decision REC-01

**Recommendation:** a versioned, unpadded RFC 4648 Base32 representation of exactly 32 random bytes, followed by a separately encoded 32-bit checksum. RFC 4648 Base32 uses alphabet `ABCDEFGHIJKLMNOPQRSTUVWXYZ234567`; the bitstream is most-significant-bit first. Canonical unused pad bits must be zero. No `=` padding is printed. [1]

Canonical display grammar:

```text
SV1-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-CCCCCCC
```

`SV1` is the format identifier. The 52 entropy symbols are displayed as thirteen groups of four. The final seven symbols encode a 32-bit checksum with three zero pad bits. Hyphens are presentation separators at exactly those positions and are not part of the secret bytes. Alphabet is case-insensitive on input; lowercase ASCII letters are converted to uppercase. No spaces, Unicode lookalikes, other punctuation, or missing/extra separators are accepted.

Encoding and checksum algorithm:

1. `secret` is exactly 32 bytes from CSPRNG.
2. `body = RFC4648_Base32_NoPadding(secret)`; output length is exactly 52 characters. The final symbol's unused one bit MUST be zero.
3. `digest = SHA-256(secret)`; the checksum is only an error-detection code, not a protocol authenticator.
4. `check = RFC4648_Base32_NoPadding(digest[0..3])`; output length is exactly seven symbols, with the final three unused bits zero.
5. Print `SV1-`, the body grouped as thirteen four-character groups separated by `-`, then `-`, then `check`.

Decoding validates exact grammar and version, alphabet, expected lengths, canonical zero pad bits, decoded body length of 32 bytes, and checksum. Compare checksum bytes in constant time. On any error return one generic local “Recovery code is invalid” result; do not reveal which group failed and do not transmit input or diagnostics to the server/logs/telemetry. The checksum detects accidental transcription errors; it is not a MAC, does not authenticate the user, and an attacker can recompute it.

**Test vector (format testing only; never use as a real recovery secret):**

```text
secret hex:       0000000000000000000000000000000000000000000000000000000000000000
Base32 body:      AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA
SHA-256 prefix:   66687AAD
checksum Base32:  MZUHVLI
canonical code:   SV1-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-MZUHVLI
```

The digest is `66687aadf862bd776c8fc18b8e9f8e20089714856ee233b3902a591d0d5f2925`; its first four bytes are `66 68 7A AD`, whose 32 bits encode as `MZUHVLI` with the final three unused Base32 bits zero. This is a documentation vector, not evidence that an implementation is correct. Parser tests must cover correct checksum acceptance; incorrect checksum rejection; invalid alphabet rejection; noncanonical unused pad-bit rejection; and single-character mutations at multiple canonical positions, for example body character 1 `A` to `B`, final body symbol `A` to `Q`, and first checksum symbol `M` to `N`. Each mutation must be rejected for the intended checksum/entropy reason. Also test lowercase normalization, bad version, truncation, and extra separators.

**Comparison with 24-word BIP-39-style form:** BIP-39 maps 256 entropy bits plus an 8-bit SHA-256 prefix checksum to 24 11-bit wordlist indices. Its official mnemonic-to-seed operation separately applies PBKDF2-HMAC-SHA512 with 2048 iterations and NFKD; that derivation is not to be used here. BIP-39's checksum catches only 1 in 256 random errors, and using its vocabulary may cause users to confuse this recovery secret with a wallet seed. The proposed Base32 form retains the full 256 entropy bits, uses a 32-bit checksum, has a direct byte decode path, and avoids mnemonic-to-seed ambiguity. It is less human-friendly than 24 common words. [2]

## Enrollment and unlock flows

### First-time vault creation

1. Authenticate the account separately. The master password is not the Supabase account password and is never submitted to Auth.
2. Generate the 16-byte Argon2id salt, 32-byte DEK, and 32-byte recovery secret locally. Fail closed if CSPRNG or secure context is unavailable.
3. Process the master password according to **PWD-01** below. Derive a 32-byte PWK with the single approved v1 Argon2id profile.
4. Derive RWK as described above. Encrypt the DEK under PWK and RWK separately, using distinct nonces and purpose-specific AAD. The server receives only salts/parameters and encrypted wraps.
5. Show the recovery code once and confirm it locally by decoding it and successfully opening the recovery wrap before indicating recovery is ready. Do not place it in logs, telemetry, URL, or persistent storage. Do not silently copy it to clipboard.
6. Encrypt all sensitive record fields locally before network submission. Keep title, username, password, notes, and custom fields inside the default encrypted payload.
7. Clear temporary password, recovery, KDF output, and raw DEK buffers best-effort; retain only necessary in-memory non-extractable keys while unlocked.

### Unlock

1. Supabase authenticates the account but supplies no vault key.
2. Fetch versioned key envelopes and ciphertext rows allowed for that account. Treat all server input as attacker-controlled.
3. Validate format, sizes, identifiers, KDF profile and bounds before allocation/KDF. Reject unknown profile IDs; never execute attacker-selected costs.
4. Derive PWK locally and AES-GCM authenticate/decrypt the password-wrapped DEK with the exact stored nonce and password-wrap AAD. Return a generic unlock error on failure.
5. Import DEK as a non-extractable AES-GCM key. Decrypt selected records locally using the record's nonce and exact AAD. Do not render plaintext before tag verification.

### Lock

On explicit lock/sign-out, inactivity timeout, page hide, or account-session loss, clear visible/form plaintext, cancel jobs, clear caches, overwrite temporary typed arrays where possible, drop key references, and prevent queued writes from exposing plaintext. Keep keys/plaintext out of localStorage, sessionStorage, IndexedDB, Cache API, URL, analytics, logs, telemetry, server-rendered props, and service-worker queues. This is best-effort cleanup only: JavaScript, WASM, GC, browser/OS snapshots, extensions, and crash dumps can retain copies.

## Argon2id selection and calibration — KDF-01

**Candidate:** `hash-wasm` Argon2id v1.3, using its browser/Web Worker-capable WebAssembly build. The project's documentation reports TypeScript declarations, no runtime dependencies, and browser support. This is a candidate, not an independent audit or security endorsement. Before adoption, inspect source and build provenance, licensing, dependency/advisory state, version pinning, Argon2 v1.3 conformance, memory behavior, and official test vectors. Compare against OpenPGP.js's `argon2id` WASM implementation and libsodium.js; the latter's documented password-hashing API is in its larger “sumo” build. Check bundler integration and licensing at implementation time. Do not load cryptographic code from a public CDN. [3] [4] [5]

**V1 profile:** Argon2id version 0x13; memory `m=65536 KiB` (64 MiB); passes `t=3`; lanes `p=4`; salt exactly 16 bytes; output exactly 32 bytes. This is RFC 9106's second recommended memory-constrained profile. It is selected as a fixed, versioned baseline, not claimed to be optimal for every browser. RFC 9106's first profile is 2 GiB / one pass / four lanes and is not suitable as a universal browser requirement. OWASP's lower password-storage floor is not substituted for this vault-key profile. [6] [7]

**Safe parsing:** Store `kdf_id="argon2id-v1"`, algorithm version 0x13, profile ID `m65536-t3-p4-salt16-out32`, salt, and output length. For v1, accept exactly that tuple; bounds are thus exact (`m=65536`, `t=3`, `p=4`, salt=16, output=32). Reject arbitrary parameter combinations, unknown IDs, malformed encodings, or duplicate/oversized fields before allocating memory. Future profiles require a new explicit allowlisted profile/version, not user-controlled min/max tuning.

**Calibration method:** On the minimum supported real devices/browsers, measure p50/p95 latency, peak memory, responsiveness, cancellation, failures under memory pressure, and multiple-tab contention. Proposed acceptance target: p95 KDF completion at or below 3 seconds on the declared minimum supported device, no main-thread blocking, and a hard 10-second timeout. These are design targets, not benchmark results; security review may revise them. Run at most one KDF per vault/unlock context and apply account/UI rate limits. Execute KDF in a Worker; test worker failure and cancellation. Use official RFC 9106 vectors and cross-browser vectors. Do not silently reduce cost on low-memory devices: show an unsupported-device/retry message and do not unlock/create a vault. Any weaker profile is a new human-approved protocol version.

The RFC 9106 Argon2id vector (version 19) with `m=32 KiB`, `t=3`, `p=4`, 32-byte password of `01`, 16-byte salt of `02`, secret 8 bytes `03`, associated data 12 bytes `04`, and output 32 bytes must yield:

```text
0d640df58d78766c08c037a34a8b53c9d01ef0452d75b65eb52520e96b01e659
```

This low-memory vector is solely an implementation conformance test; it is not a deployment parameter profile. It uses Argon2's optional secret and associated-data inputs. The selected library must be tested for support for both; no library compatibility is claimed. If either input is unsupported, the implementation gate remains open until a suitable official vector using supported inputs is identified and independently verified. Do not silently omit inputs and claim this vector passed. [6]

**HKDF vector status:** A reproducible vector must use IKM `000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f`, salt UTF-8 `SecureVault/recovery-wrap/salt/v1` (`5365637572655661756c742f7265636f766572792d777261702f73616c742f7631`), info UTF-8 `SecureVault/recovery-wrap/v1` (`5365637572655661756c742f7265636f766572792d777261702f7631`), HKDF-SHA-256, and output length 32 bytes.

**Expected output (independently verified):**

```text
c60ffea5c17de3d03fe10884a6f8e6da456303e85dcc4e24024696b0f55a02fd
```

This vector has been confirmed by three independent calculations that agree:

| # | Platform | Version | API | Output |
|---|---|---|---|---|
| 1 | .NET | System.Security.Cryptography | `HMACSHA256` (sequential) | `c60ffea5…fd` ✅ |
| 2 | .NET | System.Security.Cryptography | `HMACSHA256` (independent re-impl) | `c60ffea5…fd` ✅ |
| 3 | Node.js | v22.16.0 | `node:crypto` `hkdfSync` | `c60ffea5…fd` ✅ |

All three calculations are consistent. FIND-H1 from the Phase 3A audit is resolved. This vector is accepted as the Phase 3B implementation gate for HKDF-01. Human ratification of the Phase 3A architecture is still required before Phase 3B begins.

## Master-password processing — PWD-01

V1 accepts a non-empty Unicode scalar-value string, rejects unpaired UTF-16 surrogates, normalizes to NFC, encodes as UTF-8, does not trim, does not case-fold, and does not apply NFKC. Maximum normalized UTF-8 input is 1024 bytes; reject larger input before KDF. Record `password_processing_id="unicode-nfc-utf8-v1"` with the vault key envelope. Never change the rule silently for an enrolled vault. New processing rules require a versioned rewrap/migration after successful unlock.

Test cases (the right side is exact normalized UTF-8 bytes):

| Input | Expected bytes / behavior |
|---|---|
| `e` + U+0301 COMBINING ACUTE | `C3 A9` |
| U+00E9 LATIN SMALL LETTER E WITH ACUTE | `C3 A9` (same derived input as prior row) |
| U+1F680 ROCKET | `F0 9F 9A 80` |
| U+5BC6 U+7801 (`密码`) | `E5 AF 86 E7 A0 81` |
| ` p ` | `20 70 20`; spaces retained |
| U+212B ANGSTROM SIGN | NFC U+00C5 => `C3 85` |
| lone U+D800 or U+DC00 | reject before TextEncoder replacement behavior |
| empty string | reject |
| normalized UTF-8 longer than 1024 bytes | reject |

NFC conformance and byte outputs must be checked in each supported browser against these vectors before unlock interoperability is claimed.

## AES-GCM, nonce policy, and AAD — NONCE-01 / AAD-01

Use Web Crypto AES-GCM with 256-bit key, 96-bit nonce, and 128-bit tag. For every new encryption invocation, create 12 fresh bytes using `crypto.getRandomValues()`. Never reuse a `(key, nonce)` pair. A nonce is not secret. A single nonce reuse with the same GCM key is a catastrophic protocol failure that can undermine confidentiality and authentication; random collision probability is a separate, nonzero birthday-bound risk.

**Per-DEK epoch cap:** at most `2^20` encryption attempts under one DEK, counting item encryptions and any retry that performs a new AES-GCM encryption. Each attempt first reserves one unit through an atomic, server-authoritative per-vault/per-key-epoch operation, such as a correctly designed compare-and-swap or serializable transaction. It must bind the authenticated owner, vault, and immutable key-epoch identifier; atomically reject at the cap; and assign each accepted reservation a unique monotonically increasing counter value despite concurrent requests. A local counter cannot coordinate devices or reliably survive storage loss/rollback. Reservation bounds invocation count; it does not guarantee nonce uniqueness, because random nonces may collide and malicious clients can bypass checks. An attempt consumes its reservation before nonce generation/encryption; failures and abandoned attempts do not refund it. On failed or uncertain reservation, do not encrypt. An HTTP retry may resend the *identical stored envelope* idempotently; it must not re-encrypt with the old nonce. If it cannot safely resend that exact envelope, reserve again and generate a new nonce.

At `2^20` reservations, reject all new writes under that DEK and require a new DEK epoch. Do not reset counters on reload, sign-out, restore, device change, or backup import. Backend failover/restore must preserve monotonic epoch/counter state; if that state is unknown, fail closed until a separately reviewed epoch transition or rotation. If the server cannot atomically reserve, fail closed for encryption; offline writes are not allowed. Counter storage, atomic operation, failover, and migration require a later authorized database design. A compromised client can ignore client UX, so the server must enforce the reservation ceiling; the counter cannot prevent deliberate same-key nonce reuse.

For uniformly random 96-bit nonces, the approximate pair-collision probability after `2^20` draws is `n(n-1)/2^97`, approximately `2^-57`. The cap reduces but does not eliminate collision risk or other GCM risks. NIST guidance for random IV generation and GCM limits must be rechecked against the current revision at implementation time. [8] [9]

**Rotation condition:** no automatic rotation is specified. At the cap, writes stop until a separately reviewed crash-safe DEK rotation succeeds. Rotate earlier if compromise is suspected or a cryptographic migration requires it. Rotation cannot revoke plaintext/keys already copied. Wrap keys use different keys and fresh wrap nonces; each newly generated wrap is a new encryption under that wrapping key. Never reuse its nonce.

**Canonical 49-byte AAD encoding:** every multi-byte integer is unsigned big-endian. Concatenate exactly:

| Offset | Length | Field / encoding |
|---:|---:|---|
| 0 | 8 | ASCII bytes `SVLT-AAD` (`53 56 4c 54 2d 41 41 44`) |
| 8 | 2 | protocol version, `0x0001` |
| 10 | 2 | envelope format version, `0x0001` |
| 12 | 1 | purpose: item `0x01`; password-DEK-wrap `0x02`; recovery-DEK-wrap `0x03` |
| 13 | 16 | vault UUID bytes in RFC 4122/network byte order |
| 29 | 16 | record UUID bytes; all-zero reserved value for DEK wraps |
| 45 | 4 | record content version; positive for item records, all zero for key wraps |

Total length: 49 bytes. UUID input must be canonical UUID text parsed into its 16 bytes; textual case/hyphens do not enter the AAD. Unknown purpose/version, zero item IDs, nonzero wrap record ID/content version, or malformed UUIDs are rejected. No other fields or extensions are appended under v1.

**AAD vectors** (concatenate displayed hex lines in order):

```text
Protocol bytes: 53564c542d414144
Item v1, vault 000102030405060708090a0b0c0d0e0f,
record 101112131415161718191a1b1c1d1e1f, content version 2:
53564c542d4141440001000101
000102030405060708090a0b0c0d0e0f
101112131415161718191a1b1c1d1e1f
00000002

Password-wrap v1, same vault, reserved record/version zero:
53564c542d4141440001000102
000102030405060708090a0b0c0d0e0f
00000000000000000000000000000000
00000000

Recovery-wrap v1, same vault, reserved record/version zero:
53564c542d4141440001000103
000102030405060708090a0b0c0d0e0f
00000000000000000000000000000000
00000000
```

The purpose byte prevents master-password and recovery envelopes from being substituted. The AAD is authenticated but visible. Mutable titles/domains are excluded; changing any bound ID/version requires a new encryption with fresh nonce and updated content version.

## Encrypted database envelope and flows

Illustrative record envelope, not a migration contract:

```json
{
  "protocol_version": 1,
  "format_version": 1,
  "algorithm": "AES-256-GCM",
  "vault_id": "canonical-uuid",
  "record_id": "canonical-uuid",
  "content_version": 1,
  "nonce": "base64url-12-bytes",
  "ciphertext_and_tag": "base64url-bytes"
}
```

The encrypted payload includes titles, usernames, passwords, notes, and custom fields by default. The server may need owner ID, opaque IDs, revision and timestamps, but record counts, sizes, types, URLs/domains, favorites, and deletion markers leak metadata and require minimization. RLS is required for owner isolation but is not cryptographic confidentiality. Do not place plaintext in search indexes, server actions, logs, or telemetry.

### Master-password change

Unlock locally, keep DEK unchanged, process the new password under PWD-01, generate new salt and PWK, then write a new password wrap with fresh nonce and the same password-wrap purpose AAD. Leave recovery wrap unchanged. Use optimistic concurrency/version checks. A password change alone need not re-encrypt record payloads. Old wraps can remain in backups or historical copies; changing the password does not erase them.

### Recovery and loss

Decode/validate the recovery code entirely in the browser, derive RWK using the specified HKDF context, and authenticate/decrypt the recovery wrap. After successful verification, create a new password wrap locally. The server receives only that ciphertext envelope and public KDF metadata. Both master password and recovery code lost means the vault and backups are unrecoverable by design; account recovery cannot recreate DEK. Recovery-key replacement, old-copy invalidation, and related transitions are deferred to the recovery gate below.

## Device, session, and backup constraints

Keep unlocked material in volatile memory only. A non-extractable `CryptoKey` limits accidental export but does not protect from same-origin malicious JavaScript. Do not persist unlock state across reloads. Account sign-out must lock before invalidating the account session, but does not revoke previously copied keys/plaintext.

**Device revocation boundary:** Supabase session revocation can prevent that session from making future server requests once enforcement takes effect; it does not erase a DEK, ciphertext, or plaintext already copied to an offline or compromised device. Server-side access revocation similarly gates future authorized fetches but cannot recall ciphertext already downloaded. Changing the master password changes the password wrap only; it does not revoke a copied DEK or old wrap. DEK rotation can make newly written records require a new DEK, but cannot erase a previously copied DEK, ciphertext, or plaintext. Device revocation and crash-safe DEK rotation are separate, deferred designs. Future work must define session/device identity, server authorization and revocation propagation, all-device wrap/epoch transitions, concurrent/offline behavior, and recovery/backup handling. Never claim remote revocation erases offline copies.

Backups may contain only versioned ciphertext, nonce/AAD identifiers, KDF metadata, and wrapped DEK envelopes. Backup encoding, import idempotency/conflicts, and anti-rollback are not specified here; they are deferred before backup/restore implementation. No backup may include master password, recovery code, PWK/RWK, raw DEK, or decrypted records.

## Browser application compromise and zero-knowledge limits

A malicious application bundle, XSS, compromised dependency, build pipeline, deploy credential, browser extension, or browser/OS compromise can capture keystrokes, unlock inputs, CryptoKey use, or displayed plaintext. Web Workers, WebAssembly, non-extractable keys, HTTPS, and CSP do not establish that the delivered application is trustworthy. HTTPS authenticates/encrypts transport to the configured origin; it does not prove that the origin's code is benign. CSP is defense-in-depth and cannot prevent all same-origin script compromise. Remote attestation is not part of this browser design: the architecture has no trusted hardware measurement/attestation protocol that proves which JS bundle executed or prevents a compromised origin from lying. [10] [11]

## Decision register

`APPROVED` records the selected architecture default in this proposal; human ratification is still required before Phase 3B. `DEFERRED` decisions are intentionally not forced into the current design.

| ID | Decision | Rationale | Security implications | Status | Phase permitted |
|---|---|---|---|---|---|
| REC-01 | 32-byte CSPRNG recovery secret encoded unpadded RFC 4648 Base32, 32-bit SHA-256 checksum, versioned `SV1` strict format | Retains all 256 bits; simple byte recovery; 2^32 checksum catches ordinary typos more strongly than BIP-39's 8-bit checksum | Checksum detects mistakes, not forgery; user must protect displayed code; no server transmission | APPROVED | Phase 3B after human sign-off and vectors |
| REC-02 | Do not use BIP-39's mnemonic-to-seed PBKDF2 in recovery key derivation | Avoids key-purpose confusion and unrelated KDF | BIP-39 words may be considered only as a representation alternative, not derivation | REJECTED | Not permitted |
| HKDF-01 | HKDF-SHA-256 with raw 32-byte recovery secret as IKM, UTF-8 salt `SecureVault/recovery-wrap/salt/v1`, UTF-8 info `SecureVault/recovery-wrap/v1`, and 32-byte output | Exact, domain-separated recovery-wrap key derivation | Any context change needs a new version; test vectors required before implementation | APPROVED | Phase 3B after derivation vectors and human sign-off |
| NONCE-01 | Random 96-bit GCM nonces; atomic shared per-DEK counter capped at 2^20 attempts; fail closed at cap or counter uncertainty | Bounds random collision exposure, counts failures/re-encrypt retries, coordinates tabs/devices | Approximate collision risk remains; requires server counter metadata; no offline writes; compromised clients can bypass | APPROVED | Phase 3B after reviewed reservation mechanism |
| AAD-01 | Fixed 49-byte big-endian AAD format and purpose codes 1/2/3 as specified | Deterministic parse, no ambiguity, binds IDs/version/purpose | Any format change requires new version; AAD metadata remains visible | APPROVED | Phase 3B after vectors pass |
| KDF-01 | `hash-wasm` Argon2id v1.3 candidate; exact RFC 9106 constrained v1 profile m=65536 KiB, t=3, p=4, 16-byte salt, 32-byte output; official RFC vector | Maintained browser/WASM candidate, explicit profile and no attacker-selected costs | Not independently audited; device feasibility and provenance still require gates | APPROVED | Phase 3B isolated proof and review only |
| PWD-01 | NFC, UTF-8, no trim/case-fold, reject lone surrogates/empty/>1024 bytes; versioned ID | Consistent cross-browser byte representation and preserved whitespace | Unicode implementation/vector drift could block unlock; never change silently | APPROVED | Phase 3B only after cross-browser vectors |
| BACKUP-01 | Backup format, conflicts, idempotency, anti-rollback | Requires separate import/export and freshness design | AEAD does not prevent replay/rollback | DEFERRED | Before backup/restore implementation |
| ROTATE-01 | Crash-safe DEK rotation and interrupted-rotation recovery | Requires transaction/state-machine design and nonce/key epoch handling | Partial rotation can make records unrecoverable | DEFERRED | Before DEK rotation implementation |
| REC-03 | Recovery-key replacement and invalidation of old keys/copies | Old backups can preserve old wraps; invalidation semantics require format/backup policy | Old key may remain useful against copied envelopes | DEFERRED | Before recovery implementation |
| DEV-01 | Device/session revocation semantics and remote access enforcement distinct from DEK rotation | Requires device identity and server authorization design | Cannot erase copied DEKs, ciphertext, or plaintext from offline/compromised devices | DEFERRED | Before trusted-device/revocation implementation |

## Phase gates and remaining security concerns

Phase 3B may prototype only the approved format/KDF/nonce/AAD/password-processing design after human approval. It must pass the corrected recovery vector and parser mutation tests, record an HKDF output independently verified by two implementations, test whether the selected Argon2id library supports the RFC vector's optional secret and associated-data inputs (or independently verify a suitable supported-input official vector), and pass cross-browser KDF tests, dependency/source review, browser network/storage inspection, CSP/XSS review, and security review before application integration. A prototype is not product security validation.

Backup/restore requires BACKUP-01 design approval before implementation. DEK rotation requires ROTATE-01 crash-safe protocol before implementation. Recovery-key replacement requires REC-03 design approval before implementation. Remaining concerns include malicious JavaScript, unknown browser/OS copies of secrets, server metadata leakage, old copied envelopes, and permanent loss if both unlock methods disappear.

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
[10]: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html "OWASP Cross Site Scripting Prevention Cheat Sheet"
[11]: https://owasp.org/projects/top-10-client-side-security-risks "OWASP Top 10 Client-Side Security Risks"
