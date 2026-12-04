# Phase 3B — Browser Argon2id Library Evaluation

**Evaluation date:** 2026-12-04
**Scope:** Source/documentation evaluation only; no candidate was installed or executed. No application code, dependencies, manifests, database objects, Supabase settings, or environment values were changed.
**Decision:** **NO-GO for cryptographic implementation/integration at this time.** A candidate suitable for an isolated conformance prototype is identifiable, but RFC execution, browser performance, supply-chain verification, and the Phase 3A human approval gate remain outstanding. This report does not authorize Phase 3B implementation.

## Executive summary

The Phase 3A architecture makes `hash-wasm` Argon2id v1.3 the selected candidate and requires fixed KDF profile `m=65536 KiB, t=3, p=4, salt=16 bytes, output=32 bytes`, strict parameter allowlisting, Worker execution, low-memory fail-closed behavior, and validation against RFC 9106. Its conformance vector specifically uses both Argon2 optional inputs: `secret` and associated data (`ad`). The architecture and audit explicitly say not to omit either input and claim the full vector passed.

Upstream source inspection confirms `hash-wasm` exposes an optional `secret`, but not an associated-data option: its Argon2 implementation hashes the associated-data length as zero. Therefore the Phase 3A full RFC vector cannot be supplied through its current public API. **This is a source-inspection compatibility failure for that vector**, not an executed cryptographic failure. A separate official RFC vector with empty optional inputs may be usable, but has not been selected or independently verified here. `hash-wasm` remains a possible candidate only if its implementation independently passes an appropriate official vector and other gates.

The OpenPGP.js `argon2id` package’s TypeScript type includes both `ad?: Uint8Array` and `secret?: Uint8Array`, and its implementation consumes those inputs, but exact published-source review reveals unresolved memory-clearing concerns. `blockMemory` begins at `offset` and contains the Argon2 memory matrix, while `allocatedMemory` is only a view of bytes `[0, offset)`; therefore `allocatedMemory.fill(0)` does **not** clear the matrix. `memory.grow(0)` does not shrink, clear, or deallocate the Wasm memory; according to WebAssembly API documentation it detaches old JS buffer views even at delta zero, while the memory instance remains the same size. The implementation also contains `// todo clear secret?` in JavaScript-side initial-hash handling. Further, its source rejects passwords shorter than 8 bytes, whereas SecureVault PWD-01 permits any non-empty normalized UTF-8 password. Product-policy compatibility needs an explicit human decision; the Phase 3A rule is not changed here. The RFC result and actual memory residue were **not runtime-tested**. The package remains only a candidate for further investigation, not a product recommendation.

`libsodium.js` has a broad, established browser/WASM ecosystem and supports Argon2id through its high-level password-hashing API, but the documented `crypto_pwhash` signature has no secret or associated-data parameters. Its standard build excludes password hashing; those functions are in the larger `sumo` distribution. It does not meet the full RFC-vector input surface via this API.

No candidate’s full RFC vector was run. No latency, peak-memory, UI responsiveness, Worker behavior, browser compatibility, or low-memory test was run. No package was installed and no SecureVault dependency tree was altered. The previous audit’s HKDF output and three-platform claims are cited as prior project-document evidence only; they were not re-executed in this evaluation and do not validate Argon2id.

## Evaluation baseline and unchanged Phase 3A requirements

The following are acceptance criteria, not decisions changed by this report:

