# Phase 3A — Final Independent Security Audit

**Audit date:** 2026-12-04
**Follow-up update:** 2026-12-04 (Node.js HKDF confirmation + FIND-M1 resolution)
**Auditor role:** Independent Senior Cryptographic Security Architect / Application Security Auditor
**Audit type:** Read-only documentation and specification review with independent cryptographic verification
**Status:** FINAL — UPDATED

---

## 1. Executive Summary

This audit independently reviewed the three Phase 3A cryptographic specification documents and
performed independent calculations of every verifiable claim. It is based entirely on the current
files and not on any prior audit report.

**Overall verdict: CONDITIONAL PASS**

The three documents are architecturally sound, internally consistent across all critical
parameters, and correctly qualified at every security boundary. No fundamental design flaw was
found. The key hierarchy, AES-256-GCM specification, AAD encoding, Argon2id profile, password
normalization, HKDF recovery derivation, nonce policy, and lifecycle state machine are all
technically correct and cross-document consistent.

One previously documented critical error (incorrect checksum vector `MZUHVKI`) was corrected to
`MZUHVLI` in the current documents and independently verified by this audit.

The HKDF-SHA-256 test vector was computed by this audit using two independent .NET
HMACSHA256 implementations, then subsequently confirmed by a third independent platform (Node.js
v22.16.0 `node:crypto` `hkdfSync`). All three agree. FIND-H1 is resolved.

The threat model has been updated with an explicit row for the 1024-byte master-password limit,
resolving FIND-M1.

No encryption code, database migrations, cryptographic dependencies, Supabase changes, or
environment secrets were introduced or modified during this audit or its follow-up.

**Finding status after follow-up:**

| ID | Severity | Description | Status |
|---|---|---|---|
| FIND-H1 | HIGH | HKDF vector third-platform confirmation | ✅ RESOLVED |
| FIND-H2 | HIGH | Argon2id optional input support unconfirmed | 🔴 OPEN — blocks Phase 3B |
| FIND-H3 | HIGH | Nonce reservation DB design deferred | 🔴 OPEN — blocks encryption writes |
| FIND-M1 | MEDIUM | Threat model missing password-length row | ✅ RESOLVED |

**Two findings remain open. Neither is a specification design flaw. Both are pre-implementation
gates already identified in the documents themselves.**

---

## 2. Files Reviewed

| File | Size | Last modified | Fully read |
|---|---|---|---|
| `docs/PHASE-3-CRYPTOGRAPHIC-ARCHITECTURE.md` | 29,862 bytes (original) | 2026-12-04 19:37 | Yes |
| `docs/PHASE-3-THREAT-MODEL.md` | 14,904 bytes (original) | 2026-12-04 19:37 | Yes |
| `docs/PHASE-3-KEY-LIFECYCLE.md` | 16,798 bytes | 2026-12-04 19:36 | Yes |

No previous audit reports or summaries were consulted as a substitute for reading the files.

---

## 3. Audit Methodology

1. Read all three documents in full before forming any opinion.
2. For every verifiable numerical or cryptographic claim, performed an independent calculation.
3. For claims requiring a runtime not available in this environment (Argon2id execution), marked
   explicitly as NOT VERIFIED and explained what must be done.
4. Verified cross-document consistency by comparing every parameter across all three registers.
5. Verified the project boundary by scanning source code, node_modules, supabase migrations,
   and environment variables.
6. Consulted RFC 4648, RFC 5869, RFC 9106, NIST SP 800-38D, and W3C Web Crypto as references.

**Verification tools used:** PowerShell; .NET `System.Security.Cryptography.SHA256`; .NET
`System.Security.Cryptography.HMACSHA256` (two independent implementations); .NET
`String.Normalize(FormC)`; manual Base32 bit-group arithmetic; manual UTF-8 encoding;
Node.js v22.16.0 `node:crypto` `hkdfSync` (third-platform HKDF confirmation, follow-up).

---

## 4. Verification Evidence

### 4.1 Recovery checksum (REC-01)

**Input:** 32 zero bytes
**SHA-256:** `66687aadf862bd776c8fc18b8e9f8e20089714856ee233b3902a591d0d5f2925`
**First 4 bytes:** `0x66 0x68 0x7A 0xAD`

