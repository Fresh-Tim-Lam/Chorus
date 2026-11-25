---
reviewer: "dev-reviewer"
task: "T-0003"
review_task: "DESKTOP-IME-001 closure as not-reproduced (user L6 check, no code change)"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "Check 1 (verbatim, no overclaim): evidence/DESKTOP-IME-001/user-check.json:7 records the user statement exactly as '我测试了，可以输入中文'. interpretation is limited to 'Chinese input currently works in the user-tested Chorus session'; scopeNote explicitly says the message does not name the exact input field. notEstablished enumerates root cause, first-vs-second composition, event trace and Chrome/Edge comparison. recommendedDisposition states 'no code fix applied'. No claim of 'fixed', 'root cause resolved', or 'all inputs verified'."
  - "Check 2 (BLOCKED / unproven root cause still explicit): findings.md:3 states status BLOCKED (runtime) / PARTIAL (static), no root cause, no product code changed; §1 table marks first-composition, event trace, Chrome/Edge comparison and fault layer as 未复现/未取得/无法完成/未判定; §7 labels H1-H3 未证实，禁止当作根因 and closes '边界判定：BLOCKED'; §9 keeps T-0003 open. report.json:29-35 keeps hypothesis.status=unproven with caveat 'Not accepted as root cause'; boundaries:47 'no root cause claimed'. README.md:6 retains 'T-0003 运行时复现 BLOCKED、静态与环境事实 PARTIAL ... 根因与事件轨迹仍未建立' after the closure-status update."
  - "Check 3 (no fabricated traces / browser comparison): findings.md:13-14, §4, §8 repeatedly state no composition trace was obtained, Chrome is not installed, and Chrome/Edge comparison is impossible; no events-*.json exists in evidence/DESKTOP-IME-001/. report.json:37-44 lists these only as requiredDiagnosis (todo), not results. user-check.json:11-16 lists them in notEstablished. README.md:22 records Chrome as 本机未装. ime-probe.js is explicitly an inert, opt-in capture tool, not captured evidence."
  - "Check 4 (no code fix hidden in the evidence commit): git show 1d1f509 touches exactly four files — evidence/DESKTOP-IME-001/README.md, findings.md, ime-probe.js, tests/unit/desktop-ime-001-selectors.test.ts — and zero src/ files; follow-up commit 3c8e370 touches only team/dispatch-log.jsonl. `git diff --name-only df33996 3c8e370 -- src` and `git diff --name-only -- src` are both empty. Direct SHA-256 measurement of src/desktop/renderer/ui/dev-annotator-template.js (c9524c8f…) and src/desktop/renderer/shell/content/agent-detail-content.js (9c14d9a1…) matches report.json sourceHashes exactly. No 'ime-probe'/'__imeProbe'/'DESKTOP-IME-001' reference exists anywhere under src/; the probe is not imported or shipped."
  - "Check 5 (closure justification): between registration head df33996 and user-check head 3c8e370 there were only evidence/log commits (752cbb9, 1d1f509, 3c8e370) and no product-code commit; the user's later L6 statement that Chinese input works supports not-reproduced/user-confirmed-working. The evidence does not convert this into a root-cause or fix claim, so closing without a code change is consistent. Caveat disclosed in evidence and repeated here: the user did not name the exact field and the earlier failure mechanism was never established, so recurrence risk is unassessed; Lead's closure wording must not say 'fixed' or 'root cause resolved'."
evidence_refs:
  - ".chorus/reviews/REV-T-0003-dev-reviewer.md"
  - "evidence/DESKTOP-IME-001/report.json"
  - "evidence/DESKTOP-IME-001/findings.md"
  - "evidence/DESKTOP-IME-001/user-check.json"
  - "evidence/DESKTOP-IME-001/README.md"
  - "evidence/DESKTOP-IME-001/ime-probe.js"
  - "tests/unit/desktop-ime-001-selectors.test.ts"
  - "todo/decisions.md"
  - "team/dispatch-log.jsonl"
---

# REV-T-0003 — DESKTOP-IME-001 closure as not-reproduced

> Scope: `evidence/DESKTOP-IME-001/{report.json,findings.md,user-check.json,README.md,ime-probe.js}`, commit `1d1f509` (evidence) and follow-up `3c8e370` (dispatch log), D-198 in `todo/decisions.md`.
> Method: read-only file/git/diff/hash inspection. No product code modified and no task status changed by this review.
> Verdict: **approve** (evidence content). This review does **not** close T-0003; Lead retains closure authority, and T-0003 must remain open until Lead acts.