- Client-side Argon2id; distinct per-vault random 16-byte salt; 32-byte output; versioned/public KDF metadata; v1 exact profile `m=65536 KiB, t=3, p=4`, Argon2 version `0x13`; strict rejection of any unexpected profile or attacker-controlled cost before allocation.
- Run Argon2id in a Worker; one KDF per unlock context; fail closed on timeout, Worker failure, or insufficient resources; do not silently downgrade the KDF profile. Phase 3A targets p95 <=3 seconds on the declared minimum device and a 10-second hard timeout, but these are unmeasured targets.
- Never persist master password, plaintext DEK, or usable derived key in local/session storage, IndexedDB, caches, URL, logs, telemetry, or server-rendered props. Clear owned temporary buffers best-effort while acknowledging that JavaScript/WASM/GC cannot guarantee erasure.
- No custom cryptography and no premature zero-knowledge claim. A compromised same-origin application bundle, XSS, dependency, build pipeline, browser extension, or device can capture secrets or invoke cryptographic operations.
- FIND-H3 remains separate: atomic authoritative server-side nonce reservation is still required before encryption writes. This evaluation neither designs nor resolves it.

The project sources establishing these criteria are [Phase 3A Cryptographic Architecture](PHASE-3-CRYPTOGRAPHIC-ARCHITECTURE.md#argon2id-selection-and-calibration--kdf-01) (especially sections KDF-01 and decision register KDF-01), [Threat Model](PHASE-3-THREAT-MODEL.md#threats-controls-and-residual-risks), [Key Lifecycle](PHASE-3-KEY-LIFECYCLE.md#argon2id-validation-and-low-memory-behavior), and [Phase 3A Final Independent Audit](PHASE-3A-FINAL-INDEPENDENT-AUDIT.md#7-argon2id-review-results). The architecture specifies the exact full RFC vector at lines 104–110 and records that optional inputs are required.

## Comparison

| Candidate | Browser / WASM / TypeScript | Maintenance and package evidence | Optional secret + associated data | Memory and Worker implications | Evaluation result |
|---|---|---|---|---|---|
| **hash-wasm** (`hash-wasm@4.13.0`, MIT) | Project README claims current browser support, TypeScript declarations, Worker compatibility, no runtime dependencies, and embedded/base64 WASM. API is Promise-based. README lists Argon2 v1.3. | npm registry reports 4.13.0, MIT, published/updated 2026-11-07, 3.3M weekly downloads (registry snapshot), and repository `master`. Version is recent and active by registry metadata. | `secret?: IDataType` is present. No public `ad`/associated-data option was found in `IArgon2Options`. Implementation hashes `secret`, then writes `int32LE(0)` for associated-data length. Thus the current source path has no API route to the RFC vector’s non-empty AD. | README says Worker-compatible, but the candidate still needs a real dedicated Worker test; Promise alone does not imply off-main-thread execution. The inspected Argon2 source does not visibly clear all temporary/WASM memory after hashing. Exact memory lifetime/zeroization remains unverified. | **Full RFC vector: source-level input incompatibility; execution not performed.** Candidate may be reconsidered against an official vector with empty optional inputs, after independent verification. Not currently selected for adoption. |
| **OpenPGP.js `argon2id`** (`argon2id@1.0.1`, MIT) | README describes browser/Node use, WASM and JavaScript, SIMD with fallback for browsers such as Safari, TypeScript declarations. README describes bundler integration (Webpack `wasm-loader` / Rollup plugin) and custom loaders. Exported hash function is synchronous. | npm reports 1.0.1, MIT, last published 2023-08-03. GitHub lists 46 commits and no Releases at inspection. Treat cadence as a risk, not proof of abandonment. | Type declaration `lib/setup.d.ts` exposes `ad?` and `secret?`; implementation validates/uses them. **Source-level capability only; the RFC vector was not run.** The implementation also rejects password inputs shorter than 8 bytes; SecureVault PWD-01 only requires non-empty input, so compatibility is unresolved and needs an explicit human decision without changing Phase 3A here. | Source creates `blockMemory` at `[offset, offset + ctx.memorySize*1024)` and `allocatedMemory` only at `[0, offset)`. `allocatedMemory.fill(0)` excludes the matrix, so it does not establish clearing of Argon2 memory/intermediates. `memory.grow(0)` does not shrink/clear/deallocate; it detaches old JS views while memory persists. `getH0` includes `// todo clear secret?`; JavaScript inputs/copies are not shown cleared. README's broad clearing statement is therefore insufficient and conflicts with what this source range demonstrates. Runtime residue is untested. | **Not recommended for product adoption.** Retain only as a candidate for further investigation, contingent on conformance, password-policy decision, exact memory-lifecycle review/test, recency/provenance, browser integration and security review. |
| **libsodium.js / libsodium-wrappers-sumo** (`libsodium-wrappers@0.8.4`, ISC) | Upstream README describes browser/server builds and WASM wrapper. TypeScript declarations/API reference are published. The standard build omits password-hashing APIs; password hashing is exposed by the larger `sumo` build. | Repository package metadata reports wrappers 0.8.4, ISC, and dependency `libsodium: ^0.8.4`; this means it is not zero-dependency. Repository is mature and broader than a single Argon2 package; exact release recency, binary provenance, and the full transitive dependency chain still require a pinned-package audit. | Official libsodium documentation says `crypto_pwhash` currently uses Argon2id; the documented `crypto_pwhash(keyLength,password,salt,opsLimit,memLimit,algorithm,...)` signature contains no optional Argon2 `secret` or `ad` inputs. Thus it cannot accept the full RFC vector through this public API. | Sumo builds are larger; run in a Worker regardless. API exposes `memzero` helper for supplied buffers, but that does not prove all WASM-internal copies are erased. Worker, footprint, actual Argon2 version/profile equivalence, and memory limits need testing. | **Does not meet full RFC vector input surface through `crypto_pwhash`; execution not performed.** Useful broader crypto option only if a supported-input vector and exact interoperability/profile behavior are independently validated. |

“Source-level compatibility” means the inspected API/implementation has the named fields/logic. It does not mean the candidate has produced the RFC digest in this evaluation.

## Repository, version, license, and upstream references

The following URLs are exact upstream locations inspected on 2026-12-04. Branch-based URLs can change; any later prototype must pin a precise package version and source revision and retain integrity hashes/lockfile evidence.

### hash-wasm

- [Repository README](https://github.com/Daninet/hash-wasm) — browser/Node/Deno, Web Worker, TypeScript, zero-dependency and bundled-WASM claims; Argon2 v1.3 and README API.
- [npm registry latest metadata](https://registry.npmjs.org/hash-wasm/latest) — version 4.13.0, MIT, package timestamps and package metadata.
- [Argon2 implementation source](https://raw.githubusercontent.com/Daninet/hash-wasm/master/lib/argon2.ts) — `IArgon2Options` has `secret?` but no associated-data field; `argon2Internal` includes the secret length/value and then `int32LE(0)` for associated-data length.
- [Argon2 tests](https://raw.githubusercontent.com/Daninet/hash-wasm/master/test/argon2.test.ts) — tests include Argon2 variants, secret-related encoded hash cases and byte inputs; inspected tests do not establish support for non-empty associated data or execution of the project’s full RFC vector.
- [WASM interface](https://raw.githubusercontent.com/Daninet/hash-wasm/master/lib/WASMInterface.ts) — Argon2 memory allocation interface and shared WebAssembly module cache; no library-wide memory wipe was established by this inspection.
- [GitHub workflow directory](https://github.com/Daninet/hash-wasm/tree/master/.github/workflows) — project CI presence; CI is not, by itself, release provenance or an independent security audit.

### OpenPGP.js `argon2id`

- [Repository README](https://github.com/openpgpjs/argon2id) — browser/Node positioning, WASM use, SIMD fallback, loader setup, memory-clearing claim and limitation that Wasm memory is not deallocated.
- [Exact published package manifest](https://unpkg.com/argon2id@1.0.1/package.json) — confirms package name/version 1.0.1, MIT license, published file layout and test scripts.
- [Exact published TypeScript declaration](https://unpkg.com/argon2id@1.0.1/lib/setup.d.ts) — exposes `ad?`, `secret?`, and synchronous `computeHash` signature.
- [Exact published `lib/setup.js`](https://unpkg.com/argon2id@1.0.1/lib/setup.js) — creates `WebAssembly.Memory` with initial 1040 pages and maximum 65536 pages, and returns the hash wrapper; source inspection only, not a runtime memory test.
- [Exact published `lib/argon2id.js`](https://unpkg.com/argon2id@1.0.1/lib/argon2id.js) — Argon2 version 0x13, password minimum 8 bytes, optional-input validation, `blockMemory` and `allocatedMemory` view construction, `allocatedMemory.fill(0)`, `memory.grow(0)`, and `// todo clear secret?`. These source lines do not prove the matrix or JS temporaries are cleared.
- [Repository `lib/argon2id.js`](https://github.com/openpgpjs/argon2id/blob/main/lib/argon2id.js) — readable source counterpart; exact published package URLs above take precedence for v1.0.1 conclusions.
- [MDN `WebAssembly.Memory.prototype.grow()`](https://developer.mozilla.org/en-US/docs/WebAssembly/JavaScript_interface/Memory/grow) — `grow(delta)` grows by the specified number of pages; even `grow(0)` detaches existing JS buffers/views. It is not a shrinking or zeroization method. This is API documentation, not a runtime test of the package.
- [Repository releases page](https://github.com/openpgpjs/argon2id/releases) — no GitHub Releases displayed at inspection time; npm publication remains the package version evidence.

### libsodium.js

- [Repository README](https://github.com/jedisct1/libsodium.js) — browser/server builds, standard versus sumo distribution.
- [Package metadata](https://raw.githubusercontent.com/jedisct1/libsodium.js/master/package.json) — wrapper version 0.8.4, ISC, `libsodium` dependency and package exports.
- [Sumo API reference](https://github.com/jedisct1/libsodium.js/blob/master/API_sumo.md#password-hashing) — `crypto_pwhash` API signature and password-hashing methods.
- [Official libsodium password hashing documentation](https://libsodium.gitbook.io/doc/password_hashing) — high-level `crypto_pwhash_*` currently uses Argon2id and notes implementation behavior may change over time.
- [libsodium.js source repository](https://github.com/jedisct1/libsodium.js) — source/build history and distribution context; no artifact attestation was independently verified here.

### RFC and project criteria

- [RFC 9106, Argon2](https://www.rfc-editor.org/rfc/rfc9106.html), Section 5.3 — authoritative vector referenced by the Phase 3A architecture. The required full vector is repeated in the project architecture and key lifecycle documents linked above.
- [Phase 3A audit, FIND-H2 and FIND-H3](PHASE-3A-FINAL-INDEPENDENT-AUDIT.md#7-argon2id-review-results) — the project audit records Argon2 vector as NOT VERIFIED and FIND-H2 open; it separately states FIND-H3 blocks encryption writes.

## Optional inputs and RFC vector findings

The architecture’s required full vector is Argon2id v19, `m=32 KiB`, `t=3`, `p=4`; 32-byte password `01` repeated; 16-byte salt `02` repeated; 8-byte secret `03` repeated; 12-byte associated data `04` repeated; output 32 bytes:

```text
0d640df58d78766c08c037a34a8b53c9d01ef0452d75b65eb52520e96b01e659
```

| Candidate | Secret field in inspected API/source? | Non-empty associated-data field? | Can express exact RFC input according to source? | Digest verified by this evaluation? |
|---|---|---|---|---|
| hash-wasm | Yes (`secret`) | **No**; source sets AD length to zero | **No** | **No — not executed** |
| OpenPGP.js argon2id | Yes (`secret`) | Yes (`ad`) | **Yes at API/source level** | **No — not executed** |
| libsodium.js sumo `crypto_pwhash` | No | No | **No through this API** | **No — not executed** |

This is a blocker for using the full vector with hash-wasm and libsodium.js through the inspected interfaces. It is not grounds to silently remove inputs from the RFC vector. Phase 3A permits identifying and independently verifying an appropriate official vector with empty optional inputs if a candidate lacks those fields. That alternative-vector work has not been performed.

OpenPGP’s support is the only inspected API matching both optional values, but capability is not conformance. A prototype must execute the exact vector and compare all 32 output bytes; test wrong input mutations; record runtime, environment, package integrity and code revision; and cross-check against a second independent conforming implementation if available. Any API or parameter mismatch must remain a failure, not be “fixed” by changing the expected value.

## Browser/WASM, memory and responsiveness observations

- WebAssembly and browser support are upstream project claims, not tested browser results. Browser compatibility must include the actual supported versions of Chromium, Firefox and Safari/iOS Safari and the SecureVault bundler output. Confirm WASM instantiation behavior under production CSP and without runtime CDN loading.
- `hash-wasm` advertises Worker compatibility and uses an async Promise API; this does **not** prove its expensive Argon2 computation yields off the main thread. Ensure the invocation executes in a dedicated Worker and measure main-thread long tasks. Its inspected interface does not expose a cancellation contract. Terminating a Worker may discard its instance but is not proof of secure erasure.
- OpenPGP `argon2id` returns synchronously. Running it in a dedicated Worker is necessary to avoid blocking UI. In exact package source v1.0.1, `blockMemory` is a view starting at `offset` and spanning `ctx.memorySize * 1024` bytes; `allocatedMemory` spans only from memory offset zero to `offset`. Thus `allocatedMemory.fill(0)` clears the prefix scratch region but leaves the separately mapped Argon2 block matrix untouched. The matrix contains password-dependent Argon2 working state/intermediates; it may remain in the persistent Wasm memory after the call. This is a direct source-range inference; actual post-call bytes were not inspected at runtime. `memory.grow(0)` requests growth by zero pages and detaches prior JS views as documented by MDN; it does not wipe, shrink, or deallocate the memory instance. In `getH0`, JavaScript arrays are concatenated into a new buffer containing `secret`, and the source comment says `// todo clear secret?`; no clear of the original input or this concatenated temporary is established there. Do not describe cleanup as adequate or verified. The package README's broad memory-clearing statement is an upstream documentation claim, not runtime evidence, and the inspected source range shows it does not include the matrix. Password length is also a policy incompatibility to resolve: source minimum is 8 bytes, while Phase 3A allows any non-empty normalized UTF-8 input. A dedicated Worker addresses responsiveness only, not cleanup or malicious same-origin code.
- libsodium provides a `memzero` utility for explicit buffers, but the wrapper API’s existence does not guarantee every internal Wasm copy is erased. Its sumo build and native/WASM wrapper layers increase supply-chain and bundle scope compared with a focused library.
- A Worker is a responsiveness/isolation mechanism, not a defense against malicious same-origin code: compromised app JavaScript can alter Worker scripts/messages or capture the password before handoff. No candidate changes the project’s XSS, supply-chain or trust assumptions.
- Peak resident memory will exceed the nominal 64 MiB Argon2 matrix due to WebAssembly memory pages, JS arrays, module instances, browser overhead and other app tabs. A fixed profile that cannot run safely must fail closed; no weaker silent fallback.

## Practical browser benchmark and conformance plan

This is a proposed plan only; **no benchmark or candidate test was executed**.

1. **Isolated harness:** after separate human authorization, create a disposable test workspace outside the SecureVault dependency tree. Pin exact package version, integrity digest, lockfile, source tag/commit, browser versions, OS/device model and build toolchain. Do not add project dependencies. Keep a reproducible script/report and delete any temporary installed package tree after review.
2. **Correctness first:** execute the full RFC 9106 Section 5.3 vector wherever all inputs are supported. For candidates that cannot pass non-empty K/ad, select an official RFC 9106 vector with empty optional fields, document why it is suitable, and verify its published expected digest independently before testing. Test candidate outputs byte-for-byte across each supported browser, Worker path, and repeated runs. Test parameter bounds, malformed inputs, empty/maximum accepted password processing, and reject unknown profiles before memory allocation.
3. **Target profile latency:** test the actual fixed v1 parameters `m=65536 KiB, t=3, p=4`, output 32 bytes, with representative short and maximum-sized valid password inputs. Warm and cold runs; at least 30 successful runs per device/browser cell; report p50/p95/p99 and failures. Keep vector’s 32 KiB memory setting only for correctness, never as a performance proxy for the deployed profile.
4. **Device matrix:** include the declared minimum supported hardware, a mid-range Android device, a low-memory iOS/Safari device, a current desktop Chromium, Firefox, Safari/macOS, and a constrained/low-memory browser/device. Record available RAM, browser build, OS, power/battery mode, thermal state, other tabs, and whether browser tab throttling is active. Include repeated unlock and concurrent-tab contention tests while still enforcing one KDF per unlock context.
5. **Memory/pressure:** measure process/tab peak memory before, during and after KDF, Worker/WASM heap growth and whether memory returns or remains reserved. Exercise low-memory pressure, memory growth/allocation failure, background/foreground and tab discard. Verify generic failure, cleanup behavior, no corrupt persisted state, no profile downgrade and no partial unlock.
6. **Responsiveness/Worker:** collect main-thread Long Tasks, animation/input responsiveness and event-loop delay while the Worker performs KDF. Verify UI stays responsive, password data is not placed in URLs/storage/logs, worker errors/timeouts surface generically, cancellation/termination behavior, and no overlapping unbounded KDF requests. A hard 10-second timeout and p95 <=3 seconds are Phase 3A design targets, not assumed pass criteria until tested/reviewed.
7. **Reproducibility and supply chain:** repeat against an exact pinned package artifact and independently inspected source; compare build output/integrity. Review transitive dependencies, install scripts, license notices, open issues/security advisories, build workflow, release assets, maintainer/release identity, and whether shipped WASM can be linked to source/build inputs. Capture SBOM and package integrity hash. CI status and download counts are signals only, not audits or provenance attestations.
8. **Decision:** publish per-cell measurements, raw results and test code. Do not choose or weaken the KDF profile from desktop-only averages. If minimum-device behavior fails target, either declare the device unsupported or propose a separately reviewed, versioned protocol profile; never silently reduce m/t/p.

## Supply-chain and provenance assessment

The evaluation found public repositories, package metadata and source files, but did **not** perform an exhaustive dependency-advisory scan, cryptographic review, reproducible build, maintainer identity review, artifact hash comparison, SBOM generation, signing/provenance attestation verification, or malware analysis. No “audited,” “safe,” or “trusted” conclusion is supported.

- **hash-wasm:** attractive focused package claims zero runtime dependencies, base64-embedded WASM, TypeScript and public build workflow. These reduce some integration friction, not compromise risk. The npm metadata shows active recent release cadence. The repository’s transparent build statement and CI are claims/evidence of process, not proof that a particular npm tarball was reproducibly built from reviewed source. Review tag/commit, package integrity, WASM binary generation, CI release workflow, advisories and release rights before adoption.
- **OpenPGP.js argon2id:** public source, MIT, included package lock and build script; package README says published compiled binaries are included. Browser integration has Wasm loader/build requirements. The published 1.0.1 date is 2023-08-03 and there are no GitHub Releases listed. This creates a maintenance and artifact provenance concern requiring explicit review; it is not proof of a vulnerability. The source’s self-clearing claim does not substitute for lifecycle verification.
- **libsodium.js:** mature upstream ecosystem and ISC wrapper metadata, but the sumo API relies on `libsodium` dependency and brings a wider cryptographic surface/bundle. Review both wrapper and underlying package source/release, exact Argon2 version/behavior, distribution variant, package integrity and build provenance. The docs say current pwhash uses Argon2id but allow future changes; explicit algorithm selection and format/interoperability semantics must be verified for a version-pinned derivation.
- **All:** browser cryptographic code is delivered executable code. Pin packages and lockfile, avoid CDN/runtime fetch, minimize dependency and script surface, review CSP/XSS/CI/deployment controls, and assume compromised origin or dependency can capture master password and plaintext. Wasm does not provide a trust boundary.

## Recommendation

1. **Do not adopt `hash-wasm` solely on its Phase 3A selection status.** Source inspection finds a concrete mismatch between its current public Argon2 API and the project’s required full RFC vector: non-empty AD cannot be supplied. Preserve the fixed v1 profile, client-side derivation, strict allowlist, Worker requirement, and all persistence constraints. Do not patch the library or implement custom Argon2 to work around this evaluation finding.
2. **Do not recommend OpenPGP.js `argon2id@1.0.1` for product adoption.** It may remain a candidate for further investigation because its source API exposes both optional inputs, but the matrix appears outside the cleared range, `memory.grow(0)` does not sanitize it, JavaScript secret cleanup is explicitly unresolved, and the 8-byte minimum conflicts with SecureVault's non-empty-only password policy for 1–7-byte UTF-8 values. Any isolated investigation must first document an explicit human decision on password-policy compatibility, characterize cleanup without changing the library in this evaluation, execute the vector, and complete maintenance/provenance, browser, performance and security review. Do not alter Phase 3A password policy or claim cleanup is adequate.
3. **Keep hash-wasm in contention only for a separately verified official RFC vector with empty optional inputs**, if the project’s reviewers accept that vector as satisfying the Phase 3A alternative gate. Do not substitute a custom vector or silently omit inputs.
4. **Do not select libsodium.js as the Phase 3A KDF candidate on the present API evidence.** Its standard build omits pwhash, sumo pwhash does not expose K/ad, and exact Argon2 parameter mapping needs additional review.
5. **No final device-cost parameters are selected by this report.** Retain the Phase 3A fixed v1 profile as a design baseline pending human approval and intended-device benchmarking. Do not lower the fixed profile automatically.

## Unresolved risks and human decisions

- Human ratification of the Phase 3A architecture is explicitly required before Phase 3B. This report does not provide it.
- Decide whether the full optional-input RFC vector remains mandatory for the selected candidate or approve the architecture’s documented alternative of an official supported-input vector independently verified. Do not alter this by assumption.
- Authorize whether to run a disposable isolated conformance/performance prototype. No installation or execution occurred in this task.
- Review OpenPGP package maintenance cadence/provenance, residual Wasm matrix and JS temporary cleanup, and explicitly decide whether its 8-byte minimum can be reconciled with PWD-01. No Phase 3A change is made here and no final selection is made.
- Declare minimum supported device/browser versions and benchmark acceptance thresholds, including whether the current p95/timeout targets remain appropriate.
- Complete a full advisory, transitive dependency, artifact provenance, license, CSP/XSS and build-pipeline review before any adoption.
- **FIND-H3 remains OPEN:** atomic server-side nonce reservation is a distinct required design gate before any encryption writes. This report does not resolve or imply completion of that design.
- JavaScript/WASM memory cannot be guaranteed erased; same-origin malicious JavaScript and compromised dependencies remain capable of capturing inputs and plaintext. No zero-knowledge or production-security claim is justified.
- As recorded in Phase 3A, loss of both master password and recovery code makes the vault and ciphertext-only backups unrecoverable by design.

## Execution and verification ledger

| Item | Status | Evidence class |
|---|---|---|
| Read all three Phase 3A architecture/threat/lifecycle documents and the Phase 3A final independent audit | **Completed** | Project documents read in full during this evaluation; requirements cited above. |
| Inspect upstream package metadata, READMEs, TypeScript declarations, Argon2 source, memory-related code, selected tests and API references | **Completed** | Static source/documentation retrieval; links above. |
| `hash-wasm` public API accepts `secret` | **Confirmed by source inspection** | Current upstream `lib/argon2.ts`; not a runtime test. |
| `hash-wasm` public API accepts non-empty associated data | **Not supported by inspected source** | No `ad` field; implementation writes zero associated-data length. Source-level incompatibility for full vector. |
| OpenPGP API exposes `secret` and `ad` and source consumes optional inputs | **Confirmed by source inspection** | `lib/setup.d.ts` and `lib/argon2id.js`; not a runtime test. |
| OpenPGP package v1.0.1 `allocatedMemory.fill(0)` clears the Argon2 matrix | **No; inspected views show matrix excluded** | `blockMemory` starts at `offset`; `allocatedMemory` ends at `offset`. Source-level range analysis; no runtime memory examination. |
| OpenPGP `memory.grow(0)` wipes/shrinks/deallocates memory | **No, according to API semantics** | Exact package source calls it; MDN documents growth-by-delta and detachment of old views at zero delta. No runtime package memory test. |
| OpenPGP clears JS-side secret/temporary buffers | **Not established; source concern found** | `getH0` contains `// todo clear secret?`; concat creates a new buffer. No runtime verification. |
| OpenPGP minimum accepted password length matches SecureVault PWD-01 | **Mismatch for 1–7 byte inputs; human decision required** | Package source sets `passwordBYTES_MIN = 8`; Phase 3A allows any non-empty normalized UTF-8 input. No architecture change made. |
| libsodium `crypto_pwhash` API takes optional `secret`/`ad` | **No; not exposed in inspected signature** | Sumo API reference; not a runtime test. |
| Full RFC 9106 Section 5.3 vector output for any candidate | **NOT VERIFIED / NOT EXECUTED** | No library installed or invoked; no candidate runtime available. |
| Alternate official empty-secret/empty-AD RFC vector selected and independently calculated | **NOT DONE** | No alternative vector asserted. |
| Browser-specific correctness, Next.js bundler compatibility, Worker behavior, CSP behavior | **NOT TESTED** | Proposed benchmark plan only. |
| Latency, memory peak/retention, UI responsiveness, low-memory behavior, cancellation, concurrency | **NOT TESTED** | No browser/device benchmark executed. |
| Package advisory state, SBOM, lockfile integrity, artifact hash, reproducible provenance and security audit | **NOT VERIFIED** | Partial static metadata only; further review required. |
| Prior audit’s three-platform HKDF calculation | **Not independently rerun here** | Cited only as prior Phase 3A audit/document evidence; unrelated to Argon2 conformance. |
| FIND-H3 atomic nonce reservation | **OPEN; not evaluated/resolved** | Separate Phase 3A design gate. |
| SecureVault app dependencies/manifests/source/database/Supabase/settings/environment | **Unchanged / not accessed for values** | No install or project implementation work performed. |

## Explicit go/no-go

**NO-GO** for implementing, integrating, or claiming a validated Argon2id engine from this report. The full required RFC vector has not been executed; `hash-wasm` and libsodium’s inspected API surfaces do not express the non-empty optional inputs in that vector, and OpenPGP’s source-level capability has not been executed. OpenPGP's apparent prefix-only clear does not cover its Argon2 matrix, `memory.grow(0)` is not sanitization, JavaScript-side secret cleanup remains unresolved, and its 8-byte minimum is not aligned with PWD-01's non-empty-only rule. Browser performance, memory behavior, minimum-device support, artifact provenance and human architecture approval remain unverified. **FIND-H2 remains OPEN until a candidate passes conformance testing and review. Phase 3B remains evaluation-only pending separate explicit human approval.** FIND-H3 remains a separate mandatory design gate before encryption writes; this report does not resolve it. No Phase 3C or production cryptography is authorized.