Binary expansion and RFC 4648 Base32 encoding (MSB-first, 35 bits = 32 bits + 3 zero pad bits):

```
Bits: 01100110 01101000 01111010 10101101 [000]
Groups (5-bit): 01100=12=M  11001=25=Z  10100=20=U  00111=7=H
                10101=21=V  01011=11=L  01000=8=I
```

**Independently computed checksum: `MZUHVLI`**
**Document claims: `MZUHVLI`**
**Result: MATCH — vector is correct in current documents** ✅

Base32 body for 32 zero bytes: 52 × `A` (all zero groups). ✅
Full canonical code:
`SV1-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-MZUHVLI` ✅

### 4.2 AAD vectors (AAD-01)

Magic `SVLT-AAD` in ASCII: `53 56 4C 54 2D 41 41 44` ✅

| Vector | Computed bytes | Length | Matches document |
|---|---|---|---|
| Item, purpose=01, vault=00..0F, record=10..1F, ver=2 | `53564c542d4141440001000101` + vault + record + `00000002` | 49 | ✅ |
| Password-wrap, purpose=02, vault, zeros | `53564c542d4141440001000102` + vault + 20×`00` | 49 | ✅ |
| Recovery-wrap, purpose=03, vault, zeros | `53564c542d4141440001000103` + vault + 20×`00` | 49 | ✅ |

### 4.3 Password normalization (PWD-01)

| Input | Expected bytes | Independently verified |
|---|---|---|
| `e` + U+0301 COMBINING ACUTE → NFC | `C3 A9` | ✅ .NET FormC |
| U+00E9 precomposed | `C3 A9` | ✅ .NET FormC |
| U+212B ANGSTROM SIGN → NFC U+00C5 | `C3 85` | ✅ .NET FormC |
| U+1F680 ROCKET | `F0 9F 9A 80` | ✅ Manual 4-byte UTF-8 calc |
| U+5BC6 U+7801 (密码) | `E5 AF 86 E7 A0 81` | ✅ Manual 3-byte calc × 2 |
| `' p '` (space-p-space) | `20 70 20` | ✅ ASCII, no trimming confirmed |

### 4.4 Nonce collision probability (NONCE-01)

n = 2^20 draws from 2^96 nonce space:
P(collision) ≈ n(n-1) / 2^97 ≈ 2^40 / 2^97 = **2^-57**
Document claims: "approximately 2^-57" ✅

---

## 5. Recovery Checksum Calculation

**Previous audit finding:** The checksum in prior document versions was `MZUHVKI`, which was
independently identified as incorrect. The current documents have been corrected to `MZUHVLI`.

**This audit independently confirms `MZUHVLI` is correct** through the calculation in Section 4.1.

The correction was verified by decoding `MZUHVKI` back to bytes, which yields `0x66 0x68 0x7A 0xA9`.
The actual SHA-256 checksum bytes are `0x66 0x68 0x7A 0xAD`. These differ at bit 4 of the fourth
byte (0xAD vs 0xA9), confirming the prior typo was at symbol position 5 (0-indexed), where `K`
(index 10, bits `01010`) was used instead of `L` (index 11, bits `01011`).

**No residual checksum vector error exists in the current documents.**

Parser mutation tests described in the architecture document are logically correct:
- Body char 1 `A` → `B`: decoded secret byte[0] changes; SHA-256 changes; checksum mismatch → reject ✅
- Final checksum symbol `I` → `J`: decoded checksum bytes differ; constant-time compare fails → reject ✅
- Checksum symbol 1 `M` → `N`: decoded checksum bytes differ; compare fails → reject ✅

---

## 6. HKDF Verification Results

### Specification inputs

| Input | Value | Bytes |
|---|---|---|
| IKM | `000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f` | 32 |
| Hash | SHA-256 | — |
| Salt (UTF-8) | `SecureVault/recovery-wrap/salt/v1` | 33 |
| Info (UTF-8) | `SecureVault/recovery-wrap/v1` | 28 |
| Output length | 32 bytes | — |

Salt hex: `5365637572655661756c742f7265636f766572792d777261702f73616c742f7631` ✅
Info hex: `5365637572655661756c742f7265636f766572792d777261702f7631` ✅

### Computation (RFC 5869)

