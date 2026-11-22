# 记忆卡：lead

<!-- team-memory-card/v1 · bounded to 8 KiB · omitted 0 older section(s) · truncated: false -->

## lead · 侧栏文件树隐藏根 + Agent 按 workspace 分组 + 文件夹图标
<!-- task-id: task-156 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-156「侧栏文件树隐藏根 + Agent 按 workspace 分组 + 文件夹图标」：src/desktop/renderer/ui/files-tree.js, src/desktop/renderer/shell/agent-catalog.js, src/desktop/renderer/shell/agent-list.js, tests/unit/task156-sidebar.test.ts, artifacts/s1-shell/task156-ui-e2e.log, artifacts/s1-shell/task156-01-agent-groups.png, artifacts/s1-shell/task156-03-file-tree-no-root.png
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_get 失败：Error: team task "task-156" not found
- 工具 team_task_update 失败：Error: only an in-progress task can complete
- 工具 team_task_update 失败：Error: team task "task-156" is owned by another member
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）


## lead · 长期约束：Memoria 阅读栈 AGPL 风险由用户承担
<!-- task-id: task-206 -->
### 用户授权 / 风险接受（用户本人明确表态，非 Agent 自报）
authority: human
- 用户原话（2026-11-22）：“agpl这个我都说了不用管因为这个是我自己的项目，得想办法记住。”
- 长期约束：Memoria 阅读栈（B 路线整栈照搬）的 AGPL/分发合规风险由用户承担并已接受；后续不得再以 AGPL 未决为由反复向用户确认或阻塞预览栈/BKL-01 实验。
- 仍须保留上游 LICENSE/版权/NOTICE/来源/版本/修改说明事实；决策见 `todo/decisions.md` D-107，背景见 `docs/architecture/memoria-markdown/preview-and-citation.md` §1。

## lead · B4 最终同 build 签字复核
<!-- task-id: task-233 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-233「B4 最终同 build 签字复核」：evidence/EXP-002/B4/amendments/v0.13/amendment.json, evidence/EXP-002/B4/reviewer-verdict.json
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 edit 失败：Error: old_string was not found in "D:\AAA_Project\Chorus\todo\decisions.md"
- 工具 team_task_update 失败：Error: only an in-progress task can complete
- 工具 team_task_update 失败：Error: team task "task-233" is owned by another member
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）

## lead · 模型性价比复盘（Hy4-flash）
<!-- task-id: task-227 -->
### 我确认的事实（带证据）
authority: machine
- 证据：233 任务快照（`artifacts/model-review/team-board-snapshot.json`）、221 completed、dispatch 流水（dev-implementer 206 / lead 201 / design-lead 111 / dev-reviewer 43 / slow-leader 37）、git log、门禁输出；token/金额无可观测数据，写“未能量化”。
- 任务分布：dev-implementer 95、design-lead 46、dev-reviewer 19、product-architect 18、slow-leader 17、visual-designer 11、todo-curator 9、markdown-porter 5、docs-curator 4、lead 3、researcher 3、team-architect 2。
- rev>3 集中在 design-lead 6（多为审美迭代）、dev-implementer 2、visual-designer 2；dev-reviewer 虽任务少但多次抓到真 bug（F1 lost-update、R1 silent-wrong、P3 probe 无效）。
### 我的裁决
authority: human
- 用户要求收口后分析是否切 Hy4-flash；结论：**部分切换，不全量替换**。先切 docs-curator / todo-curator / open-source-researcher；保留 dev-implementer / dev-reviewer / slow-leader / product-architect / design-lead / visual-designer / lead。
- 切换必须可回退（`team_set_model`），观察 ≥10 任务的返工/门禁/证据质量再扩大；不得声称节省金额，因为没有成本数据。
### 我推翻过的假设
authority: machine
- 假设“所有执行角色都能便宜化”被否：高返工来自用户审美与量具缺陷，不是模型推理不足；低错误率角色不应先切。
