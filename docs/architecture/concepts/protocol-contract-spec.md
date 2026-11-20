# Protocol / Contract / Spec（约束三概念）

> **状态**：定义 v0（2026-11-20，team-architect，task-140）；逐项标 `已实现/仅文档/规划`。
> **用途**：把“协议、契约、规范”从互称的模糊词变成三层可判定对象：**Spec 描述、Contract 承诺、Protocol 交互**；并给现有 5 类“协议/契约”实例加限定词，消除同词异义。
> **目标读者**：Lead、契约 owner、评审员、运行时/daemon 实现者、所有写规范的人。
> **关联**：[`README.md`](README.md)、[`concept-audit.md`](concept-audit.md) §2.2、[`../team/contract-owners.md`](../team/contract-owners.md)、`team/protocols.json`（缺失）、[`../../conventions/review-protocol.md`](../../conventions/review-protocol.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §1。

## 0. 一句话区分

- **Spec（规范）**：**描述**“系统/产物应当是什么样”；可以只是文档，不一定有强制力。
- **Contract（契约）**：**承诺**“多方可以依赖什么”；有语义 owner、变更门禁、违反后果；通常由一份或多份 Spec 承载。
- **Protocol（协议）**：**交互规则**（谁在何时、以什么格式、对谁做什么、失败如何回应）；是 Contract 的一个子类（交互型契约），可机器校验、带版本。

> 关系：`Spec`（怎么说）→ `Contract`（承诺什么）→ `Protocol`（按什么格式交互）。三者不是同一层，不能互换。

## 1. Protocol（协议）

### 1.1 定义

> Protocol = 两个及以上主体之间的**交互规则**：消息/请求的形状、顺序、允许/拒绝语义、版本与兼容策略、失败/超时行为；有机器可判定的部分应尽量机器校验。

**是什么**：
- `Protocol（协作）`：Agent Teams 插件协议注册表（`team/protocols.json`，schema `team-protocols/v1`，id/version/enforcement/scope/owner/source）——**能力在宿主（v9），项目未配置**；
- `Protocol（传输）`：daemon HTTP `/api/*` 的请求/响应/状态码（`src/daemon/` 实现，`src/contracts/daemon-api.ts` 形状）；
- `Protocol（流程）`：评审流程（`docs/conventions/review-protocol.md`）——**流程规范，不是机器可执行协议**（命名冲突，见 §5）；
- `Protocol（通道）`：0018 的 C0–C4 消息通道规则（**仅文档**）；
- `Protocol（插件错误）`：runtime 错误分类里的 `protocol`（DSH SDK 协商错误）——**类别名，不是协议对象**（建议 namespace 化）。

**不是什么**：不是文档规范（Spec）；不是团队契约全文（Contract）；不是消息内容本身；不是“约定俗成”（必须可指到文件/schema）。

### 1.2 生命周期

```text
draft（提案/注册表 entry） → active（生效/被引用） → deprecated（保留兼容，声明替代） → removed（只读归档）
```

- **版本**：`<major>.<minor>`；major 不兼容（拒绝未知 major，`TEAM_PROTOCOL_VERSION_MISMATCH`）；minor 向后兼容；
- **owner**：协议 owner 负责语义与版本；注册表由 Lead 维护（`team/protocols.json` 在 Lead 写域）；
- **校验**：机器可判定约束（格式/必需证据）才允许 `enforcement:"refuse"`；不可判定的只能 `audit`（宿主 v9 能力）；
- **审计**：每次注册/校验/拒绝记录 audit 行（`protocol_result`）；drift 检查（source 指向 markdown 时）属**文档漂移审计**，不是语义真值。

### 1.3 状态与证据

| 实例 | 状态 | 证据 |
|---|---|---|
| Agent Teams 协议注册表（协作） | **能力在宿主；项目未配置** | `team_protocol_list` 返回 `configured:false`；`team_contract` v9 支持 |
| HTTP API 协议（传输） | **已实现** | `src/daemon/README.md`、`src/contracts/daemon-api.ts`、`tests/unit/*api*` |
| 评审流程“协议”（流程） | **仅文档约定**（无机器强制） | `docs/conventions/review-protocol.md` |
| C0–C4 消息通道（通道） | **仅文档约定** | `docs/design/0018` §3、`docs/design/0021` §4 |
| runtime 错误类别 `protocol` | **已实现（类别名）** | `src/runtime/runtime-errors.ts`（错误分类） |

### 1.4 什么时候必须升级为 Protocol

只有当**两个以上主体/进程/角色**要按同一规则交互，且**违反会产生可观察错误**时，才需要 Protocol；单文件内函数契约不需要。Protocol 必须有：id、版本、owner、消息 schema、错误/拒绝语义、兼容策略、校验方式。

## 2. Contract（契约）

### 2.1 定义

> Contract = 多方（人/角色/模块/系统）**可以依赖的承诺与责任**；有明确语义 owner、事实源文件、变更门禁（谁批/谁评审）、违反后的可见后果。

**是什么**（按实例限定）：

| 限定名 | 实例 | 事实源 | 状态 |
|---|---|---|---|
| `Contract（团队）` | 开发团队契约（不变量/验收/写域/证据） | `AGENTS.md`、`AGENT.md` | **已实现（人工核验）** |
| `Contract（任务团队）` | `mission contract`（Chorus 运行时任务团队契约） | 规划 | **规划中** |
| `Contract（意图）` | Intent Contract（实现前用户确认的范围/验收） | `docs/design/brand/intent-alignment.md` | **仅文档（门禁规划）** |
| `Contract（架构图示）` | C4/流程图示契约 | `arch/*.cvn.yaml`、`arch/README.md` | **已实现（Covenant check 0 error/0 warning）** |
| `Contract（模块 DTO）` | 跨模块 DTO/协议形状/纯校验 | `src/contracts/` | **已实现** |
| `Contract（owner 责任）` | 谁对哪份契约的语义负责 | `docs/architecture/team/contract-owners.md` | **仅文档（提议 v0）** |

**不是什么**：不是“愿望/计划”（没有承诺就不是契约）；不是单方说明（无多方依赖）；不是 Spec（Spec 可没有强制力）；不是 Protocol（Protocol 只覆盖交互子集）。

### 2.2 生命周期

```text
draft（提案） → active（生效，登记 owner + 事实源 + reviewer） → changed（版本/diff + 重确认） → superseded（保留，标替代）
```

- **变更门禁**：语义变更必须找 owner 批准；breaking change 必须有独立 reviewer；涉及用户可见范围/不可逆 → 用户拍板（参考 0021 material dissent、AGENTS L5）；
- **版本**：契约文件内记版本/日期/变更记录；协议型契约用 major.minor（见 §1.2）；
- **违反**：必须有可见后果（拒绝/校验失败/评审 block/回滚），否则只是 Spec；
- **事实源优先**：契约文件 > 决策索引 > 任务卡 > 聊天；文件缺失=契约缺失，不能靠记忆。

### 2.3 契约成立的 5 个必要条件（可检查）

1. 有**事实源路径**（且可读）；2. 有**语义 owner**；3. 有**变更门禁**（谁批/谁评审）；4. 有**违反的可见后果**；5. 有**版本/变更记录**。缺任一项 → 标为 Spec/提案，不叫 Contract。

## 3. Spec（规范）

### 3.1 定义

> Spec = 对“系统/产物应当是什么样”的**规范性描述文档**；它回答“怎么做才对”，但不自动等于可执行约束。

**是什么**：`docs/conventions/*`（目录/文档/命名/评审等规范性规范）、`docs/design/brand/frontend-system.md`（设计规范）、`docs/requirements/*`（路由/评测规则提案）、`AGENTS.md` §7（涌现层规则文本）。
**不是什么**：不是 Contract（除非有 owner/门禁/后果）；不是 Protocol（除非描述交互）；不是 Design Doc（Design Doc 回答“为什么这样设计”）；不是教程（guides 是操作指引）。

### 3.2 生命周期

```text
draft（提议/提案） → active（生效并进索引） → deprecated（保留，标废弃原因/替代） 
```

- 规范生效需要：进父目录 README 索引 + 指定 owner（或明确“Lead 代”）；没有 owner 的规范视为**提案**；
- 规范与实现冲突：以事实源（代码/数据/契约）为准，但必须**修规范或登记漂移**，不能两边都留着；
- 机器可检查的规范应转成脚本/检查项（如 `check-layout`、`check-granularity`），否则标“人工核验”。

### 3.3 状态与证据

| 规范 | 状态 | 证据 |
|---|---|---|
| `docs/conventions/`（目录/文档/命名/日志/元规则） | **已实现（部分机器检查）** | `docs/conventions/*`、`scripts/check-layout.mjs` |
| 评审流程规范 | **仅文档**（M4 off，无机器强制） | `docs/conventions/review-protocol.md` |
| 设计规范（前端/品牌） | **仅文档**（设计评审为人工） | `docs/design/brand/frontend-system.md` |
| 需求路由/人话规范 | **仅文档（提案）** | `docs/requirements/*`（README 标 candidate） |
| 涌现层规则（AGENTS §7） | **已实现（文本契约，机器检查待补）** | `AGENTS.md` §7、`.chorus/metrics.yaml` |

## 4. 三者对比（判定表）

| 维度 | Spec | Contract | Protocol |
|---|---|---|---|
| 核心问题 | 应当是什么样 | 多方承诺什么 | 如何交互/失败如何回应 |
| 强制力来源 | 规范/评审/习惯 | owner + 门禁 + 后果 | 注册表/校验/拒绝 |
| 是否必须有多方 | 否 | 是（≥2 方依赖） | 是（≥2 主体交互） |
| 机器可判定 | 部分（可转检查） | 部分（评审/门禁） | 尽可能（schema/版本/错误） |
| 版本要求 | 文档版本/变更记录 | 语义版本 + 变更记录 | major.minor + 兼容策略 |
| 生命周期 | draft→active→deprecated | draft→active→changed→superseded | draft→active→deprecated→removed |
| 典型事实源 | `docs/conventions/*`、`frontend-system.md` | `AGENTS.md`、`arch/*.cvn.yaml`、`src/contracts/` | `team/protocols.json`、HTTP API |
| 违反后果 | 评审意见/漂移 | 拒绝/block/回滚 | 拒绝请求/错误码 |

**判定口诀**：能写成“检查项 + 拒绝/回滚”的，往 **Protocol/Contract** 靠；只能写成“应该/建议”的，是 **Spec**；既没有 owner 也没有门禁的，只是**提案**，不是三者的任何一个。

## 5. 现存的命名冲突与处理（不许再含糊）

1. `docs/conventions/review-protocol.md` 叫 “protocol”，但它是**流程规范（Spec）**，没有机器可执行的消息/拒绝语义 → 引用时写 `Protocol（流程/评审）`，并建议未来改名 `review-process.md`（文件改名属 Lead/评审协调员，本目录不改）。
2. `arch/*.cvn.yaml` 叫“图示契约” → 是 Contract（架构图示），不是 Protocol；引用写 `Contract（架构图示）`。
3. `src/contracts/` 是 **DTO/协议形状** → 它同时是 `Contract（模块）` 和 `Protocol（传输）` 的一部分，引用时按用途限定。
4. `team/protocols.json` 是**协作协议注册表**（宿主 v9 能力）→ 当前缺失；建它属于 Lead 的执行项，不属本目录。
5. 0018 的 C0–C4 是**通道协议** → 与评审流程协议不同层，不能合称“协议”。
6. `tools/`（外部套件目录）与 `Protocol` 无关（见 skill-tool 文档的 Tool 同形异义）。

## 6. 争议/待裁决

| # | 问题 | 建议 |
|---|---|---|
| Q1 | 是否把 `review-protocol.md` 改名为 `review-process.md`？ | 建议改，但属评审协调员/Lead 写域；本目录只登记 |
| Q2 | `team/protocols.json` 是否由 Lead 立即建立？ | 是；先登记“写域/并行上限/直通通道”三条协议，enforcement 从 `audit` 开始 |
| Q3 | Contract 的“违反后果”如何机器检查？ | P1 先 `chorus audit` 检查 A1–A3/A7；其余人工 |
| Q4 | Spec 是否必须有 owner？ | 必须有（或明确 Lead 代），否则降级为提案 |
| Q5 | `mission contract` 是否进 v1 范围？ | 否；等 Chorus 任务团队实现（D28 后）再立 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版（task-140）：Protocol/Contract/Spec 定义、生命周期、判定表、现有实例与命名冲突、争议。 |