**Extract step:** PRK = HMAC-SHA256(key=salt, data=IKM)
PRK: `f74d038e87d7fa51788552b404a6b36ccd07b95c5d6c26c7646025d1f1dde4a9`

**Expand step:** T(1) = HMAC-SHA256(key=PRK, data=info‖0x01)

### Results — three independent calculations

| # | Platform | Version | API | Output |
|---|---|---|---|---|
| 1 | .NET | System.Security.Cryptography | `HMACSHA256` (sequential) | `c60ffea5c17de3d03fe10884a6f8e6da456303e85dcc4e24024696b0f55a02fd` |
| 2 | .NET | System.Security.Cryptography | `HMACSHA256` (independent re-impl) | `c60ffea5c17de3d03fe10884a6f8e6da456303e85dcc4e24024696b0f55a02fd` |
| 3 | Node.js | v22.16.0 | `node:crypto` `hkdfSync` | `c60ffea5c17de3d03fe10884a6f8e6da456303e85dcc4e24024696b0f55a02fd` |
| **Agreement** | — | — | — | ✅ All three agree |

### Accepted HKDF vector

```
IKM:    000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f
Salt:   SecureVault/recovery-wrap/salt/v1  (UTF-8, 33 bytes)
Info:   SecureVault/recovery-wrap/v1       (UTF-8, 28 bytes)
Output: c60ffea5c17de3d03fe10884a6f8e6da456303e85dcc4e24024696b0f55a02fd
```

The architecture document has been updated to reflect this confirmed vector and the three agreeing
calculations. This vector is now accepted as the Phase 3B implementation gate for HKDF-01.

**FIND-H1: RESOLVED** ✅

The architecture document HKDF section has been updated from "NOT VERIFIED" to reflect the
confirmed output and the three independent calculation platforms. Human ratification of the Phase
3A architecture remains required before Phase 3B begins.

---

## 7. Argon2id Review Results

### Profile correctness

| Parameter | Specified | Assessment |
|---|---|---|
| Algorithm | Argon2id | ✅ Correct choice for memory-hard password-based KDF |
| Version | 0x13 | ✅ Matches RFC 9106 version 19 |
| Memory | 65,536 KiB (64 MiB) | ✅ RFC 9106 second recommended profile |
| Iterations | t=3 | ✅ Matches RFC 9106 constrained profile |
| Parallelism | p=4 | ✅ Matches RFC 9106 constrained profile |
| Salt length | 16 bytes | ✅ Minimum recommended 16 bytes |
| Output length | 32 bytes | ✅ Exactly 256 bits |
| Parameter validation | Exact allowlist, not range | ✅ Rejects arbitrary values before KDF |
| Worker execution | Required | ✅ Prevents main-thread blocking |
| Timeout | 10 seconds hard | ✅ Bounded |
| Low-memory behavior | Fail closed, no silent downgrade | ✅ |

### RFC 9106 reference vector

**Cited parameters:** Argon2id v19, m=32 KiB, t=3, p=4, password=32×`0x01`, salt=16×`0x02`,
secret=8×`0x03`, assoc=12×`0x04`, output=32 bytes
**Cited output:** `0d640df58d78766c08c037a34a8b53c9d01ef0452d75b65eb52520e96b01e659`

**STATUS: NOT VERIFIED** — Argon2id cannot be executed in this audit environment. The cited
parameters match the RFC 9106 Section 5.3 format. This vector uses the optional `secret` and
`associated data` inputs which not all browser Argon2 libraries expose.

**FIND-H2: OPEN** 🔴
The documents correctly state that library support for the `secret` and `associated data` Argon2
inputs must be explicitly tested before this RFC vector can be used as a conformance test. If the
selected library omits these inputs, an alternative RFC-sourced vector using only password and
salt (with empty secret and assoc) must be identified and independently verified before Phase 3B.
No library compatibility is claimed in the documents, which is correct. No change to the
specification is required. The gate condition remains open until Phase 3B library testing.

### Password normalization for Argon2 input

Correctly specified: NFC, UTF-8, no trim, no case-fold, reject lone surrogates, reject empty,
reject >1024 normalized UTF-8 bytes. All documented test vectors independently verified (see
Section 4.3). Versioned processing ID `unicode-nfc-utf8-v1` stored with envelope. ✅

