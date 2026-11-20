# 概念注册表与治理机制（Concept Registry v0）

> **状态**：机制 v0（2026-11-20，team-architect，task-140）；**当前是文件登记，不是运行时注册表**。
> **用途**：让“概念”像契约一样可登记、可准入、可冲突处理、可机器检查；防止本目录变成“第 6 处散落定义”。
> **目标读者**：Lead、后续概念 owner、所有想新增术语的人、docs/审计维护者。
> **关联**：[`README.md`](README.md)、[`concept-audit.md`](concept-audit.md)、[`../team/contract-owners.md`](../team/contract-owners.md)、[`../../reference/glossary.md`](../../reference/glossary.md)、[`../../conventions/docs-management.md`](../../conventions/docs-management.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §1/L10。

## 1. 目的与边界

**目的**：给“概念”建立与契约相同的治理：登记（谁定义/事实源在哪）、准入（新概念要满足什么才准用）、冲突（同词异义怎么拆）、索引（在哪查）、机器化（怎么检查）。

**边界**：
- 本注册表只定义**概念语义**，不定义指标/机制开关（`.chorus/metrics.yaml`）、不定义团队编制（`AGENTS.md`/`docs/architecture/team/`）、不定义具体接口字段（`src/contracts/`）；
- 概念定义 ≠ 事实源；事实源仍归各自文件（Event 在 `.chorus/metrics/events.jsonl`，Task 在任务板）；
- 本机制不新增编号体系（不造 `CM-001` 之类全局编号）；概念 id 用 `concept/<slug>`，稳定、可读。

## 2. 注册表 schema（每条概念一条记录）

```yaml
id: concept/event                  # 稳定 id，小写 kebab-case，前缀 concept/
term_zh: 事件
term_en: Event
layer: runtime|governance|ui       # 三层之一；跨层必须拆成多条或加限定
group: facts|constraints|mechanisms|actors|workunits|decisions
status: implemented|doc-only|planned|host-capability
owner: lead|team-architect|design-lead|...   # 语义 owner（不是写者）
definition: >                      # 一句话可执行定义
  发生过的事实，append-only、可重算、指标与审计的原料。
not:                               # 不是什么（防止同词异义）
  - 不是日志文本
  - 不是审计结论
fact_sources:                      # 事实源路径（可为空=无实体对象）
  - .chorus/metrics/events.jsonl
relations:                         # 与相邻概念的关系（有向）
  - produces: concept/run
  - consumed-by: concept/audit
banned_aliases:                    # 禁止用于该概念的词（用于 lint）
  - 事件日志
canonical_files:                   # 定义所在文件
  - docs/architecture/concepts/event-log-audit.md
version: 0.1                       # 概念定义版本；语义变更 +1
since: 2026-11-20
evidence:                          # status=implemented 时必填
  - src/metrics/README.md
```

**强制字段**：`id/term_zh/term_en/layer/group/status/owner/definition/not/fact_sources/relations/banned_aliases/canonical_files/version/evidence`。
**状态枚举**：`implemented`（有真实对象/代码/证据）、`doc-only`（仅文档约定）、`planned`（规划）、`host-capability`（宿主提供、Chorus 不拥有）。
**版本**：概念语义变更（定义/边界/关系）→ `version` +0.1；不兼容重定义（同 id 含义改变）必须新建 id 并标 `supersedes`。

## 3. 新概念准入（5 条硬门槛）

1. **唯一 id + 唯一中文名**：不与其他概念 id 冲突；中文名不与既有概念同形（同形必须加限定词）。
2. **有 `definition` 且有 `not`**：只写“是什么”不够，必须写“不是什么”，否则无法防同词异义。
3. **有 `status` + 证据**：`implemented` 必须有代码/数据/真实运行证据；`planned` 必须指到提案/计划；不得只写“已支持”。
4. **有 owner**：概念语义 owner（可 Lead 代），否则视为提案。
5. **有 relations + banned_aliases**：至少一条与既有概念的关系；列出禁止混用的同义词（供 lint）。

**准入门槛不通过**：只能写进工作笔记/提案，**不得**在其文档/汇报中作为正式概念使用（避免污染）。

## 4. 同词冲突处理（对应审计 C-01…C-12）

处理顺序：

1. **识别**：同一词出现 ≥2 种含义，或同一对象 ≥2 种叫法（审计 §3/§4）；
2. **拆分或合并**：
   - 同词异义 → 拆成多条 registry 记录 + 加限定词（`Protocol（协作）`/`Protocol（传输）`）；
   - 异词同义 → 选一个 canonical，其余进 `banned_aliases`（旧文档保留但引用时注明）；
3. **落定义**：更新本目录对应文件 + registry 记录 + version；
4. **登记裁决**：涉及跨域/用户可见 → 进 `todo/decisions.md`（D-xxx）；不登记的口头约定不算；
5. **更新引用**：事实源/文档/代码注释里的旧词按优先级逐步替换（不要求一次性全改；先改新写内容 + 索引）；
6. **防复发**：把 `banned_aliases` 加进 lint 规则（P1）。

**禁止**：
- 用“大家都知道”的方式并存两种含义；
- 为一个新词造新目录/新编号体系而不登记；
- 用概念治理代替实现（登记不等于功能存在）。

## 5. 与 AGENTS / docs 索引 / glossary 的关系

| 文件 | 关系 | 谁维护 |
|---|---|---|
| `docs/architecture/concepts/**` | 概念定义的**唯一权威**（本目录） | team-architect（Lead 确认） |
| `docs/reference/glossary.md` | 缩写/编号/机制速查；概念定义改为**指针**到本目录（不复制定义） | Lead/docs-curator（若 Lead 采纳） |
| `docs/README.md` | 必须在 docs 主索引登记 `architecture/concepts/` | Lead（写域） |
| `docs/architecture/README.md` | 必须索引 concepts 目录与文件 | 本角色（task-140 已写域） |
| `AGENTS.md` | 团队契约；概念定义引用不变量/验收编号（不复制） | 用户（Agent 只读） |
| `todo/decisions.md` | 概念相关裁决（D-xxx）；概念文件不复制裁决正文 | todo-curator/Lead |
| `.chorus/metrics.yaml` | 指标/机制开关事实源；概念不重复定义指标 | 指标官/Lead |

**单一事实源原则**：概念“含义”只在本目录；概念“实例事实”在各自事实源；两处冲突时**先修本目录或修事实源**，不能长期并存。

## 6. 机器化路线（当前/规划分开）

### 6.1 当前（P0，人工）

- 本文件手工维护 registry 表（见 §7）；
- 新增/改名走 §3/§4 人工检查；
- 每次审计（每阶段/每 10 任务）抽查：概念 id 唯一、状态与证据一致、banned_aliases 未出现在新文档。

### 6.2 P1（脚本，不建运行时）

- `scripts/check-concepts.mjs`（建议）：解析 registry（YAML frontmatter/JSON）+ 检查：
  - id/中文名唯一；status 合法；`implemented` 的 evidence 路径存在；
  - `canonical_files` 存在且被 docs/architecture/README 索引；
  - 扫描 docs/ 中 `banned_aliases` 出现（WARN 起步，存量不追溯）；
- 接入 `pnpm check`（先 WARN，稳定后 FAIL）；**不新增依赖**（YAML 可用现有解析或改 JSON 登记）。

### 6.3 P2（Chorus 运行时，规划）

- 概念注册表进 `.chorus/concepts.jsonl`（append-only、owner/version/CAS）；
- daemon API `GET /api/concepts` 供 UI/文档生成；
- `chorus concept list|show|lint` CLI；
- 概念与任务/契约/决策的引用校验（任务卡 `concept_refs`）。

### 6.4 P3（自动化，规划）

- 文档生成/索引联动（glossary/README 自动生成指针）；
- 变更影响分析（改概念 → 列出引用文档/任务）；
- 概念漂移审计（文档用词 vs registry）。

> 机器化的前提：**登记表先稳定**。不要先写 lint 规则再定概念（不变量 L10：发现不能直接变检查）。

## 7. 当前注册表 v0（2026-11-20）

| id | 中文 | 英文 | 层 | 组 | 状态 | owner | 事实源 |
|---|---|---|---|---|---|---|---|
| `concept/event` | 事件 | Event | runtime/governance | facts | implemented | Lead（schema） | `.chorus/metrics/events.jsonl` 等 |
| `concept/log` | 日志 | Log | runtime/governance | facts | implemented（部分） | 各写入模块 | `logs/`、`daemon.log`、`artifacts/**/*.log` |
| `concept/audit` | 审计 | Audit | governance | facts | implemented（部分） | Lead/评审员 | `scripts/export-dsh-transition.mjs --check` 等 |
| `concept/protocol` | 协议 | Protocol | runtime/governance | constraints | 分散（见限定词） | Lead | `team/protocols.json`（缺）、HTTP API、评审规范 |
| `concept/contract` | 契约 | Contract | governance | constraints | implemented（多实例） | 各契约 owner | `AGENTS.md`、`arch/*.cvn.yaml`、`src/contracts/` |
| `concept/spec` | 规范 | Spec | governance | constraints | implemented（文档级） | 各规范 owner | `docs/conventions/*` 等 |
| `concept/pipeline` | 管道 | Pipeline | runtime | mechanisms | planned | 待定（Lead 代） | 无产品对象 |
| `concept/workflow` | 工作流 | Workflow | runtime | mechanisms | planned | 待定（Lead 代） | 无产品对象（DSH 工具属宿主） |
| `concept/trigger` | 触发器 | Trigger | ui/runtime/governance | mechanisms | implemented（UI）/doc-only（治理） | design-lead（UI）/Lead | `frontend-main-state.md`、0018/0021 |
| `concept/skill` | 技能 | Skill | governance | actors | planned | Lead（待 0013 批准） | 无（`team/skills/` 规划） |
| `concept/tool` | 工具 | Tool | runtime | actors | implemented（宿主） | runtime owner | DSH 工具、`tool_filter` |
| `concept/agent` | 执行者 | Agent | runtime/governance | actors | implemented | Lead | `list_agents`、`src/runtime/` |
| `concept/capability` | 能力 | Capability | runtime | actors | implemented（部分） | Lead + 能力 owner | `docs/architecture/overview.md` §3 |
| `concept/task` | 任务 | Task | governance/runtime | workunits | implemented（双模型） | Lead/tasks owner | 任务板、`.chorus/tasks/board.jsonl` |
| `concept/run` | 运行实例 | Run | runtime/governance | workunits | implemented（多义，待统一） | runtime owner | `benchmarks/n1/results/`、`command-results.jsonl` |
| `concept/session` | 会话 | Session | runtime | workunits | implemented（多义，需限定） | runtime owner | `.chorus/runtime/*-session.json` |
| `concept/work-item` | 工作项 | Work Item | governance | workunits | doc-only | todo-curator/Lead | `todo/plan.md` |
| `concept/intent-contract` | 意图契约 | Intent Contract | governance | decisions | doc-only | design-lead | `docs/design/brand/intent-alignment.md` |
| `concept/decision` | 决策 | Decision | governance/runtime | decisions | implemented（两套） | Lead/todo-curator；daemon | `todo/decisions.md`、`.chorus/decisions.jsonl` |
| `concept/design-doc` | 设计文档 | Design Doc | governance | decisions | implemented | 各设计 owner | `docs/design/00NN-*.md` |

> 维护：team-architect 编辑本表；Lead 确认 owner/状态；各域 owner 提供事实源。每阶段审计一次。

## 8. 变更流程与回滚

1. 提议（工作笔记/任务）→ 2. 补 §2 字段与证据 → 3. team-architect 审（唯一/边界/状态）→ 4. Lead 确认（跨域/用户可见进 decisions）→ 5. 更新本目录 + 索引 + 变更记录 → 6. 机器检查（P1 后）。
   **回滚**：概念定义改错 → 恢复上一版文件 + `version` 记录；不得静默改回（保留变更记录，被推翻写 `superseded`）。

## 9. 待用户/Lead 拍板

| # | 问题 | 建议 |
|---|---|---|
| Q1 | 是否采纳本目录为概念唯一权威（glossary 降为指针）？ | 是；否则概念仍多源 |
| Q2 | 概念 owner 是否设 team-architect 维护、Lead 确认？ | 是（与组织模型一致） |
| Q3 | P1 是否建 `scripts/check-concepts.mjs` 并接入 `pnpm check`？ | 是（先 WARN）；不新增依赖 |
| Q4 | `banned_aliases` 扫描是否从存量开始？ | 否；只查新增/变更，存量 WARN（不追溯，对齐 AGENTS §5 基线原则） |
| Q5 | 概念注册表是否进 `.chorus/` 运行时？ | P2；当前文件登记足够 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版（task-140）：schema/状态枚举/准入 5 门槛/冲突处理/索引关系/P0–P3 机器化/当前 20 条注册表/裁决项。 |
