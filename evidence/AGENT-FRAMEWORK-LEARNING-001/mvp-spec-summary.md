# MVP 规格摘要（5 分钟版）：双视图 + agent tool 编辑 + 新 generation 记忆

> **用途**：把 D-277 拍板与 T-0083 规格压缩成 5 分钟可读摘要：你定了什么、规格怎么落、最关键的三件事（tool 定性、apply 时机、记忆连续性）、还剩什么要你拍板。
> **目标读者**：用户（主要）、Lead（转达）。
> **关联文档**：[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md)（完整规格）、[`mvp-decisions-d277.md`](mvp-decisions-d277.md)（你的原话）、[`../../todo/decisions.md`](../../todo/decisions.md) D-215 / D-221 / D-277。
> **状态**：摘要 v1（2026-11-30，agent-framework-mentor，T-0083）；未实现，不改代码/决策/任务状态。

## 一、你拍板的 5 件事（D-277）

1. 编辑定义，并**应用到运行态**（不是只存声明）。
2. **团队架构视图 + 个人框架视图，两个都做**。
3. MVP **不做人工编辑器**，只暴露接口给 agent；人通过 agent 间接改。
4. apply 时机：**目标 agent 待命才立即生效**；要说明**记忆连续性**。
5. 个人框架 MVP 单元：**身份画像 + tools + 上下文必读 + 工作循环/验收 + 记忆卡**。

## 二、最关键的一个回答：这个接口是 tool，且是「封装型工具组」

你问「这个应该叫 tool 吧？」——**是，但要限定**：

- **是 Tool**：模型可调用、有 schema、有副作用（apply 会改定义/运行态），符合 D-221。
- **是 chorus-wrapped tool**（D-221 的「Chorus 封装的底层能力砖块」），不是 read/write/grep 这类 primitive。
- **是「粗组 + 细操作」**（D-223）：一个组下面挂 `read / propose / apply / rollback` 四个操作。
- **不是 Skill**（Skill 是知识，不执行）、**不是 Capability**（Capability 是对外承诺，不是原子接口）、**不是角色字段**（D-221 明确 tools 独立，角色只引用 tool ID）。
- **两个视图不是 tool**：视图是只读投影；tool 是 agent 用来读/改的接口。

> 具体英文/中文 ID 还没定（候选 `chorus.framework.*`）；这属于工具注册表命名，留给你和 Lead 拍（问题 5）。

## 三、两个视图长什么样（只读）

**团队架构视图**：
- 团队身份与状态、角色模板（12 角色）、成员行（身份/角色/域/组/阶段/运行状态/模型）、tools 摘要、任务与派发入口、协议注册表状态、完整性告警（如 roster 四源漂移）。
- 当前能算的字段先做；**组/配额、拓扑边、generation 是规划字段**，视图会标 `unknown/planned`，不画假数据。

**个人框架视图**（按你定的五单元）：
- **身份画像**：agent id/名字/角色/画像/域/阶段/generation；
- **tools**：绑定来源（agent/role-template/absent）、toolIds、展开细项、审批、最高风险；
- **上下文必读**：requiredReads、common reads、记忆卡引用、缺失项；
- **工作循环/验收**：触发、步骤、停止条件、交接、验收标准、证据要求、评审人（当前多为文字引用，结构化是规划）；
- **记忆卡**：路径、摘要、权威段、注入到哪一代、状态。

> 两个视图都只读；MVP 没有任何「编辑/保存」按钮。

## 四、apply 怎么工作（关键规则）

```text
read → propose（校验 + diff + 暂存，不改运行态）→ 用户批准（approvalRef）→ apply → 验证/审计
```

- **没有人工编辑器**：apply 只能由 agent 调 tool 发起；人通过对话给批准。
- **idle 才立即生效**：机器判据 = 成员 phase=active + 运行态 inactive + 无 owned in-progress 任务 + 无 pending inbox（宿主无该能力时记 `not-exposed`）+ 无 apply 锁；**任一 unknown 视为不 idle**（fail-closed）。
- **不 idle 就拒绝**（MVP 不排队）；返回 `TARGET_NOT_IDLE` 并附证据。
- **两类变更**：
  - 团队分配类（域/组等）→ 原地改，**同一 session、同一记忆**；
  - 个人组成类（画像/tools/上下文/工作循环）→ **新 generation**（见下）。