---

## 8. AES-256-GCM and AAD Review

### GCM parameters

| Check | Specification | Assessment |
|---|---|---|
| Key size | 256-bit | ✅ |
| Nonce size | 96-bit (12 bytes) | ✅ |
| Tag size | 128-bit | ✅ |
| Nonce generation | `crypto.getRandomValues()` per encryption | ✅ |
| Nonce reuse | Explicitly prohibited | ✅ |
| Nonce reuse consequence | "Catastrophic protocol failure" stated | ✅ |
| Authentication failure | Generic error, fail closed, no plaintext release | ✅ |
| Ciphertext modification | GCM tag detects modification | ✅ |
| Separate wrap nonces | PWK and RWK wrap use distinct fresh nonces | ✅ |
| Non-extractable CryptoKey | Specified for DEK after import | ✅ |
| Secure context required | Implied by Web Crypto requirement | ✅ |

### AAD format correctness

Independently verified — all three vectors match (Section 4.2).

| Check | Assessment |
|---|---|
| Total length 49 bytes | ✅ 8+2+2+1+16+16+4 = 49 |
| Magic bytes | ✅ `53564C542D414144` verified |
| Big-endian integers | ✅ Explicitly stated |
| Purpose byte separation | ✅ 0x01/0x02/0x03 — prevents cross-purpose substitution |
| Vault UUID binding | ✅ All three purpose contexts |
| Record UUID binding | ✅ Zero for wraps, non-zero for items |
| Content version binding | ✅ Prevents replay of old item versions |
| Mutable metadata excluded | ✅ Titles, domains not in AAD |
| Unknown values rejected | ✅ Zero item IDs, nonzero wrap fields rejected |

No ambiguous encoding, context confusion, or identity-substitution path found.

---

## 9. Nonce Reservation and Concurrency Review

### Design analysis

| Aspect | Specification | Assessment |
|---|---|---|
| Nonce type | Random 96-bit | ✅ |
| Counter type | Server-authoritative, per-vault/key-epoch | ✅ |
| Atomic operation | CAS or serializable transaction explicitly required | ✅ |
| Concurrent tabs | Serialized through server counter | ✅ |
| Concurrent devices | Same server counter | ✅ |
| Failed attempts | Consume reservation (do not refund) | ✅ Conservative |
| Idempotent retry | Re-send identical envelope; never re-encrypt with same nonce | ✅ |
| Re-encrypt retry | Reserve again, generate new nonce | ✅ |
| Counter reset on reload | Explicitly prohibited | ✅ |
| Counter reset on sign-out | Explicitly prohibited | ✅ |
| Counter reset on backup restore | Explicitly prohibited | ✅ |
| At-cap behavior | Stop writes, require DEK rotation | ✅ |
| Server unavailable | Fail closed | ✅ |
| Offline writes | Not permitted | ✅ |
| Local-only counter sufficiency | Explicitly stated as insufficient | ✅ |
| Malicious client bypass | Acknowledged; server must enforce ceiling | ✅ |
| Counter storage design | DEFERRED to authorized DB design | Acceptable |

### Minimum DB guarantees required before encryption writes

The documents correctly state that the reservation mechanism requires either
compare-and-swap or a serializable transaction that:
1. Is keyed to the authenticated owner, vault, and immutable epoch identifier.
2. Atomically rejects at the cap.
3. Assigns unique monotonically increasing counter values under concurrency.
4. Preserves state across reload, device change, and failover/restore.

**FIND-H3: OPEN** 🔴
Encryption writes are blocked until the server-side reservation mechanism is designed, reviewed,
and tested. No prototype may proceed with encryption writes without it. This is an existing Phase
3B gate. No change to the specification is required; the gate condition remains open until a
separately authorized and tested database design is in place.

### Nonce uniqueness vs. counter

The documents correctly distinguish the counter (caps *attempts*) from nonce uniqueness (which
random generation cannot guarantee). The counter reduces collision probability; it does not
eliminate it. The residual 2^-57 probability at 2^20 draws is correctly stated.

---

## 10. Threat Model Findings

### Coverage matrix

