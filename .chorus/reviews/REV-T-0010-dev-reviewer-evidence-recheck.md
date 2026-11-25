---
reviewer: "dev-reviewer"
task: "T-0010"
review_task: "Narrow evidence-only recheck of correction commit b18e9c7063c5ca4b28a9376fdbf4fe0876bda3e4. Verify the single request-changes item from REV-T-0010-dev-reviewer.md (stale pre-N1 t0009 hash 188dd14d… at evidence:46) was resolved by an append-only correction citing 648dd9c / N1 recheck, with no product or test change. Read-only except this verdict file; no product code, test, task status, annotation, or other agent file modified."
verdict: approve
scope: "Evidence correction only — resolution of the one evidence defect; NOT a new implementation vote and NOT a task-closure approval. T-0010 stays open, both annotations stay open, 验收 L5 and 验收 L6 remain."
checklist:
  append_only: pass
  current_hash: pass
  provenance_and_claim: pass
  commit_scope: pass
  l5_l6_status: "open — not substituted by this review"
reasons:
  - "C1 append-only: git diff --numstat b18e9c7^ b18e9c7 = '22 0' (22 insertions, 0 deletions) on evidence/AGENT-UI-ANNOTATIONS-001/t0010-tab-style-opaque-menu.md alone; diff hunk @@ -88,3 +88,25 @@ adds all 22 lines after the old file's final line; a raw byte-level prefix check (git cat-file blob of the parent blob via binary redirect) returns OLD_IS_EXACT_BYTE_PREFIX=True (parent 11528 bytes is an exact prefix of current 14006 bytes). The earlier body, including line 46 with the stale 188dd14d… citation, is preserved verbatim."
  - "C2 current hash: Get-FileHash -Algorithm SHA256 -Path tests/unit/t0009-overlay-popover-same-level-detail.test.ts returns 99EFEA535EB849770F134BBEDD26DFD62CD2E4C68C858D8F84EC295971C18BEE, matching the required 99efea535eb849770f134bbedd26dfd62cd2e4c68c858d8f84ec295971c18bee, and matching the value written at evidence:102."
  - "C3 provenance and preserved claim: the appended section (evidence:94-112) cites full commit 648dd9cb901df881f192d0682b8e34d04ed53b4e (T-0009 N1) as the fact source together with 'N1 recheck (Get-FileHash)' and git log (evidence:105); its Why line (evidence:112) repeats '事实源 = 648dd9c + N1 recheck'. It explicitly keeps the true claim that T-0010 did not touch t0009 / t0009-n1 / t0006 (evidence:106). Independently confirmed: git log for the t0009 test shows 648dd9c as the commit that changed it, and git show --name-only 4b841a6 lists exactly 8 files, none of which are t0009, t0009-n1, or t0006; t0006-history-topbar.test.ts still hashes 282562f5271e6cc3f40701a52f74043b5f1673f657b8250db5b2ca468f6e2f0b."
  - "C4 commit scope: git show --name-status --format='' b18e9c7 lists exactly one file, the evidence markdown above; git status --porcelain -- src tests is empty (no pending product/test diff). No product code, test, decision, task status, or annotation changed in the correction commit."
  - "Integrity: b18e9c7 carries Decision: and Why: in its commit body (L10), states the correction is evidence-only and append-only, and explicitly does not mark T-0010 complete. Commits after the implementation 4b841a6 are 881e052/10483e8/dee22e3/b18e9c7 — evidence/log only. The original dev-reviewer verdict's sole blocker is therefore resolved; no other finding was re-opened."
  - "Residual: this review re-verifies the evidence fix only. It does not re-run gates or re-adjudicate D-207/D-208, which remain PASS per REV-T-0010-dev-reviewer.md:24-29. Source-text pins are not a DOM harness; real-GUI behavior still requires 验收 L5 and 验收 L6. Fresh design-lead / visual-designer verdicts still stand separately. T-0010 and both 15:02 annotations remain open; Lead performs closure."