## 0. Five requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | User statement verbatim, not overclaimed | pass | `user-check.json:7` = `我测试了，可以输入中文` exactly; `scopeNote`/`notEstablished` at `:9-16` bound the claim |
| 2 | Earlier BLOCKED diagnosis + unproven root cause remain explicit | pass | `findings.md:3,13-15,63,90-96,113`; `report.json:28-36,45-49`; `README.md:6,18,30` |
| 3 | No evidence claims event traces or Chrome/Edge comparison | pass | `findings.md:13-14,55-63,98-106`; `report.json:37-44`; `user-check.json:11-16`; no `events-*.json` present |
| 4 | No code fix hidden in evidence commit | pass | `git show 1d1f509` = 4 files, 0 `src/`; hashes match `report.json:17-20`; no probe reference under `src/` |
| 5 | Not-reproduced closure with no code change justified | pass (with wording caveat) | no `src/` commit between `df33996` and `3c8e370`; `user-check.json:8,10,17`; all unknowns still listed |

## 1. Verbatim statement and claim discipline (pass)

`user-check.json:7` matches the reported sentence character-for-character. The file does not promote it into a fix claim: `:8` limits interpretation to the user-tested session, `:9` states the exact field is unnamed, `:10` sets `productCodeChanged: false`, `:11-16` enumerate what was **not** established, and `:17` is phrased as a `recommendedDisposition` (not an executed closure). `README.md:13` calls the record "原话与边界，按 not-reproduced 处理". No artifact says the regression was repaired, that all reported inputs were retested, or that the root cause was found.

## 2. BLOCKED / unproven root cause preserved (pass)

The closure-status edit to `README.md` changed only line 6, line 13 and line 22; it retained `T-0003 运行时复现 BLOCKED、静态与环境事实 PARTIAL` and `根因与事件轨迹仍未建立`. `report.json` was not rewritten (`:4` still `status: open`, `head: df33996…`), keeping the D-198 registration snapshot intact. `findings.md` remains unambiguous that the fault layer is 未判定 and that H1/H2/H3 are unproven static candidates — H1 explicitly cannot be a common root cause for both inputs, and the external Chromium reports are only a hypothesis source (`report.json:35`, `README.md:18`).

## 3. No fabricated traces or comparison (pass)

The probe file is a *future collection tool*: `ime-probe.js:5-6,21-34,99-128` installs listeners only inside `start()`, and `findings.md:69-74` documents it as opt-in and separated from product code. There is no `events-<input>-<browser>.json` in the evidence directory (glob confirms none). `findings.md:49-51,61-63` records that the desktop app was not running, no renderer CDP endpoint existed, and Windows TSF composition could not be injected; `SendInput(KEYEVENTF_UNICODE)` is explicitly rejected as a false-positive path. Chrome/Edge comparison is described only as a protocol step (`:86,103`) or an environment limitation (`:14,50,61`), never as an observation.

## 4. Evidence commit contains no code fix (pass)

Full patch of `1d1f509` reviewed: README index edit, new `findings.md`, new `ime-probe.js`, new unit test — total +358/−5, all under `evidence/` or `tests/`. `3c8e370` adds three dispatch-log lines only. `git diff --name-only df33996 3c8e370 -- src` and the working-tree `src` diff are both empty. Independently measured SHA-256 values equal the D-198 pins in `report.json:18-19`, so the two product files are byte-identical to registration time. A repo-wide grep under `src/` finds no reference to the probe, confirming nothing was wired into the shipped renderer.

## 5. Closure justification and residual risk (pass, caveat)

No product-code commit occurred between registration and the user's re-test, so the user's working observation is the relevant new fact; not-reproduced / user-confirmed-working is the correct disposition, and no fix is needed to justify it. Two caveats are already disclosed in the evidence and must be carried into Lead's closure record: (a) the user did not identify which input field was re-tested, and (b) the original mechanism was never diagnosed, so the closure says nothing about recurrence. Acceptable closure wording: "not-reproduced / user-confirmed-working; root cause unestablished, no code change". Unacceptable: "fixed", "root cause confirmed", or "L5/L6 diagnosis complete".

## Required follow-ups (non-blocking to this verdict; Lead to complete before/with closure)

1. **Commit the closure evidence.** As of this review, `evidence/DESKTOP-IME-001/user-check.json` is untracked (`??`) and the closure-status update to `evidence/DESKTOP-IME-001/README.md` is an uncommitted working-tree diff; only `1d1f509`/`3c8e370` are in git. Durable closure needs these committed (or equivalent evidence path recorded) so the L3 evidence requirement survives cleanup.
2. **Consider appending the verbatim quote to `todo/requests.md`.** `user-check.json` holds the original words, but AGENTS.md §1 names `todo/requests.md` (append-only) as the single source for 用户原话; todo-curator should append `我测试了，可以输入中文` with timestamp if the canonical log is expected to be complete.
3. **Keep L5/L6 diagnosis items closed as "not pursued", not "done".** `findings.md` §8 and `report.json` `requiredDiagnosis` remain unfulfilled; if the issue recurs, reopen with the delivered `ime-probe.js` protocol rather than reusing this closure as a root-cause finding.