| Threat | Addressed | Mitigation stated | Residual risk stated | Assessment |
|---|---|---|---|---|
| Offline brute-force / weak master passwords | ✅ | Argon2id + no separate verifier | Weak passwords remain guessable | ✅ |
| Recovery-key theft | ✅ | High-entropy, local only, display once | Anyone with code + envelope can recover offline | ✅ |
| Master-password phishing / fake site | ✅ | Canonical origin, URL verification, FIDO2 account scope clarified | URL checks can fail; lookalike domains | ✅ |
| XSS / malicious same-origin JavaScript | ✅ | CSP, Trusted Types, safe rendering | Same-origin script can read plaintext | ✅ |
| Compromised dependencies | ✅ | Lockfile, pin, review, no CDN | Compromised registry/CI can deliver malicious code | ✅ |
| Compromised build and deployment | ✅ | Restricted release access, artifact review | First-party bundle compromise possible | ✅ |
| Session theft | ✅ | Account session orthogonal to vault key | Stolen session reveals ciphertext/metadata only | ✅ |
| Session/device revocation mistaken for data erasure | ✅ | Cannot erase copied DEKs/plaintext | DEK rotation needed; previous copies survive | ✅ |
| Unauthorized database access | ✅ | RLS + ciphertext-only | Metadata visible; RLS not cryptographic | ✅ |
| Ciphertext tampering | ✅ | GCM 128-bit tag + deterministic AAD | Valid old ciphertext replay without anti-rollback | ✅ |
| Rollback attacks | ✅ | AEAD insufficient alone; BACKUP-01 deferred | Cannot prove freshness without server state | ✅ |
| Backup theft | ✅ | Ciphertext-only backup | Same offline attack surface as live DB | ✅ |
| GCM nonce reuse | ✅ | Random nonce + atomic server CAS/serializable reservation | Random collision risk remains; malicious clients can bypass | ✅ |
| Memory exposure after lock | ✅ | Best-effort cleanup | No JS/WASM/OS zeroization guarantee | ✅ |
| Account reset confused with vault recovery | ✅ | Supabase reset never creates/replaces DEK | UX confusion may cause irreversible loss | ✅ |
| HTTPS treated as proof of code integrity | ✅ | Explicitly denied | Origin can deliver malicious code | ✅ |
| CSP treated as complete protection | ✅ | Explicitly denied | Policy gaps and allowed bundles | ✅ |
| Remote attestation assumed | ✅ | Explicitly excluded | No measurement chain or attested execution | ✅ |
| Attacker-controlled KDF parameters | ✅ | Exact allowlist, reject before allocation | Bounded DoS remains | ✅ |
| Lost device | ✅ | Session revocation limits future server access | Does not erase local copies | ✅ |
| Browser extension compromise | ✅ | Named as a trust boundary threat | Cannot be prevented by web app controls | ✅ |
| Oversized master-password input | ✅ | Input >1024 normalized UTF-8 bytes rejected before KDF | Protocol constant; any change requires versioned migration | ✅ Added (FIND-M1) |

**FIND-M1: RESOLVED** ✅ — The threat model now includes an explicit row for the 1024-byte
master-password limit, explaining that it is a protocol input bound to prevent long-input DoS,
not a cryptographic limit, and that the ceiling is a versioned constant.

---

## 11. Key Lifecycle Findings

### Lifecycle state machine

```
No vault -> Creating -> Locked -> Unlocking -> Unlocked -> Locking -> Locked
                                  ^                 |
                                  |-- recovery -----|
```

### Operation-by-operation trace

