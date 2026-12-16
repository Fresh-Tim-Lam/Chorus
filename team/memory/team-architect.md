# 记忆卡：team-architect

<!-- team-memory-card/v1 · bounded to 8 KiB · omitted 0 older section(s) · truncated: false -->

## team-architect · 团队组织与协作模型首版（team-architect）
<!-- task-id: task-138 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-138「团队组织与协作模型首版（team-architect）」：docs/architecture/team/README.md, docs/architecture/team/team-organization-audit.md, docs/architecture/team/operating-model.md, docs/architecture/team/contract-owners.md, docs/architecture/team/direct-user-channel.md
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
（本段会话没有记录到失败的调用）
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）



## team-architect · Chorus Concept Model v0：事件/协议/管道/skill/规范/Trigger/工作流
<!-- task-id: task-140 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-140「Chorus Concept Model v0：事件/协议/管道/skill/规范/Trigger/工作流」：docs/architecture/concepts/README.md, docs/architecture/concepts/concept-audit.md, docs/architecture/concepts/event-log-audit.md, docs/architecture/concepts/protocol-contract-spec.md, docs/architecture/concepts/pipeline-workflow-trigger.md, docs/architecture/concepts/skill-tool-agent-capability.md, docs/architecture/concepts/task-run-session-workitem.md, docs/architecture/concepts/intent-decision-design.md, docs/architecture/concepts/concept-registry.md, docs/architecture/README.md
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 write 失败：Error: cannot modify "D:\AAA_Project\Chorus\docs\architecture\README.md": file has not been read — read the file, then retry
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）


## team-architect · Lead 裁决
### Lead 裁决（下一个人该知道的 3 件事）
authority: lead
- v10 已生效：team/model-overrides.json 由 hy4-flash 改为 deepseek-flash，team/plugin-contract.json 升至 v10（33 项）。旧 inactive session 的 creation-time model 仍是 hy4-flash，不再唤醒；本次退役后同名重建以应用新模型。
- 新 generation 只承接 T-0068 的 v10 契约复核：验证 team/plugin-contract.json 的 33 项与 team_contract 接受状态，写域 .chorus/reviews；不改插件源码/产品代码。
- 历史 T-0068 v9 评审阻塞、D-268 runtime block 保留为审计；模型覆盖修复由 D-271 记录。

## team-architect · 退役豁免（Lead）
### 退役豁免（Lead）
authority: lead
- 豁免项：
- 理由：D-271 v10 model routing recovery: old inactive session retained creation-time hy4-flash and cannot be woken after provider mismatch; Lead ruling written to memory card; force waiver only covers legacy completed-task card sections, not Lead ruling.
