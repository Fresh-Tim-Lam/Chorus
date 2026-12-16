
<!-- archived team-memory-card section -->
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








<!-- archived team-memory-card section -->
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









<!-- archived team-memory-card section -->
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









<!-- archived team-memory-card section -->
## lead · 模型性价比复盘：是否切 Hy4-flash
<!-- task-id: task-227 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-227「模型性价比复盘：是否切 Hy4-flash」：todo/decisions.md, team/memory/lead.md, artifacts/model-review/team-board-snapshot.json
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










<!-- archived team-memory-card section -->
## lead · 代完成任务 task-252
### 代完成记录
authority: machine
- 代完成任务 task-252「前端独立测试常驻职责与首轮验收」（owner=dev-reviewer；主记忆段写入 owner 的卡）









## lead · 前端独立复核第二轮：task-248 补测
<!-- task-id: task-253 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-253「前端独立复核第二轮：task-248 补测」：.chorus/reviews/frontend/REV-task-248-round2.md, artifacts/frontend-tests/round2/fe-round2.json
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_update 失败：Error: evidence sha256 must be 64 lowercase hex characters, got "7a0e4c6744b7882762766d55d3a1a83b7059ebd3cda42abb9206b48cbee cde1b"
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）









<!-- archived team-memory-card section -->
## lead · 证据定位三个非阻塞 UX 小修
<!-- task-id: task-254 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-254「证据定位三个非阻塞 UX 小修」：artifacts/frontend-tests/task254/fe-task254.json, artifacts/frontend-tests/task254/screenshots/task254-1280-excerpt-unique-notice.png, artifacts/frontend-tests/task254/screenshots/task254-1280-locate-line-cleared.png, artifacts/frontend-tests/task254/screenshots/task254-1280-unsafe-path-notice.png
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
（本段会话没有记录到失败的调用）
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）









<!-- archived team-memory-card section -->
## lead · 旧证据按章节标签定位
<!-- task-id: task-255 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-255「旧证据按章节标签定位」：artifacts/frontend-tests/task255/fe-task255.json, artifacts/frontend-tests/task255/screenshots/task255-1280-section-heading.png
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_update 失败：Error: only an in-progress task can complete
- 工具 team_task_get 失败：Error: team task "task-256" not found
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）









<!-- archived team-memory-card section -->
## lead · 设计：已决未落地拍板更正
<!-- task-id: task-256 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-256「设计：已决未落地拍板更正」：docs/architecture/agent/decision-resolution-amendment.md, docs/architecture/agent/README.md
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 edit 失败：Error: cannot modify "D:\AAA_Project\Chorus\docs\architecture\agent\decision-resolution-amendment.md": file has not been read — read the file, then retry
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）









<!-- archived team-memory-card section -->
## lead · 实现：已决未落地拍板更正
<!-- task-id: task-256 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-256「实现：已决未落地拍板更正」：artifacts/frontend-tests/task256/fe-task256.json, artifacts/frontend-tests/task256/screenshots/1280-notlanded-form.png, artifacts/frontend-tests/task256/screenshots/960-inprogress-confirm.png, artifacts/frontend-tests/task256/screenshots/1280-landed.png
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_update 失败：Error: only an in-progress task can complete
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）









<!-- archived team-memory-card section -->
## lead · S2-2：五屏 MVP UI（Workspace/Team/Tasks/Command/Timeline）
<!-- task-id: task-29 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-29「S2-2：五屏 MVP UI（Workspace/Team/Tasks/Command/Timeline）」：（未绑定产物）
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_update 失败：Error: only an in-progress task can complete
- 工具 team_task_update 失败：Error: team task "task-29" is owned by another member
- 工具 team_task_update 失败：Error: team task "task-85" is blocked
- 工具 team_task_update 失败：Error: team task "task-251" is blocked
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）









<!-- archived team-memory-card section -->
## lead · 实现：VS Code Shell P0（7 nav、Files 顶级、Workspace Overview）
<!-- task-id: task-84 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-84「实现：VS Code Shell P0（7 nav、Files 顶级、Workspace Overview）」：（未绑定产物）
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_update 失败：Error: only an in-progress task can complete
- 工具 team_task_update 失败：Error: team task "task-29" is owned by another member
- 工具 team_task_update 失败：Error: team task "task-85" is blocked
- 工具 team_task_update 失败：Error: team task "task-251" is blocked
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）









<!-- archived team-memory-card section -->
## lead · B4：EXP-002 真机对照测量与独立复核
<!-- task-id: task-214 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-214「B4：EXP-002 真机对照测量与独立复核」：（未绑定产物）
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_update 失败：Error: only an in-progress task can complete
- 工具 team_task_update 失败：Error: team task "task-29" is owned by another member
- 工具 team_task_update 失败：Error: team task "task-85" is blocked
- 工具 team_task_update 失败：Error: team task "task-251" is blocked
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）









<!-- archived team-memory-card section -->
## lead · 记录用户 L6 盲评结果
<!-- task-id: task-223 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-223「记录用户 L6 盲评结果」：（未绑定产物）
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_update 失败：Error: only an in-progress task can complete
- 工具 team_task_update 失败：Error: team task "task-29" is owned by another member
- 工具 team_task_update 失败：Error: team task "task-85" is blocked
- 工具 team_task_update 失败：Error: team task "task-251" is blocked
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）









<!-- archived team-memory-card section -->
## lead · B4 v0.7 最终复核与 verdict
<!-- task-id: task-226 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-226「B4 v0.7 最终复核与 verdict」：（未绑定产物）
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_update 失败：Error: only an in-progress task can complete
- 工具 team_task_update 失败：Error: team task "task-29" is owned by another member
- 工具 team_task_update 失败：Error: team task "task-85" is blocked
- 工具 team_task_update 失败：Error: team task "task-251" is blocked
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）









<!-- archived team-memory-card section -->
## lead · B3 citation 正式 evidence envelope
<!-- task-id: task-229 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-229「B3 citation 正式 evidence envelope」：（未绑定产物）
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 team_task_update 失败：Error: only an in-progress task can complete
- 工具 team_task_update 失败：Error: team task "task-29" is owned by another member
- 工具 team_task_update 失败：Error: team task "task-85" is blocked
- 工具 team_task_update 失败：Error: team task "task-251" is blocked
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）