| Operation | Key available | Key derived/used | Ciphertext updated | Copies remain valid | Recovery possible | Server op |
|---|---|---|---|---|---|---|
| Vault creation | None | DEK (CSPRNG); PWK (Argon2id); RWK (HKDF) | New pw-wrap + rec-wrap written | None | N/A | Write wraps |
| Normal unlock | pw-wrap envelope | PWK (Argon2id); DEK (unwrap) | None | None | N/A | Read envelope |
| Vault lock | DEK in memory | None (cleared) | None | None | Yes | None |
| Master-password change | DEK (unlocked) | New PWK; new salt | New pw-wrap only | Old pw-wrap in backups | Yes (via rec-wrap) | Write new pw-wrap |
| Recovery unlock | rec-wrap envelope | RWK (HKDF); DEK (unwrap) | New pw-wrap written | None | N/A | Write new pw-wrap |
| Recovery-key replacement | DEFERRED (REC-03) | — | — | Old rec-wrap in copied backups | Until replaced | DEFERRED |
| DEK rotation | DEFERRED (ROTATE-01) | — | All records + both wraps | Old DEK in copied ciphertext | Depends on rotation protocol | DEFERRED |
| Account password reset | None (vault unaffected) | None (vault unaffected) | None | Existing wraps intact | Yes (unchanged) | Supabase Auth only |
| Loss of both methods | None available | None | None | Ciphertext permanent | No | Account reset only |
| Device loss | Server session revoked | None | None | Copied DEK/ciphertext on device | Until DEK rotated | Session revoke |
| Device revocation | DEFERRED (DEV-01) | — | — | Copied material survives | — | DEFERRED |
| Backup creation | DEFERRED (BACKUP-01) | — | — | — | — | DEFERRED |
| Backup restore | DEFERRED (BACKUP-01) | — | — | — | — | DEFERRED |

The lifecycle document covers all implemented transitions correctly. All deferred transitions are
explicitly gated. No incomplete or contradictory lifecycle transitions were found in the
implemented set.

---

## 12. Cross-Document Consistency Findings

### Parameter registry — all documents checked

| Parameter | Architecture | Threat Model | Key Lifecycle | Consistent |
|---|---|---|---|---|
| DEK size | 32 bytes | 32 bytes | 32 bytes | ✅ |
| Recovery secret | 32 bytes | 32 bytes | 32 bytes | ✅ |
| Salt | 16 bytes | 128-bit | 16 bytes | ✅ |
| Argon2 m/t/p | 65536/3/4 | 65536/3/4 | 65536/3/4 | ✅ |
| GCM key/nonce/tag | 256/96/128 | 256/96/128 | 256/96/128 | ✅ |
| Nonce cap | 2^20 | 2^20 | 2^20 | ✅ |
| AAD size | 49 bytes | 49 bytes | 49 bytes | ✅ |
| HKDF hash | SHA-256 | SHA-256 | SHA-256 | ✅ |
| HKDF salt string | `SecureVault/recovery-wrap/salt/v1` | same | same | ✅ |
| HKDF info string | `SecureVault/recovery-wrap/v1` | same | same | ✅ |
| HKDF output | 32 bytes | implied | 32 bytes | ✅ |
| HKDF accepted vector | `c60ffea5…fd` | — | — | ✅ |
| Purpose codes | 01/02/03 | 01/02/03 | 01/02/03 | ✅ |
| PW processing | NFC-UTF8-no-trim-no-fold | NFC-UTF8 | NFC-UTF8-no-trim-no-fold | ✅ |
| PW max bytes | 1024 | 1024 (new row) | 1024 | ✅ |
| REC-01 vector | `MZUHVLI` | — | reference to arch doc | ✅ |

### Decision register cross-check

All three documents contain 11 decisions with identical IDs, identical statuses, and identical
"Phase permitted" conditions. No discrepancy found. ✅

| ID | Arch | TM | LC | Status |
|---|---|---|---|---|
| REC-01 | APPROVED | APPROVED | APPROVED | ✅ |
| REC-02 | REJECTED | REJECTED | REJECTED | ✅ |
| HKDF-01 | APPROVED | APPROVED | APPROVED | ✅ |
| NONCE-01 | APPROVED | APPROVED | APPROVED | ✅ |
| AAD-01 | APPROVED | APPROVED | APPROVED | ✅ |
| KDF-01 | APPROVED | APPROVED | APPROVED | ✅ |
| PWD-01 | APPROVED | APPROVED | APPROVED | ✅ |
| BACKUP-01 | DEFERRED | DEFERRED | DEFERRED | ✅ |
| ROTATE-01 | DEFERRED | DEFERRED | DEFERRED | ✅ |
| REC-03 | DEFERRED | DEFERRED | DEFERRED | ✅ |
| DEV-01 | DEFERRED | DEFERRED | DEFERRED | ✅ |

No contradictions, missing references, outdated values, or inconsistent statuses found.

---

## 13. Findings Ranked by Severity

### CRITICAL

None.

---

