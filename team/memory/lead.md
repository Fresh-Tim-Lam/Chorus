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
