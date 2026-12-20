# 开发团队协作与组织模型 v0（2026-11-20）

> **状态**：提议 v0（team-architect，task-138）——**不是现行契约 / 历史提案**。2026-12-20 注：角色、写域与 owner 现行唯一口径见 [`AGENTS.md`](../../../AGENTS.md) §2.1 + [`team/roles/manifest.json`](../../../team/roles/manifest.json) + [`team/module-owners.md`](../../../team/module-owners.md)；本文件的旧写域表（如 Lead 写 `docs/`、todo-curator 写 `docs/working/`）已被取代，不得作为派发依据。
> **用途**：定义开发团队的职责拓扑、角色/写域、动态契约 owner、1–2 并行上限、fresh context、契约文件为事实源、退出/收口/冲突升级、通信与上下文治理，并严格区分“当前可执行”与“Chorus 规划”。
> **目标读者**：用户、Lead、所有成员、后续接任的组织 owner。
> **关联**：[`team-organization-audit.md`](team-organization-audit.md)（事实与证据）、[`contract-owners.md`](contract-owners.md)、[`direct-user-channel.md`](direct-user-channel.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §0.5/§3/§6、[`../../design/0018-fast-slow-leadership-and-requirement-triage.md`](../../design/0018-fast-slow-leadership-and-requirement-triage.md)、[`../../design/0021-dialectical-review-and-feedback.md`](../../design/0021-dialectical-review-and-feedback.md)。

## 1. 目标与原则

模型要同时满足三件事：**不靠一个超人**、**不让上下文撑爆**、**不把提案写成现状**。

1. **用户是最终权威**；Lead 是唯一当前首屏与用户主通道（DSH 限制，见 direct-user-channel）。
2. **组织语义有专门 owner**（team-architect），但**派单/验收/发布/kill switch 仍归 Lead**；组织 owner 产出模型与登记，Lead 执行。
3. **每个契约同一时刻有且只有一个语义 owner**；契约变更要落到文件（不变量 L10），聊天口头裁决无效。
4. **一个写域同一时刻只有一个写者**；跨域写必须换 owner 或走 borrow 声明。
5. **上下文预算是一等约束**：单任务默认只读“契约文件 + 文件夹 README + 任务卡 + 少量证据”，不为省事加载全史。
6. **fresh context 优先**；连续性靠文件与决策索引，不靠继承聊天记录。
7. **没有 ghost owner**：任务关闭/成员退役必须完成契约交接与证据归档（不变量 L3）。
8. **不确定就标**：`现状` / `可执行` / `规划` / `未验证` 四类标签必须显式，不把规划写成已实现。

## 2. 责任拓扑（v0 提议）

```text
用户（最终拍板：需求/优先级/不可逆操作/验收 L6）
  │ 对话（当前 DSH：Lead 是唯一传输层）
  ▼
Lead（协调层：分类→派单→门禁→验收→发布；不重写成员原文）
  │ 任务卡（写域/契约 owner/验收/证据）
  ├── team-architect（组织语义 owner：拓扑/角色/写域/契约登记/通信与上下文规则/直通通道设计；只写 docs/architecture/team/）
  ├── design-lead（设计契约 owner：UI/控件/布局/状态机/品牌设计评审；写 docs/design/brand/）
  ├── visual-designer（视觉资产 owner：图标/插画/视觉资产；写 artifacts/brand/）
  ├── dev-implementer（产品实现 owner：src/tests；按模块片区）
  ├── dev-reviewer（独立评审 owner：.chorus/reviews/；不写实现）
  ├── todo-curator（需求/原话档案 owner：todo/、docs/chronicle/、docs/working/）
  ├── slow-leader（低频顾问：overview、架构/需求分析、上游反题；不派单、不当关卡）
  └── 专项小组（如 memoria-port）：临时编制，任务结束即退役
```

### 2.1 职责表（谁做什么 / 不做什么）

| 角色 | 唯一负责（owner） | 明确不做 | 写域 | 上下文预算 |
|---|---|---|---|---|
| **用户** | 需求、优先级、不可逆操作、L6 点检 | 不替 Agent 做执行细节 | — | — |
| **Lead** | 分类、派单、门禁亲跑、验收、发布、kill switch、用户主通道（当前） | 不重写成员回复；不替设计/组织 owner 做专业判断 | `team/`、`todo/`、`docs/`（组内除 team/ 与 working/）、`.chorus/` | 高（必须最省：默认 overview 摘要 + 决策表 + 当前任务板） |
| **team-architect** | 团队拓扑/角色/写域/契约 owner 登记/通信与派发规则/上下文预算规则/成员直通通道设计 | 不派单、不验收、不改产品代码/AGENTS/品牌；不替 design-lead/slow-leader 表态 | `docs/architecture/team/` | 中：审计事实 + 组织文档，不读全部设计正文 |
| **design-lead** | 前端设计体系（控件/组件/布局/状态机/Decisions 交互）、品牌与设计评审 | 不做团队组织裁决、不写实现代码、不接管视觉资产生产 | `docs/design/brand/`、`artifacts/design/` | 中高：设计规范 + 当前 UI 任务；不读产品 runtime 全文 |
| **visual-designer** | 视觉资产（图标/插画/决策卡视觉/动效） | 不做交互规范裁决、不写产品代码 | `artifacts/brand/` | 中：brief + 资产清单 + 评审意见 |
| **dev-implementer** | 产品实现、模块 README、文件粒度 | 不改契约语义、不替 reviewer 出 verdict | `src/`、`tests/`、`artifacts/` | 高但需切片：单任务 ≤1 模块 + 相关测试 |
| **dev-reviewer** | 独立评审、反例探针、verdict | 不写实现、不因作者自评放行 | `.chorus/reviews/`、`artifacts/` | 中：评审对象 + 检查单 + 契约文件 |
| **todo-curator** | 需求/待办规划、用户原话时间戳档案 | 不做需求裁决、不改用户原话 | `todo/`、`docs/chronicle/`、`docs/working/` | 低：原话 + 计划模板，不读实现 |
| **slow-leader** | 低频第二意见：overview 事实、架构/需求分析、上游反题、漂移识别 | 不派单、不当下游异议关卡、不逐条回用户、不做常驻首屏 | `docs/architecture/`（`team/` 除外）、`docs/design/`、`docs/requirements/`（Lead 批准）、`docs/slow-leader/` | 高但**低频**：从 overview + 相关文档重建，不跟用户消息更新 |
| **专项小组**（临时） | 专项目标（如 Markdown AST 移植） | 不扩张写域、不转常驻 | 任务卡声明 | 低：只读专项契约与目标模块 |

> 说明：`docs/architecture/` 的 owner 在 `team/module-owners.md` 是 slow-leader；本模型**只从其中切出 `docs/architecture/team/` 给 team-architect**，其余仍归 slow-leader。这是一个需要 Lead 在 module-owners 中登记的**显式 carve-out**，不是静默改 owner。

## 3. 动态契约 owner（核心机制）

**定义**：契约 = 一套会被多方依赖、变更需要有人负责语义一致性的规则/接口/资产规范。例如：UI 状态机规范、`AGENTS.md` 派发不变量、评审协议、`arch/*.cvn.yaml`、模块 README 边界、团队组织模型、用户原话档案格式。

**登记**：每份契约在 [`contract-owners.md`](contract-owners.md) 登记 `契约 / 语义 owner / 写者 / 评审者 / 事实源路径 / 状态`。登记表是**语义索引**，不替代事实源本身。

**动态指派**（每次建任务时由 Lead 执行，写入任务卡）：

```text
Contract owner: <成员 target>
Contract file: <workspace 相对路径>
Contract change: none | additive | breaking
Reviewer: <独立评审 target>
```

规则：

1. **按领域指派**，不按“谁有空”：设计契约→design-lead；产品实现契约→dev-implementer；评审协议→dev-reviewer；需求/原话格式→todo-curator；团队组织→team-architect；架构 overview→slow-leader；版本/发布→用户+Lead。
2. **1–2 上限**：同一 owner 同时“正在变更”的契约数 ≤2；超出必须排队或转交。这里“正在变更”指有 in-progress 任务且 `Contract change != none`。
3. **语义 owner ≠ 实现者**：owner 批准语义变更；实现可以由别人做；breaking change 必须有独立 reviewer 且 Lead 门禁。
4. **冲突**：两个任务要改同一契约语义 → Lead 串行化；无法裁决 → 升 Lead 裁决；涉及用户可见范围/风险 → 升用户（0021 material dissent）。
5. **交接**：owner 退役/转域前，必须把契约登记行的 owner 改到接任者，并在任务卡写 `Contract handoff: <path>`；未交接不得退役（不变量 L3）。
6. **事实源优先级**：契约文件 > 决策索引 > 任务卡 > 聊天。冲突时以文件为准，但文件必须能指到证据/决策；文件不可读则视为契约缺失。

## 4. 并行上限与写域纪律

### 4.1 上限（v0 提议，需用户/Lead 拍板）

| 约束 | 值 | 说明 |
|---|---|---|
| 每 owner 同时 **写** 的契约数 | ≤2 | 见 §3 规则 2 |
| 每 owner 同时 in-progress 任务 | 1（推荐）～2（上限） | 超 2 时 Lead 必须拆分/排队；burst 需记录理由+时限 |
| 全局 in-progress 任务 | ≤4 | 保护 Lead 验收带宽与评审带宽；超出则排队 |
| 同一文件夹单写者 | 硬约束 | 两人写同一目录（无 carve-out）必须换人/串行；write_scopes 重叠即排队（不变量 L1） |
| 新成员冷启动 | 1 个任务 | 首个任务只做 bounded 切片，不并行 |

> 当前反例（2026-11-20 快照）：dev-implementer 有 3 个 pending 且 task-84/85 scope 重叠；design-lead 有 2 个 pending。模型生效后由 Lead 重排，不由 agent 自行抢单。

### 4.2 上下文治理（避免撑爆）

1. **单任务读预算（软规则）**：契约文件 ≤1 + 文件夹 README ≤2 + 任务卡 + 证据 ≤10 个；超出需在任务卡写“为什么必须读”，否则先找 owner 要摘要/指针。
2. **禁止全史加载**：不读全部聊天记录、不读全部设计文档、不读别的成员记忆卡全文（除非任务明确要求审计）。
3. **fresh context**：新任务/新成员用 fresh spawn；上下文只来自“任务卡 + 契约文件 + 目录 README + 记忆卡（带‘先验证再采信’）”。
4. **记忆卡是提示不是事实**；overview 有 `last_verified_at`；冲突时回源（代码/任务板/chronicle/决策）。
5. **一种上下文只留一个事实源**：用户原话只在 chronicle；决策只在 `todo/decisions.md`；指标只在 `.chorus/metrics.yaml`；组织语义只在本目录。其他地方只放摘要 + 指针。
6. **压缩后的回答**：先重查任务板/审计/git log，不凭记忆（不变量 L7；`docs/requirements/context-recovery.md`）。

## 5. 生命周期：spawn → 执行 → 收口 → 交接/退役

| 阶段 | 要求 | 检查点 |
|---|---|---|
| **spawn 前** | 先建任务并声明 `write_scopes`/`domain`/`contract owner`/`mode`；与存活成员写域重叠则排队 | 不变量 L1、L9；派发日志 `lead-spawn` 行带 mode/task |
| **spawn** | fresh context；注入任务卡 + 记忆卡指针（不注入全文历史）；明确“完成即回报 + 证据路径” | 成员知道自己的 role/write scope/契约 owner 边界 |
| **执行** | 只写自己写域；跨域先走 borrow（P-A）或 Lead 改派；契约变更先找 owner 批准 | 无并发写同文件；契约变更留痕 |
| **收口（complete）** | 任务卡填 evidence（workspace 相对路径）；契约文件已更新；记忆卡生成；报告“做了什么/证据/失败/剩余风险” | 不变量 L3；契约登记行状态更新 |
| **交接** | owner 转域/退役前，契约登记行转给接任者，任务同轮收口；留下“下一个人从哪开始” | 不变量 L3；无幽灵 owner |
| **退役** | 无 open 任务；契约已交接；派发日志 `lead-verdict` 行；记忆卡归档 | 插件 fail-closed 规则；Lead ruling section |

**退出/收口失败**：证据缺失、契约未更新、owner 未交接 → 任务不算完成；Lead 直接 reopen，不“先关闭再补”。

## 6. 通信拓扑与派发（当前）

- 默认 **hub**（AGENTS §7.7 M6=off）：所有协调经 Lead；跨组必须经 Lead。
- 组内 peer 直连仅在同 group 且任务明确需要时启用，且要留痕（`team_peer_mute` 可熔断）。
- **派发记录**：`team/dispatch-log.jsonl` 必填 `ts/actor/phase/target/desc`；spawn 带 `task/mode`，done 带 `evidence/verdict`；宿主缺字段时 Lead 必须追加 `lead-spawn`/`lead-verdict`（AGENTS §3）。
- **消息预算**：R1 ≤6 条/任务；同一决定转述 ≤1 次；02/0018 的 C0–C4 通道规则继续有效。
- **成员→用户**：当前没有直连能力；Lead 转发必须**原样 + 标注**，不得改写（硬需求，见 [`direct-user-channel.md`](direct-user-channel.md)）。

## 7. 冲突与升级

| 冲突类型 | 处理 | 升级 |
|---|---|---|
| 写域重叠 | 任务建时拒绝/排队；已在跑则 Lead 停止一个或改派 | Lead |
| 契约语义冲突（两份文件矛盾） | 语义 owner 裁决；更新登记 + 文件；写 `Decision:/Why:` | Lead；涉及用户可见范围→用户 |
| 实现不可行/成本超预期 | 下游挑战（0021 §4）：≤1 页证据 → 直连 Lead（当前）/直连用户（规划） | Lead 记录采纳/修改/拒绝理由 |
| 评审 request-changes/block | 必须让 Lead 看到；不静默吞；修完复审 | Lead；R2+ 用户确认 |
| 角色边界争议（谁该做） | 回到本模型 §2/§3；登记表为准；无登记则 Lead 指派 | 用户（如果改变角色/编制） |
| 不可逆/安全/合规 | 停止；Lead 给回滚方案；用户拍板（不变量 L5） | 用户 |

## 8. 当前可执行 vs Chorus 规划（严格分开）

### 8.1 当前 DSH 可执行（人工/Lead 执行，不依赖 Chorus 代码）

1. 采纳本模型作为派单/评审参考（Lead 在任务卡写 `Contract owner:`/`Contract file:`）。
2. 角色/写域按 §2 执行；design-lead 不再接组织任务；slow-leader 只做顾问/分析，不当下游关卡。
3. 1–2 并行上限与写域排队由 Lead 人工执行（任务板 write-scope advisory 只作提示）。
4. 成员回复由 Lead 原样转发 + 标注（格式见 direct-user-channel §3）。
5. roster 三源同步 + `lead-spawn`/`lead-verdict` 行补齐（Lead 同轮执行）。
6. 采用 [`contract-owners.md`](contract-owners.md) temp 登记表并每周/每阶段审计一次。
7. 处理 pending `task-137`（design-lead 的组织辩证分析）后，把其结论纳入本模型 v1。

### 8.2 Chorus 规划（未实现，不得写成现状）

| 能力 | 内容 | 依赖/状态 |
|---|---|---|
| 组织规则机器化 | 任务卡 schema 增加 contract owner/并行计数/写域锁；违规拒绝 | Chorus 任务板/daemon；未排期 |
| 派发审计命令 | `chorus audit` 检查 A1–A3/A7（spawn mode/task、done evidence、幽灵 owner） | AGENTS §5 待实现 |
| Team plugin 契约声明 | `team/plugin-contract.json` + `team/protocols.json`（协议 id/版本/owner/检查） | 契约 v10 已声明（33 项）；protocol registry 仍未配置，保持 v8 行为 |
| 契约 owner 注册表运行时化 | 登记表 → 持久 JSON + CAS/lease + 交接事件 | Chorus 规划 |
| 上下文预算遥测 | 每任务读取量/上下文长度/压缩次数，超限告警 | Chorus 规划 |
| 团队组织可视化 | 0016 的 Team 屏/图（roles/write scopes/任务归属） | 0016 提议，未实施 |
| 成员→用户直连通道 | 身份/权限/审计/预算/离线处理 | 见直接通道文档；依赖 D28 6 角色迁入 |

> 任何“已实现”声明必须附代码/测试/真实证据；本表之外不得口头宣称。

## 9. 待用户/Lead 裁决（v0 阻塞项）

| # | 问题 | 建议 | 影响 |
|---|---|---|---|
| Q1 | 是否采纳“team-architect 管组织语义、Lead 管派单/验收”的分工？ | 采纳；否则组织结论仍会被 Lead 覆盖 | 决定本目录是否升为契约 |
| Q2 | 是否接受“每 owner 写 ≤2 契约、in-progress ≤2、全局 ≤4”？ | 采纳为 P0 人工规则；burst 需 Lead 记录 | 吞吐 vs 上下文保护 |
| Q3 | roster 的**唯一语义事实源**放哪？ | `AGENTS.md` 为准（契约），`.chorus/workspace.json` 为运行时投影，module-owners 为片区视图；三者同轮同步 | 消灭四源漂移 |
| Q4 | 是否立即执行“Lead 转发成员回复必须原样+标注、不得改写”？ | 立即执行（硬需求）；0019 的翻译责任改为成员用户面输出 + Lead 标注 | 决定 DSH 过渡期行为 |
| Q5 | task-137 的归属与时效？ | 指派 design-lead 完成后，其结论纳入 v1；不代写 | 组织模型能否闭环 |
| Q6 | 是否允许 team-architect 在需要时写 `team/`（派发日志/契约声明）？ | 暂不；先由 Lead 执行，避免写域扩张 | 写域边界 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版（team-architect，task-138）：责任拓扑、角色/写域矩阵、动态契约 owner、并行/上下文规则、生命周期、通信、冲突升级、当前可执行 vs Chorus 规划、Q1–Q6。 |