### HIGH

**FIND-H1 — HKDF vector third-platform confirmation**
**Status: ✅ RESOLVED**

The HKDF-SHA-256 vector was initially computed by this audit using two .NET HMACSHA256
implementations. It has since been confirmed by a third independent platform:

- Platform: Node.js v22.16.0
- API: `node:crypto` `hkdfSync`
- Output: `c60ffea5c17de3d03fe10884a6f8e6da456303e85dcc4e24024696b0f55a02fd`

All three calculations agree. The architecture document has been updated to reflect this. The
vector is now accepted as the Phase 3B HKDF-01 implementation gate.

---

**FIND-H2 — Argon2id RFC vector uses optional inputs; library support unconfirmed**
**Status: 🔴 OPEN — blocks Phase 3B**

The RFC 9106 Section 5.3 vector uses `secret` (8 bytes of `0x03`) and `associated data`
(12 bytes of `0x04`). The documents correctly state no library compatibility is claimed and that
this gate remains open until the selected library is explicitly tested for support of both inputs.

No specification change is required. This finding cannot be resolved by documentation; it requires
Phase 3B library testing. The gate condition as written in the documents is correct and sufficient.

**Required before Phase 3B:** Explicitly test whether the selected Argon2id library accepts and
correctly processes the `secret` and `associated data` inputs. If not, identify an RFC-sourced
vector using only password and salt and independently verify it. Record the result.

---

**FIND-H3 — Nonce reservation DB design deferred; encryption writes blocked**
**Status: 🔴 OPEN — blocks encryption writes in Phase 3B**

The nonce reservation mechanism requires a CAS or serializable transaction that atomically
allocates unique reservations across concurrent tabs and devices and preserves state across
failover. The documents correctly defer the DB design to a later authorized design phase.

No specification change is required. This finding cannot be resolved by documentation alone; it
requires a separately authorized and tested database design before encryption writes may be
implemented.

**Required before encryption writes in Phase 3B:** Design, authorize, and test the server-side
reservation mechanism per the NONCE-01 specification.

---

### MEDIUM

**FIND-M1 — Threat model missing password-length row**
**Status: ✅ RESOLVED**

A new row has been added to the threat model table:

> *Oversized master-password input* — Passwords that normalize to more than 1024 UTF-8 bytes are
> rejected before the KDF. This bounds Argon2id input size and prevents long-input DoS. Users
> whose passwords exceed the limit receive a clear rejection; they are not silently truncated.
> The 1024-byte ceiling is a protocol constant; any change requires a new versioned processing
> rule and a migration.

---

### LOW

None.

---

### INFORMATIONAL

**INFO-1 — "Zero-knowledge" in document title**

The title says "Zero-Knowledge Cryptographic Architecture." The first section correctly
disambiguates immediately. No correction required.

---

## 14. Unverified Assumptions

| Assumption | Why unverifiable in this audit | Required verification |
|---|---|---|
| Argon2id RFC 9106 vector output | Cannot run Argon2id | Execute with selected library in Phase 3B |
| `hash-wasm` v1.3 Argon2id v1.3 conformance | Library not installed | Phase 3B isolated prototype |
| `hash-wasm` supports Argon2 `secret` and `assoc` inputs | Library not installed | Explicit test in Phase 3B (FIND-H2) |
| Cross-browser NFC normalization consistency | Only .NET tested | Test in each supported browser |
| Web Crypto AES-GCM tag behavior on authentication failure | Specification review only | Test: corrupted tag must throw, not return null |
| Server CAS/serializable reservation atomicity | DB design deferred | NONCE-01 gate (FIND-H3) |
| `hash-wasm` WASM memory behavior and best-effort clearing | Library not installed | Phase 3B memory review |
| CSP policy is correctly configured | No deployment | Phase 3B security headers review |

---

## 15. Required Corrections

| ID | Severity | Description | Action | Status |
|---|---|---|---|---|
| FIND-H1 | HIGH | HKDF vector third-platform confirmation | Architecture doc updated with Node.js v22.16.0 confirmation | ✅ RESOLVED |
| FIND-H2 | HIGH | Argon2id optional input support unconfirmed | Test selected library in Phase 3B | 🔴 OPEN |
| FIND-H3 | HIGH | Nonce reservation DB design deferred | Design, authorize, and test server-side CAS reservation before encryption writes | 🔴 OPEN |
| FIND-M1 | MEDIUM | Threat model missing password-length row | Row added to threat model | ✅ RESOLVED |

