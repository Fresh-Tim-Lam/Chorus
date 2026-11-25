reviewer: "dev-reviewer"
task: "T-0024 (D-217 + D-218)"
review_task: "Independent dev review of commits e243c75 (and evidence-only 1fe178e), diff 1fd02d8..HEAD. Verify 9 acceptance points: local AgentTool type / generated contracts untouched; four honest states with unknown != none; honest unknown with no fabrication and no clickable items when no tools source today; real-tool click opens portaled read-only detail with escaped fields and 未记录; no new API/tab/protocol architecture; D-204..D-220 preserved; focused tests pin states/no-fabrication/click-detail/line budgets; evidence hashes and gates honest; G3 content soft-limit 8->9 disclosed with total WARN unchanged."
risk: R1
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "C1 (local type / contracts): AgentTool is a local @typedef + TOOL_STATE/resolveToolsView/markup/detail/mount in the NEW module src/desktop/renderer/shell/content/agent-tools.js (133 lines). Generated contracts src/desktop/renderer/contracts/ have zero 'AgentTool'/'tools' matches; `git diff --name-only 1fd02d8..HEAD` is exactly the 6 declared files and does not touch contracts/ (supersedes the voided T-0019 scope)."
  - "C2 (four states): TOOL_STATE = present / explicit-none / unknown / failed, mutually exclusive in resolveToolsView(); loadState loading+failed both map to FAILED, so failed never degrades to empty or unknown. Test pins all four distinct and explicitly asserts unknown !== none (t0024:25-86)."
  - "C3 (no source today -> honest unknown, no fabrication): no tools source is wired (no fetch/loader), so node.tools is undefined -> resolveToolsView returns UNKNOWN with message '未声明（unknown）' and an empty tools array; agentToolsMarkup emits no <ul>, no data-tool-id and no agent-tool-item in unknown/none/failed states (agent-tools.js:48-65; test t0024:36-75,121-127). buildAgentDetail/agent-catalog are unchanged."
  - "C4 (real-tool click detail): mountToolDetail appends a document.body portal, opens only on button[data-tool-id] resolved against a real tool in the current view, renders role=dialog read-only fields (id/名称/描述/来源/证据出处), all via escapeHtml; absent fields -> 未记录 via recorded(). No button/input/textarea/contenteditable/onclick/派发/调用; hides on Escape/resize/scroll/outside click and tears down portal (agent-tools.js:67-132; test t0024:96-114,129-149)."
  - "C5 (no new architecture): source contains none of fetch(/api./api/tools/CustomEvent/MCP/mcp:; DETAIL_TABS still exactly overview/session/files (test t0024:195-201). Tools is a field-level section inside the Overview panel, after .detail-fields and before the session panel, single render site (test t0024:159-164)."
  - "C6 (D-204..D-220 preserved): integration diff only adds the tools markup call, the mount call and the teardown call; hidden detail edges, session-only history bar/result band, natural whole-tab reply flow, no result inner scroll and D-220 hover detail are untouched and pinned (agent-detail-content.js:216-265; test t0024:179-201). ADR-0027 D-217/D-218 landing section and todo/decisions.md D-217/D-218 are consistent with the implementation."
  - "C7 (focused tests): tests/unit/t0024-agent-tools-display.test.ts (218 lines, <=400) has five describe blocks pinning four states + mutual exclusivity, name-degrades-to-id and 未记录/no-thinking no-fabrication, HTML escaping, read-only portaled click detail + mount/teardown, D-204..D-220, no-new-architecture, exact line ratchets and evidence honesty tokens."
  - "C8 (evidence hashes/gates honest): implementation commit e243c756e522ccd804598a1cd0287aad54a826bb verified via rev-parse; both commits carry Decision:/Why:; 1fe178e is evidence-only (1 file) appended after the code commit. Recomputed line counts match evidence: agent-tools.js 133, agent-detail-content.js 267, shell.css 1995, test 218. Independent gate re-runs: pnpm test 149 files/997 tests exit 0, pnpm typecheck exit 0 (no diagnostics), pnpm check exit 0; pnpm build not re-run here (writes gitignored dist/, outside read-only reviewer scope) and is implementer/Lead-reported, consistent with passing tsc. git diff --check 1fd02d8..HEAD exit 0."
  - "C9 (G3 soft-limit 8->9 disclosed / WARN total unchanged): independent pnpm check shows 'src/desktop/renderer/shell/content 直接源码 9 > 软上限 6' (prior T-0023 N1 disclosed 8), i.e. the new agent-tools.js bumps 8->9; total remains 24 debt WARN with header G3:7 G6:4 G7:1 / 12 registered, no new WARN row, exit 0. Evidence line 53 discloses the state (content at 9 vs soft limit 6, non-blocking) — see N1 for a wording refinement."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0024-agent-tools-display.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/d215-d218-rulings-applied.md"
  - "docs/design/0027-agent-tools-display.md"
  - "todo/decisions.md (D-217..D-220)"
  - "src/desktop/renderer/shell/content/agent-tools.js"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/t0024-agent-tools-display.test.ts"
notes:
  - "N1 (non-blocking, disclosure clarity): evidence line 53 phrases the G3 disclosure as 'content 目录软上限 6→9'. The state is honest (check shows content=9 against unchanged soft limit 6; prior T-0023 N1 disclosed 8), but the '6→9' arrow can be misread as if the soft limit itself was raised from 6 to 9 — which did NOT happen. Recommend an append-only clarification mirroring the T-0023 N1 precedent: 'content 目录 G3 直接源码由 8 变为 9（软上限仍 6，WARN 行数仍 24，非阻断）'. No code or gate change needed."
  - "N2 (non-blocking, evidence consistency): unlike some sibling evidence files, this evidence has no per-file SHA-256 pin table; the only hash claim is the implementation commit id, which was verified. Line counts are pinned and match. Consider adding file hashes in a future append-only note for parity with T-0021/T-0023."
  - "Scope/honesty: no src/tests/docs/todo/.chorus(other than this verdict) files were modified by this review; working-tree uncommitted changes from other agents were left untouched."
  - "Standing: verdict approve is a review result, not acceptance. Per review-protocol §6 / AGENTS.md, review approval does not replace 验收 L0–L6; L5 real-GUI and L6 user check remain with Lead, and T-0024 must NOT be marked complete until then."
