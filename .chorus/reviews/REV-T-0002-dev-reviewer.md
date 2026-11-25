---
reviewer: "dev-reviewer"
task: "T-0002"
review_task: "DESKTOP-EPIPE-001 fix verification"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "Diff scope is exactly the allowed set: fix commit 95c6ed9 touches only src/desktop/app/startup-navigation.ts, src/desktop/main.ts and tests/unit/desktop-startup-navigation.test.ts; evidence commit 72c2dfa touches only evidence/DESKTOP-EPIPE-001/fix-verification.json. incident.json/README.md were not rewritten (append-only preserved). No product code outside the reviewed diff was modified."
  - "EPIPE-only swallowing is implemented at the logging boundary: writeDiagnostic() rethrows every error except isBrokenPipeError() (code/errno EPIPE or /EPIPE|broken pipe/i message). All previously direct log() calls in startup-navigation.ts (record, load attempt/ok/failed, daemon endpoint changed, ensure failed) now go through writeDiagnostic; main.ts loadInitialWindow callback is guarded inline via writeDiagnostic((line) => console.log(line), message)."
  - "Navigation failures/events stay in memory: events.push(line) happens before the sink write, failures.push() happens in the did-fail-load listener before record(), and NavigationStartupError still carries failures. The EPIPE regression test confirms both survive an EPIPE-throwing sink."
  - "Regression test is genuine: sink throws Object.assign(new Error('write EPIPE'), {code:'EPIPE'}); it fires real did-fail-load/did-start-navigation listeners (no throw, failures/events retained), drives loadInitialWindow through a retry with the same sink (attempts=2, url switched to 5179, failures retained), proves non-EPIPE propagation with writeDiagnostic(() => { throw new Error('disk full'); }), and asserts main.ts still uses the guarded callback. Targeted run: 9/9 pass."
  - "Evidence SHA-256 values in fix-verification.json match the current files byte-for-byte (startup-navigation.ts 815b196e..., main.ts 708c403e..., test 5d40e85f...); fixCommit equals 95c6ed91453... exactly. Gate history (G4 main.ts 186 > 178, resolved by inline guard, back to 178) is consistent with pnpm check passing."
  - "Remaining risks are honestly disclosed: no real closed-pipe Electron L5/L6 run; other raw console.log/console.error call sites in main.ts remain EPIPE-exposed (confirmed 11 raw sites, only line 150 guarded); non-EPIPE log error on the load-ok line surfaces as NavigationStartupError; T-0002 not marked complete. All claims were independently verified."
  - "Reviewer re-ran all gates: pnpm typecheck PASS (exit 0), pnpm test PASS (136 files / 908 tests), pnpm build PASS (exit 0), pnpm check PASS (only pre-existing G3/G6/G7 debt WARN), targeted test 9/9 PASS."
evidence_refs:
  - ".chorus/reviews/REV-T-0002-dev-reviewer.md"
  - "evidence/DESKTOP-EPIPE-001/incident.json"
  - "evidence/DESKTOP-EPIPE-001/fix-verification.json"
  - "evidence/DESKTOP-EPIPE-001/README.md"
  - "src/desktop/app/startup-navigation.ts"
  - "src/desktop/main.ts"
  - "tests/unit/desktop-startup-navigation.test.ts"
---

# REV-T-0002 — Desktop startup-navigation EPIPE fix

> Scope: commits `95c6ed91453dbd44d3fed8b815298ff676c347d9` (fix) and `72c2dfab55fdd065f70852d8ae6c0ca417fbed0b` (evidence); incident `DESKTOP-EPIPE-001`; diff of the three source/test files.
> Method: read-only git/diff/hash inspection + independently re-run gates. No product code modified by this review.
> Verdict: **approve**. T-0002 is **not** closed by this review; Lead retains closure authority.

## 0. Artifacts and gates

| Item | Value |
|---|---|
| Fix commit | `95c6ed9` — 3 files, +64/−8 |
| Evidence commit | `72c2dfa` — 1 file, +38/−0 |
| Current reviewed hashes | startup-nav `815b196e…`, main `708c403e…`, test `5d40e85f…` — all match `fix-verification.json` |
| typecheck | PASS (exit 0) |
| test | PASS — 136 files / 908 tests; targeted file 9/9 |
| build | PASS (exit 0) |
| check | PASS — pre-existing debt WARN only (24 WARN lines: 19×G3, 4×G6, 1×G7; 12 registered debt items G3:7 G6:4 G7:1, matching the evidence record) |