evidence_refs:
  - "git show --stat / --name-status b18e9c7; git diff --numstat b18e9c7^ b18e9c7"
  - "git cat-file blob b18e9c7^:evidence/AGENT-UI-ANNOTATIONS-001/t0010-tab-style-opaque-menu.md (byte-prefix comparison)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0010-tab-style-opaque-menu.md:9,46,92-112"
  - "Get-FileHash tests/unit/t0009-overlay-popover-same-level-detail.test.ts = 99efea535eb849770f134bbedd26dfd62cd2e4c68c858d8f84ec295971c18bee"
  - "Get-FileHash tests/unit/t0006-history-topbar.test.ts = 282562f5271e6cc3f40701a52f74043b5f1673f657b8250db5b2ca468f6e2f0b"
  - "git log -- tests/unit/t0009-overlay-popover-same-level-detail.test.ts (648dd9c T-0009 N1)"
  - "git show --name-only 4b841a6 (8 files, excludes t0009 / t0009-n1 / t0006)"
  - ".chorus/reviews/REV-T-0010-dev-reviewer.md (original request-changes, one evidence blocker)"
  - ".chorus/reviews/REV-T-0009-dev-reviewer-n1-recheck.md:29,52 (current t0009 hash)"
  - "docs/conventions/review-protocol.md"
---

# REV-T-0010 — dev-reviewer evidence recheck verdict

> Scope: narrow, evidence-only recheck of correction commit `b18e9c7`. This verdict file is the only write made by this review.
> Verdict: **approve** on the evidence correction. The one request-changes item in `REV-T-0010-dev-reviewer.md` (stale pre-N1 t0009 hash `188dd14d…` at `evidence:46`) is resolved. This is **not** a new implementation vote and **does not mark T-0010 complete**; both annotations remain open and 验收 L5 / 验收 L6 remain.

## Four requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Correction is append-only; earlier body preserved | pass | `git diff --numstat b18e9c7^ b18e9c7` = `22 0` on the single evidence file; hunk `@@ -88,3 +88,25 @@` adds all 22 lines after the old last line (90 + 22 = 112); parent blob is an exact byte prefix of current (`OLD_IS_EXACT_BYTE_PREFIX=True`, 11528 → 14006 bytes). Line 46's stale value is retained as historical留痕. |
| 2 | Current t0009 test hash | pass | `Get-FileHash -Algorithm SHA256 tests/unit/t0009-overlay-popover-same-level-detail.test.ts` = `99efea535eb849770f134bbedd26dfd62cd2e4c68c858d8f84ec295971c18bee`, exactly the required value and the value recorded at `evidence:102`. |
| 3 | Cites 648dd9c / N1 recheck; keeps the true claim | pass | `evidence:105` names full commit `648dd9cb901df…` (T-0009 N1) plus "N1 recheck (`Get-FileHash`)" and `git log`; `evidence:112` repeats "事实源 = `648dd9c` + N1 recheck". `evidence:106` keeps "T-0010 未触碰 `t0009` / `t0009-n1` / `t0006`" as still true. Independently confirmed: `git log` shows 648dd9c changed that test; `git show --name-only 4b841a6` = 8 files, none of the three; t0006 still `282562f5…`. |
| 4 | No product/test change in b18e9c7 | pass | `git show --name-status b18e9c7` = one modified file (the evidence markdown only); `git status --porcelain -- src tests` empty. |

## Outcome

- The original dev-reviewer `request-changes` had exactly one blocker — the stale hash — and no code, test, decision or scope finding. That blocker is now cleared on its own terms (evidence-only, append-only, source-attributed, claim preserved).
- No new vote on D-207/D-208 is cast here; their PASS findings in `REV-T-0010-dev-reviewer.md` are unchanged and were not re-adjudicated.
- `b18e9c7` carries `Decision:` / `Why:` (L10) and explicitly states T-0010 is not marked complete.

## Not closed by this review

1. T-0010 remains open; both 15:02 annotations remain open.
2. 验收 L5 (real DSH GUI point-check) and 验收 L6 (user point-check) remain, including the disclosed hairline/opaque-overlay items.
3. Fresh design-lead and visual-designer verdicts still stand separately; dev approval does not substitute.
4. Lead performs final closure. **This review did not mark the task complete.**