- **审计**：每次 propose/apply/rollback 追加一条记录（diff hash、审批、idle 证据、结果、新版本/新 generation）。
- **回滚**：apply 失败自动回滚；手动回滚要审批；旧 generation/session/审计**永不删除**。
- **审批有两关**：① 工具绑定审批（D-230，已有）；② 具体变更审批（approvalRef）——第二关是对 D-230 的补充，需用户/Lead 另立决策确认后才算生效（问题 4）。

## 五、记忆连续性：同一身份 + 新 generation（提案）

```text
agent 身份（id/名字）不变
  └── generation g0 → g1 → g2 ...
        每次改「个人组成」+1；旧 generation 退役但保留 session/记忆卡
```

- **不是同一个 session 热改**：DSH 的 preset/model 在会话创建时固定，热改会让同一 session 前后组成不一致。
- **不是新 agent**：id/名字/角色身份保留。
- **不默认 fork/分支**：fork 适合并行探索，不作为改框架后的默认语义（后置）。
- 新 generation 的「记忆」= **记忆卡快照 + 有界最终状态摘要 + 必读清单**，不注入完整旧对话（fresh context）。
- 改记忆卡：**当前 agent 不会立刻变**；新卡对下一个 generation 生效，当前 session 不重写。
- 回滚：默认「前向回滚」（用旧定义造新 generation）；旧 session 只审计保留。

## 六、与 D-215 的关系：MVP 不冲突、不需要改

- D-215 管的是「工作流」页：只读查看/筛选/缩放/悬浮详情，不写回、不派发、不冒充 FSM。
- MVP 的编辑只在 **agent tool 面**；两个视图只读；工作流页原样不动。
- 只有未来把编辑搬进工作流页（图上直接改），才需要显式 supersede D-215 的 6 条条款（规格 §E.2 已列），**本轮不自行改**。

## 七、还剩 5 个问题要你拍板

| # | 问题 | 默认（若你不另行指定） |
|---|---|---|
| Q1 | 「团队」指开发团队（DSH 过渡团队）还是运行时任务团队 `chorus-dev`？ | 先做开发团队；`chorus-dev` 复用同一 schema |
| Q2 | 目标不 idle 时 apply 怎么办：拒绝 / 排队到 idle / 下次 spawn？ | 直接拒绝（`TARGET_NOT_IDLE`），不排队 |
| Q3 | 记忆连续性确认「同一身份 + 新 generation」？回滚用旧 session 复活还是前向回滚？ | 同一身份 + 新 generation；回滚默认前向回滚 |
| Q4 | 审批粒度：所有 apply 都要 approvalRef，还是只有高风险字段？记忆卡（P2）要不要？ | T1/T2/T3/P1 要 approvalRef；P2 可审计但暂不强制 |
| Q5 | 工具命名/粒度：一组 `chorus.framework` 四操作，还是拆 team/personal 两组？ID 现在定吗？ | 一组四操作；ID 可后定 |

## 八、MVP 明确不做

人工编辑器/图编辑、正式 FSM、非 idle 自动排队、agent 自改、并发 apply、skills/model/mode 编辑、任务板/派发日志编辑、跨团队编辑、自由文本生成定义、删除历史、直接改 JSON 定义文档、watch 自动 apply、**双权威/双写**（定义权威迁移完成前，未迁移字段不开放 apply）。

## 九、建议阅读顺序

1. 本摘要；
2. [`editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md) §0–§1（范围与结论）；
3. 同文 §A/§B（双视图 schema）；
4. 同文 §C（tool 定性）与 §D（apply/记忆）；
5. 同文 §E/§F（D-215 与剩余问题）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | 首版：D-277 摘要 + tool 定性 + 双视图 + apply/idle/记忆 + D-215 + 5 问 | agent-framework-mentor（T-0083） |
