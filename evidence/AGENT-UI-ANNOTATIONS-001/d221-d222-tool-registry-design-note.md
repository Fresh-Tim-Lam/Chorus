# D-221 / D-222 设计解读短注 — 独立工具注册表与 T-0024 关闭纠错

> **用途**：为 2026-11-26 用户纠正留痕，指向 ADR 0029 与独立工具目录草案；记录领域模型变更与验收纠错，不作为实现或验收证据。
> **用户原话**（登记于 [`t0024-closure-correction.md`](t0024-closure-correction.md)）：`没有看到未声明。tools 就是底层能力的砖块：read / write / edit / grep 以及 Chorus 封装的 evidence / decision / task 等。tools 不依赖某个角色，是独立的；可以自由拼装 role、给它选能力。`
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-221（tools 独立能力砖块 / role 自由组合）、D-222（T-0024 关闭无效）。
> **设计**：[`../../docs/design/0029-tool-registry.md`](../../docs/design/0029-tool-registry.md)；**目录草案**：[`../../team/tools.json`](../../team/tools.json)（`chorus/tool-registry/v1`，全部 `verification: declared`，非 runtime-verified）。
> **时间 / owner / 任务**：2026-11-26，team-architect，T-0025 / D-221 + D-222。

## 职责

两条纠正分别落位：① tools 改为独立一等目录（primitive: read/write/edit/grep；chorus-wrapped: evidence/decision/task），角色只引用工具 ID，UI 展示 = `agent.role → toolIds → registry` 展开；② T-0024 的 L6 通过结论无效，其 completed 与 tools 批注 resolved 不得作为后续实现通过依据，L5/L6 必须重做。

## 边界

- 只设计、不实现；未改产品代码 / CSS / 测试 / todo / 任务状态 / 索引。
- `team/tools.json` 的 7 条工具全部声明态；`roleBindings` 为 illustrative 草案，不写角色契约、不接 UI。
- 不展示协议、团队架构图、工具调用过程；不复用 D-212 声明式示意边；不新增顶层页签或 API。
- 四态仍为 present / explicit-none / unknown / failed；`unknown ≠ none`、`failure ≠ empty`、`declared ≠ runtime-verified`；unknown 须给原因，不生成假工具项。

## 设计取舍

schema 把 `source`（声明出处）与 `verification`（是否有运行证据）拆成正交字段，避免旧 `AgentTool` 把「声明」与「验证」混为一谈；初始目录只收用户点名的 7 个砖块，不擅自扩张；角色绑定示意放 `tools.json` 的 `roleBindings` 并标注非权威，权威绑定未来归 `team/roles/manifest.json` 的 `toolIds`；迁移分 M0–M4 独立任务、逐步可回退，旧 `agent-tools.js` 导出面先保留以降回归。

## 依赖

`todo/decisions.md` D-217 / D-218 / D-221 / D-222、`t0024-closure-correction.md`、ADR-0027（role-owned 模型被 0029 覆盖，保留为历史）、`src/desktop/renderer/shell/content/agent-tools.js`、`team/roles/manifest.json`（只读核对：12 角色无 `tools` 字段）。评审：design-lead + visual-designer + dev-reviewer；L5 真实 GUI、L6 用户点检由 Lead 组织，Agent 不得替代。

## 约束

- 本注 append-only，不覆盖 `t0024-closure-correction.md` 已登记原话；索引补登由 Lead 处理。
- Q1（注册表 owner）、Q3（绑定位置）、Q8（L6 重做方式）等开放问题在 M1 实现前须拍板；未拍板前不得把草案当授权配置。
- 任何「用户看到了 unknown 状态」的结论必须由 L5 截图/日志 + L6 明确点检支撑；用户回答验收清单不等于看到了状态。
- 本注为设计留痕，不是实现或验收证据；提交带 `Decision:` / `Why:`（不变量 L10）。
