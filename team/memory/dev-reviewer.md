# 记忆卡：dev-reviewer

<!-- team-memory-card/v1 · bounded to 8 KiB · omitted 11 older section(s) · truncated: true -->

## dev-reviewer · 独立评审：src 结构守卫 B0–B5 重构
<!-- task-id: task-101 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-101「独立评审：src 结构守卫 B0–B5 重构」：.chorus/reviews/src-layout-refactor-review.md, artifacts/src-layout-review/probe-guard.log, artifacts/src-layout-review/selftest.log, artifacts/src-layout-review/check.log, artifacts/src-layout-review/commit-diff-check.log, artifacts/src-layout-review/worktree-diff-check.log, artifacts/src-layout-review/test.log, artifacts/s1-shell/b5-electron-smoke.log, artifacts/s1-shell/chorus-window.png
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
（本段会话没有记录到失败的调用）
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）






## dev-reviewer · 复审 B6：expiry/G7 去重/whitespace
<!-- task-id: task-103 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-103「复审 B6：expiry/G7 去重/whitespace」：.chorus/reviews/src-layout-refactor-review-r2.md, artifacts/src-layout-review/probe-b6.log, artifacts/src-layout-review/r2-check.log, artifacts/src-layout-review/r2-selftest.log, artifacts/src-layout-review/r2-scoped-diff-check.log, artifacts/src-layout-review/r2-global-diff-check.log, artifacts/src-layout-review/r2-test.log
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
（本段会话没有记录到失败的调用）
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）





## dev-reviewer · 复审 B6.1：selftest 生产 debt 覆盖
<!-- task-id: task-105 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-105「复审 B6.1：selftest 生产 debt 覆盖」：.chorus/reviews/src-layout-refactor-review-r3.md, artifacts/src-layout-review/r3-selftest.log, artifacts/src-layout-review/r3-production-mutation.log, artifacts/src-layout-review/r3-check.log, artifacts/src-layout-review/r3-test.log, artifacts/src-layout-review/r3-scoped-diff-check.log, artifacts/src-layout-review/r3-global-diff-check.log, artifacts/src-layout-review/probe-b6.log
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_update 失败：Error: stale team task "task-105" revision 2; current revision is 1
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）




## dev-reviewer · 前端独立测试常驻职责与首轮验收
<!-- task-id: task-252 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-252「前端独立测试常驻职责与首轮验收」：.chorus/reviews/frontend/FE-ACCEPTANCE-CHECKLIST.md, .chorus/reviews/frontend/REV-task-247-dev-reviewer.md, .chorus/reviews/frontend/REV-task-248-dev-reviewer.md
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
（本段会话没有记录到失败的调用）
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）



## dev-reviewer · Lead 裁决
### Lead 裁决（下一个人该知道的 3 件事）
authority: lead
- v10 模型路由修复后，旧 inactive session 仍是 hy4-flash；该 generation 退役后同名重建为 deepseek-flash，才能承接 T-0074 独立评审。
- 新 generation 只评审 T-0073 顶栏实现 commit 16cbd67；写域 .chorus/reviews，不拉 subagent，不改产品代码。
- Lead 门禁已亲跑：1200 tests / typecheck / build / check 全绿，shell.css 1988 净 0；评审需检查 C1-C5 实现侧闭合与变异测试证据，不是重复门禁。


## dev-reviewer · 独立评审：Memoria Markdown AST 内核
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-4「B0-1 评审准备：任务板检查单与反例」：.chorus/reviews/B0-1-review-plan.md
- 完成任务 task-6「B0-1 独立评审：任务板实现」：.chorus/reviews/B0-1-review.md, artifacts/b0-1-review/20261117-212327/probe-stale-writer.log, artifacts/b0-1-review/20261117-212327/gate-test.log, artifacts/b0-1-review/20261117-212327/transcript-sequential.log
- 完成任务 task-8「B0-1 复审：F1 修复与门禁验证」：.chorus/reviews/B0-1-review-r2.md, artifacts/b0-1-review-r2/20261117-213314/probe-concurrency-r2.log, artifacts/b0-1-review-r2/20261117-213314/probe-lock-semantics.log, artifacts/b0-1-review-r2/20261117-213314/gate-test.log, artifacts/b0-1-review-r2/20261117-213314/probe-legacy-rerun.log
- 完成任务 task-24「S1-1 独立验收：Chorus Electron dev 壳品牌与可启动性」：.chorus/reviews/S1-1-review.md, artifacts/s1-shell/chorus-window.png, artifacts/s1-shell/electron-smoke.log, src/desktop/README.md
- 完成任务 task-31「S2 独立验收：daemon API + 五屏 UI」：.chorus/reviews/S2-review.md, artifacts/s2-ui/tasks.png, artifacts/s2-ui/workspace.png, src/daemon/README.md, src/desktop/renderer/README.md
- 完成任务 task-35「S3-3a 独立验收：单 Lead session 真实派发」：.chorus/reviews/S3-3a-review.md, artifacts/s3-lead/dispatch-report.json, artifacts/s3-lead/command.png, .chorus/command-results.jsonl
- 完成任务 task-37「S3-3a 复审：read-only P0 修复」：.chorus/reviews/S3-3a-rereview.md, artifacts/s3-lead/readonly-report.json, artifacts/s3-lead/command.png, src/runtime/dsh-runtime.ts
- 完成任务 task-87「独立评审：Memoria Markdown AST 内核」：.chorus/reviews/markdown-kernel-review.md, artifacts/markdown-kernel-review/probe.mjs, artifacts/markdown-kernel-review/probe.log, artifacts/markdown-kernel-review/probe2.mjs, artifacts/markdown-kernel-review/probe2.log
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_update 失败：Error: stale team task "task-6" revision 1; current revision is 2
- 工具 pwsh 失败：Error: subprocess-local: Windows Job runner exited with exit code 4294967295 before proving its managed range empty
- 工具 read 失败：Error: cannot read "C:\Users\Lam Tim\AppData\Local\Temp\s2-review-cdp.log": binary file
- 工具 edit 失败：Error: cannot modify "D:\AAA_Project\Chorus\artifacts\markdown-kernel-review\probe7.mjs": file has not been read — read the file, then retry
- 工具 team_task_update 失败：Error: evidence sha256 must be 64 lowercase hex characters, got "1bb28bec5e4cd53603eb9def5466fc50c071da1bd727dea5a9a99bd17938ddd"
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）

## dev-reviewer · 退役豁免（Lead）
### 退役豁免（Lead）
authority: lead
- 豁免项：force: task-4, task-6, task-8, task-24, task-31, task-35, task-37, task-87
- 理由：D-271/D-272 v10 model routing recovery: old inactive session retained hy4-flash; Lead ruling written; force waiver only covers legacy completed-task card sections, not Lead ruling.