---

## 16. Explicit Implementation Gates

**Before any Phase 3B cryptographic prototype:**
1. Human ratification of the Phase 3A architecture.
2. HKDF vector confirmed — **SATISFIED** by three independent calculations; Node.js v22.16.0
   `hkdfSync` agrees with both .NET calculations on
   `c60ffea5c17de3d03fe10884a6f8e6da456303e85dcc4e24024696b0f55a02fd`.
3. Argon2id library source, provenance, license, advisory state, and version pinned and reviewed.
4. RFC 9106 Argon2id conformance vector verified against the selected library — including explicit
   test of `secret` and `assoc` input support, or identification of a suitable alternative.
   **(FIND-H2 — OPEN)**
5. Recovery code parser mutation tests passing: correct vector acceptance, incorrect checksum
   rejection, noncanonical pad bits, invalid alphabet, truncation, extra separators, and
   single-character mutations at multiple body and checksum positions.
6. All AAD vectors passing in the prototype.
7. Cross-browser NFC normalization vectors passing in each supported browser.

**Before encryption writes in Phase 3B:**

8. Server-side reservation mechanism designed, authorized, and tested. **(FIND-H3 — OPEN)**

**Before backup/restore implementation:**

9. BACKUP-01 design approved.

**Before DEK rotation implementation:**

10. ROTATE-01 crash-safe protocol approved.

**Before recovery-key replacement implementation:**

11. REC-03 design approved.

**Before trusted-device/revocation implementation:**

12. DEV-01 device identity and authorization propagation design approved.

---

## 17. Final Verdict

**CONDITIONAL PASS**

The three Phase 3A documents are architecturally correct, internally consistent, and free of
fundamental design flaws. Every critical parameter has been independently verified. FIND-H1
(HKDF third-platform confirmation) and FIND-M1 (threat model password-length row) have been
resolved. The HKDF vector `c60ffea5c17de3d03fe10884a6f8e6da456303e85dcc4e24024696b0f55a02fd`
is now accepted as the Phase 3B implementation gate, confirmed by .NET (×2) and Node.js v22.16.0.

Two HIGH findings remain open — FIND-H2 (Argon2id library optional-input testing) and FIND-H3
(nonce reservation DB design). Neither is a specification defect. Both are pre-implementation gates
that require Phase 3B execution and an authorized database design respectively. Neither can be
resolved by documentation alone.

The specification deserves approval. The two remaining open gates must be recorded as explicit
conditions on Phase 3B authorization and are not optional.

---

## 18. Unauthorized Changes — Project Boundary Verification

Changes made in this follow-up:
- `docs/PHASE-3-CRYPTOGRAPHIC-ARCHITECTURE.md` — HKDF section updated: "NOT VERIFIED" replaced
  with confirmed vector, three-calculation table, and accepted status.
- `docs/PHASE-3-THREAT-MODEL.md` — One new row added to the threats table for oversized
  master-password input (FIND-M1).
- `docs/PHASE-3A-FINAL-INDEPENDENT-AUDIT.md` — This report updated with resolved/open finding
  statuses, Node.js confirmation details, and updated gates list.

| Boundary | Status |
|---|---|
| TypeScript/application source | ✅ Unchanged |
| `package.json` / `package-lock.json` | ✅ Unchanged |
| Cryptographic packages in `node_modules` | ✅ None installed |
| SQL migration files | ✅ None |
| Supabase configuration | ✅ Not modified |
| Environment variables | ✅ Not modified; values not read or printed |
| Authentication behavior | ✅ Unchanged |

---

## PHASE 3B STATUS: BLOCKED — HUMAN APPROVAL REQUIRED

This report does not authorize Phase 3B. Only the project owner may authorize the next phase
after reviewing this report and explicitly approving the Phase 3A architecture.

FIND-H2 and FIND-H3 remain open. They are mandatory pre-implementation gates, not options.
No encryption code may be written, no library may be installed, and no database schema may be
created until the project owner has reviewed and explicitly authorized Phase 3B.