Note on `check` WARN counts: the run emits 24 WARN lines, whose registered debt items are summarised by the script header as "G3:7 G6:4 G7:1" — exactly what `fix-verification.json` records. No WARN points at any of the three reviewed files.

## 1. Diff scope (pass)

- Fix commit touches only the three allowed paths; evidence commit only `fix-verification.json`.
- `incident.json` and `README.md` unchanged — the append-only registration boundary declared in the README is preserved.
- No unrelated product code, config, or contract files changed in either commit.

## 2. EPIPE-only swallowing / non-EPIPE propagation (pass)

- `isBrokenPipeError()` (`startup-navigation.ts:82-87`) accepts `code === 'EPIPE'`, `errno === 'EPIPE'`, or `/EPIPE|broken pipe/i` on the message.
- `writeDiagnostic()` (`:90-96`) catches and rethrows unless `isBrokenPipeError(error)`.
- Every previously bare `log(...)` in `startup-navigation.ts` is now wrapped: `:108` (record), `:175/178/183/189/192` (load/ensure logging).
- `main.ts:150` wraps the injected console sink inline: `log: (message) => writeDiagnostic((line) => console.log(line), message)`. Import updated at `:23`.
- Minor residual (non-blocking): message-based classification could swallow a non-EPIPE error whose text happens to contain "broken pipe"/"EPIPE". The `code`/`errno` path covers real Node EPIPE; the regex is a fallback. If strict "only EPIPE" semantics are required later, prefer code/errno-only classification.

## 3. In-memory navigation evidence (pass)

- `events.push(line)` at `:107` precedes the sink write at `:108`.
- `failures.push(failure)` at `:120` is inside the `did-fail-load` listener and independent of the sink.
- `InitialWindowLoadResult.failures` and `NavigationStartupError.failures` still carry the records; the EPIPE test asserts both after a throwing sink.

## 4. Regression test quality (pass)

`tests/unit/desktop-startup-navigation.test.ts:129-164` uses a sink that actually throws `{code:'EPIPE'}`; it verifies: no throw from listener replay, no throw from `loadInitialWindow` with the same sink, `failures`/`events` retained, retry advances to port 5179, non-EPIPE `'disk full'` still throws from `writeDiagnostic`, and `main.ts` keeps the inline guard string (anti-drift assertion against the G4 workaround). Targeted and full runs both green.

## 5. Evidence hashes (pass, with one non-blocking provenance note)

- `fix-verification.json` hashes match current files byte-for-byte; `fixCommit` matches the reviewed fix commit exactly; `taskStatus` says open.
- Provenance note: `incident.json` `sourceSha256` values (`c8f93ba5…`, `261fbf23…`) do **not** match the declared `buildHead dd4a95c` versions of those files (`959b23fe…`, `7a7691e5…`) nor the current files. They appear to be a pre-fix snapshot of an uncommitted working-tree state at registration time. This does not affect the fix verification (which is internally consistent) but weakens the incident record's reproducibility. Suggest todo-curator/Lead reconcile if strict chain-of-custody is required.

## 6. Remaining-risk honesty (pass)

`fix-verification.json:remainingRisks` discloses: no real Electron closed-pipe L5/L6 run; other raw `console.log`/`console.error` sites in `main.ts` remain exposed (independently confirmed: lines 69, 77, 103, 105, 107, 122, 124, 135, 139, 174 are raw; only line 150 is guarded); non-EPIPE log error on the "load ok" line is caught by the navigation try/catch and resurfaces as `NavigationStartupError` with the message preserved; task left open. All four claims are accurate.

## Required follow-up

None blocking T-0002. For Lead's closure record:

1. Keep acceptance L5/L6 explicitly outstanding — no real closed-stdio-pipe Electron run and no user check were performed; unit/static gates only.
2. Track the remaining raw console.log sites in `src/desktop/main.ts` as a separate hardening task if full EPIPE immunity is desired; this change intentionally scopes them out.
3. Optional: reconcile `incident.json` source-hash provenance (item 5 above).
