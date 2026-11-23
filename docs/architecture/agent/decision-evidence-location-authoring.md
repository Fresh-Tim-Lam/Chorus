# 拍板证据定位写入契约（excerpt 仅历史兼容，新证据必须带行号）v1

> **用途**：把用户要求“excerpt 匹配只能作历史兼容；后续**所有拍板文件证据必须带行号/定位**”落成协议：`DecisionEvidence.location` 成为**新证据硬约束**（有 `path` 必须有 `location`），`excerpt` 降级为**展示/校验**用途；定义 legacy 兼容标记、validation 规则、URL/纯文本证据规则、workspace/`evidenceRoot` 关系、agent/CLI/UI authoring 流程与 dev 清单。
> **目标读者**：dev-implementer、dev-reviewer、dev-reviewer（B4）、design-lead（Decisions 屏/证据选择器）、daemon/API owner、experiment owner、用户。
> **关联文档**：[`decision-workspace-scope.md`](decision-workspace-scope.md)、[`acceptance-decision-loop.md`](acceptance-decision-loop.md)、[`../../design/brand/decision-edit-and-evidence-locate.md`](../../design/brand/decision-edit-and-evidence-locate.md)（Part B 打开定位；本文补 authoring 侧硬约束）、[`../../../src/contracts/decision/protocol.ts`](../../../src/contracts/decision/protocol.ts)（`DecisionEvidenceLocator`）、[`../../../src/contracts/decision/validation.ts`](../../../src/contracts/decision/validation.ts)（`validateEvidence`/`validateEvidenceLocation`）、[`../../../src/daemon/decisions/decision-store.ts`](../../../src/daemon/decisions/decision-store.ts)、[`../../../src/daemon/http/decision-routes.ts`](../../../src/daemon/http/decision-routes.ts)、citation `@path#Lx-Ly`（[`src/desktop/renderer/reading/memoria-preview/citation.js`](../../../src/desktop/renderer/reading/memoria-preview/citation.js)）、[`../concepts/protocol-contract-spec.md`](../concepts/protocol-contract-spec.md)。
> **状态**：契约 v1（2026-11-23，product-architect，task-249）；**只设计，不实现**。现状：`DecisionEvidenceLocator{startLine?,endLine?,blockId?}` 已存在且 `location` 为可选；本文把它改为**新证据必填**（有 path 时），并定义 legacy 兼容分支与 authoring 流程。

## 0. 一句话与现状

> **新证据**：凡 `evidence` 项带 workspace-relative `path`，必须带 `location`（`startLine` 或 `blockId`）；`excerpt` 只用于展示/人工校验，**不再作为唯一定位依据**。**历史证据**：无 `location` 的旧记录不写回，读取时标记 `legacyLocateByExcerpt` 并按 `excerpt` 只读定位；新写入无 location → `schema_error` 拒绝。

**现状事实（2026-11-23 核验）**：
- `protocol.ts`：`DecisionEvidence{label, path?, excerpt?, location?}`；`DecisionEvidenceLocator{startLine?, endLine?, blockId?}`。
- `validation.ts`：`validateEvidence` 已做长度/`blockId` 正则/`endLine>=startLine`；`validateEvidenceLocation` 若 `location` 存在但无 `startLine` 且无 `blockId` → fail；**但 `location` 整体可选**（无 path 也可无 location），所以“裸 path 无行号”当前能通过。
- `decision-store.ts`：append-only `.chorus/decisions.jsonl`，逐行 `isDecisionRecord` 校验；历史记录按原样读取。
- `decision-routes.ts`：`POST /api/decisions` 调 `validateDecisionInput`；resolve 只 user。
- citation：`@path#Lx-Ly`（1-based）；sourceMap `rangeLines`/`getBlockAtLine`；split/preview `smoothToLine`。
- UI：`decisions-view` 证据项 data 有 path/workspace（Part B 已规划 start-line/end-line/block-id）；`evidenceOpenIntent` 目前只传 path。

## 1. 规则总表（R1–R8）

| # | 规则 | 适用 |
|---|---|---|
| **R1** | 新证据若含 `path` → **必须**含 `location`（`startLine` 1..1e6 或 `blockId`；`endLine>=startLine`） | 创建（POST /decisions、PATCH edit 若允许新增证据） |
| **R2** | `location` **不得**单独存在而无 `path`（当前已 fail；保留） | 创建 |
| **R3** | `path` 必须是 **workspace-relative**、无 `#L`/`#block:`（anchor 走 location）；带 `#` 的 path 在 authoring 层解析后存为 path+location | 创建/读取 |
| **R4** | `excerpt` **只展示/校验**：可与原文比对提示不一致，但**不作为定位依据**、不参与“是否合法证据”判定；仍限 ≤1000 | 创建/读取/渲染 |
| **R5** | 新证据缺 location（有 path）→ **`schema_error` 拒绝创建**（HTTP 400；daemon 不落盘） | 创建 |
| **R6** | legacy 证据（已有记录无 location）→ 读取时标 `legacyLocateByExcerpt:true` + `legacyLocateByExcerpt` 仅读取 fallback；**不回填、不覆盖、不改写 journal** | 读取/渲染/打开文件 |
| **R7** | URL / 纯文本 / 无 path 证据：`path` 缺省 + `location` 禁止；`excerpt` 可纯展示；URL 不得伪装为 file evidence | 创建 |
| **R8** | `evidenceRoot`/workspace：`path` 相对所属 workspace root；跨工作区证据由控制面按 `(workspaceId,path,location)` 包装；不跨区读文件 | 创建/聚合/打开 |

## 2. 数据结构（additive，不改既有字段语义）

```ts
// 现状（已存在，勿破坏）
export interface DecisionEvidenceLocator {
  startLine?: number;   // 1-based, 1..1e6
  endLine?: number;     // >= startLine
  blockId?: string;     // /^[A-Za-z0-9._:-]{1,120}$/
}

export interface DecisionEvidence {
  label: string;
  path?: string;                 // workspace-relative；无 anchor
  excerpt?: string;              // 展示/校验，≤1000
  location?: DecisionEvidenceLocator;

  // 新增（additive，读取派生；创建请求可选带）
  legacyLocateByExcerpt?: boolean;   // 仅 legacy 读取/渲染时派生 true
  locatorSource?: 'authoring' | 'legacy-excerpt' | 'citation' | 'toc' | 'selection';
}
```

- **`legacyLocateByExcerpt` 不是用户可设字段**：由读取层在“记录无 location 且作者未声明”时派生；创建请求若显式给出该字段 → 视为 legacy 导入，需 `locatorSource:'legacy-excerpt'` 并由 reviewer/Lead 审计（见 §5.3）。
- `locatorSource` 记录 authoring 来源（FilePage 选区/TOC/citation/手填选择器），便于审计“是否裸路径”。
- 不改 `DecisionRecord` schema 版本；新字段 additive，旧 reader 忽略。

## 3. validation 规则（失败即拒绝创建）

### 3.1 新证据（创建时）

| 输入 | 结果 |
|---|---|
| `path` 有 + `location.startLine`（或 `blockId`）合法 | ✅ 通过 |
| `path` 有 + 无 `location` | ❌ `schema_error`：`evidence[i].location is required when path is set` |
| `path` 有 + `location` 为空对象/无 startLine 无 blockId | ❌ `evidence[i].location requires startLine or blockId`（现状保留） |
| `location` 有 + 无 `path` | ❌ `location requires path`（现状保留） |
| `path` 含 `#L12-L30` / `#block:xxx` / 绝对路径 / `..` / 反斜杠 / scheme | ❌ `path must be workspace-relative without anchor`，提示改用 `path+location` |
| `startLine`/`endLine` 非正整数、越界、`endLine<startLine` | ❌（现状保留） |
| `blockId` 不匹配正则 | ❌（现状保留） |
| 无 `path`、无 `location`、有 `excerpt` | ✅ 通过（纯文本证据，见 R7） |
| URL 作为 `path`（`http(s)://`/`file://`） | ❌ `path must be workspace-relative`；URL 只能走纯文本 `label/excerpt` |

**错误码**：使用现有 `DecisionValidation` 的 fail 通道返回 400；新增原因字符串：
- `evidence[i].location is required when path is set`
- `evidence[i].path must not contain an anchor; use location`
- `evidence[i].location requires path`

> 校验位置：`validateEvidence`（contracts）+ `normalizeEvidencePath`（renderer 侧 authoring 预校验）；daemon 是最终权威，**不得**只在 UI 拦。

### 3.2 legacy 读取（不回填）

- `isDecisionRecord` 保持宽松（旧记录仍能读）；`location` 缺失不使记录无效。
- 读取/渲染层派生 `legacyLocateByExcerpt:true`（不写回、不放进事件）；`excerpt` 仅用于“打开文件 + 可选文本查找定位”，**不声称精确行**。
- 若 legacy 证据同时有 `path#L12-L30`（历史格式）：读取时**解析为** path+location，`locatorSource:'legacy-excerpt'`，渲染显示行号 badge；**不写回**新格式（保持 journal 不可变）。
- legacy 不回填：不批量改写 `.chorus/decisions.jsonl`；若用户明确要求迁移，另立 migration 任务（append-only amendment/导出映射），不在本契约范围。

### 3.3 URL / 纯文本证据

| 类型 | `path` | `location` | `excerpt` |
|---|---|---|---|
| 文件证据 | 必需 | **必需**（startLine 或 blockId） | 可选（展示/校验） |
| 纯文本证据（无文件） | ❌ | ❌ | 可选（展示） |
| URL 证据 | ❌（不得填 URL 到 path） | ❌ | 可含 URL 文本，`label` 注明来源 |
| 命令输出/日志片段 | 若落盘为文件 → 按文件证据；否则纯文本 | 同左 | 可选 |

### 3.4 与 `evidenceRoot` / workspace 关系

- `path` 相对所属 workspace root（`.chorus/workspace.json` 的 root）；`evidenceRoot`（EXP 证据根）是文件系统内路径，本身可被引用为 `path`（如 `evidence/EXP-002/B4/reviewer-verdict.json#L1-L20` 的 path=`evidence/.../reviewer-verdict.json`, location=L1-L20）。
- 跨工作区：控制面包装 `(workspaceId, decisionId, evidenceIndex)`；`path` 永远相对其 workspace，不拼绝对路径、不跨区读。
- 打开：`evidenceOpenIntent` 需带 `workspaceId/path/location`；离线/未连接按 [`decision-workspace-scope.md`](decision-workspace-scope.md) 处理。

## 4. authoring 流程（agent / CLI / UI）

### 4.1 通用原则

1. **从来源生成**：path+location+excerpt 必须从 **FilePage 选区 / TOC 锚点 / citation / 打开文件的行选区** 生成，禁止手填裸路径。
2. **excerpt 由选区文本自动截取**（≤1000），用于展示/校验；不作为定位依据。
3. **校验先本地后服务端**：authoring 层先 `normalizeEvidencePath`+location 校验，daemon 再权威校验；两层都必须拒绝裸 path。
4. 写入前展示“文件 + 行号范围 + excerpt 预览”，确认后提交。

### 4.2 UI（design-lead 预留）

```text
证据选择器（Evidence Picker）
  1) [选择一个文件/选区]  → 从当前 FilePage 选区 / TOC / citation 直接取 {path, startLine, endLine, blockId?, excerpt}
  2) 或 [打开文件并选择行] → FilePage 返回选区 → 生成 path+lines+excerpt
  3) 纯文本证据 → label + excerpt（无 path，不显示行号控件）
  4) 预览：文件 icon + 行号 badge Lx–Ly + excerpt（只读）
  5) 提交前校验：path 有而无 location → 红字“必须选择行/块”，禁用提交
```

- 禁止“手填路径”直接通过：手填 path 后必须点“定位/选择行”生成 location，否则提交禁用。
- 证据项显示：`label` + 行号 badge + excerpt；无 location 的 legacy 项显示“历史证据（仅按摘录定位）”标记。
- URL/纯文本证据不显示行号 badge。

### 4.3 CLI / agent tool

```bash
# 推荐：从文件选区/行号生成证据
chorus decision evidence --path docs/design/brand/decision-edit-and-evidence-locate.md \
  --start-line 186 --end-line 200 --label "Part B 打开定位" [--block-id ...]

# 或从 citation token 生成（@path#Lx-Ly）
chorus decision evidence --citation '@docs/x.md#L12-L30'
```
- CLI 接受 `--path/--start-line/--end-line/--block-id` 或 `--citation`；**不接受只有 `--path`**（报错提示补行号）。
- agent（运行时）创建 Decision 时使用同一构造函数；禁止直接拼 JSON 裸 path；若运行时只能手写 payload，必须调 `buildEvidence({path,startLine,endLine,excerpt})` 校验函数。
- 纯文本证据：`--label --excerpt`（无 path）。

### 4.4 与 acceptance/task evidence

- 验收项（[`acceptance-decision-loop.md`](acceptance-decision-loop.md)）的 `implementationEvidence`/`EvidenceRef` 若带文件路径，同样要求 path+location；`evidence[]` 的 `type:'file'` 必须带 location，`type:'screenshot'/'log'` 为文件时同规则；`type:'url'/'command'` 按 §3.3。
- 任务 evidence（`task.completed` evidence 路径）不强制 location（任务板字段不受本契约），但**引用到 Decision 时必须补 location**。

## 5. 迁移/兼容状态

### 5.1 三态

| 状态 | 判定 | 行为 |
|---|---|---|
| `native`（新） | 创建时 path+location 合法 | 正常读取/打开/定位 |
| `legacy-clean` | 旧记录无 location、无 path 锚 | 读取显示“历史证据”；打开文件顶部；最多 excerpt 文本查找（不声称精确） |
| `legacy-anchored` | 旧记录 path 内含 `#Lx-Ly` | 读取解析为 path+location，显示行号；**不改写原记录** |

### 5.2 不回填原则

- 不批量改写 journal；不做 schema 版本升级；不回填 location。
- 需要“迁移”时：由用户/Lead 明确批准，append-only 追加 migration 记录（`decisions.migration.jsonl` 或 evidence amendments），保留原记录。

### 5.3 显式 legacy 导入

- 允许“必须导入旧格式证据”的受控入口（如从外部迁移）：请求必须带 `legacyLocateByExcerpt:true` + `locatorSource:'legacy-excerpt'`，由 reviewer/Lead 审计并记事件；**不得**让普通 authoring 走该分支。

## 6. P0/P1 与回滚

| 切片 | 内容 | 回滚 |
|---|---|---|
| **P0.1** | `validateEvidence` 增“path 必须有 location”；错误码/文案；daemon 权威拒绝 | 关 feature flag `decision.evidence.requireLocation=false` 回旧行为（仅应急，不默认） |
| **P0.2** | 读取/渲染派生 `legacyLocateByExcerpt`/`locatorSource`；UI 标记“历史证据” | 忽略派生字段即回旧显示 |
| **P0.3** | CLI/agent `buildEvidence` 校验函数 + `--start-line/--citation` | 停用新参数，回 `--path`（但会被 P0.1 拒绝） |
| **P0.4** | UI Evidence Picker（选区/TOC/citation 生成）+ 提交前校验 | 隐藏 Picker，保留 P0.1 校验（仍不能裸路径） |
| **P1.1** | legacy 迁移工具（append-only）+ 审计 | 不读映射即回 legacy 读取 |
| **P1.2** | 批量回填建议（仅建议，不自动改） | 忽略建议 |

- 无 DecisionRecord schema 破坏性变更；additive 字段；回滚不迁移数据。
- **应急回退**：若 P0.1 导致合法场景被误拒（如无 path 纯文本），确认是校验收窄 bug 修复，不回退规则本身。

## 7. 风险

| 风险 | 缓解 |
|---|---|
| agent 伪造行号 | daemon 校验范围/格式；reviewer/UI 展示行号+excerpt；打开时行号越界提示“文件可能已变化”，不 clamp |
| excerpt 与行号不一致 | excerpt 仅展示/校验，不定位；UI 可提示不一致，不作为合法性判据 |
| legacy 记录被误当新证据 | 读取标记 `legacyLocateByExcerpt`；新写入拒绝裸 path |
| 文件变化导致行号漂移 | 无文件 hash 时不声称精确；打开越界不 clamp；需 hash 时另立（不在本契约） |
| 跨工作区路径混淆 | path 相对其 workspace；控制面包装 `(workspaceId,path,location)` |
| 纯文本/URL 被塞进 path | 校验拒绝 URL/scheme；URL 只作纯文本 |
| 迁移脚本改写 journal | 禁止；迁移只 append/映射，保留原记录 |

## 8. Dev 清单

1. **contracts**：`validateEvidence` 增加 `path`⇒`location` 必填；新增错误原因三条；`legacyLocateByExcerpt`/`locatorSource` 类型（读取派生，不写回）；保留现有 location 校验。
2. **router**：`POST /api/decisions` 使用新校验；错误 400 + `schema_error` 原因；PATCH edit 若未来允许改 evidence，同规则。
3. **store**：`isDecisionRecord` 保持宽松（legacy 可读）；读取派生 legacy 标记；不回填。
4. **renderer/UI**：Evidence Picker（选区/TOC/citation）；行号 badge；legacy 标记；纯文本/URL 无行号控件；提交禁用裸 path。
5. **CLI/agent**：`buildEvidence`/`--start-line/--end-line/--block-id/--citation`；拒绝只有 `--path`。
6. **acceptance**：`EvidenceRef` file 类型强制 location；`evidence[]` file 同规则。
7. **tests**：裸 path 拒绝、带行号通过、legacy 读取标记、URL 拒绝、`path#L` 解析、越界不 clamp、跨工作区包装、excerpt 不参与定位。
8. **docs**：本文件 + Part B 交叉链接；索引更新。

## 9. 用户/Lead 确认（D-114，全部按推荐）

| # | 问题 | 推荐 |
|---|---|---|
| EL1 | 是否强制 path⇒location（P0 即拒绝） | **是**（用户明确“所有文件证据必须带行号”） |
| EL2 | `blockId` 是否可作为唯一 location（无 startLine） | 是（现状允许）；打开时按 block 起始行 |
| EL3 | excerpt 是否参与校验（文本比对） | 只提示不一致，不阻断 |
| EL4 | legacy 迁移是否做 | P1 可做，append-only，不自动 |
| EL5 | 任务 evidence 是否同样强制 | 否（任务板不受本契约）；引用到 Decision 时补 location |
| EL6 | 应急 flag 是否需要 | 有 flag，但默认开启严格校验；关闭需 Lead 明确 |

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-23 | v1 | 首版（task-249）：excerpt 降级为历史兼容/展示；新证据 path⇒location 硬约束与 `schema_error`；legacy 标记与只读 fallback；URL/纯文本规则；workspace/evidenceRoot 关系；authoring 流程（UI/CLI/agent）；P0/P1/回滚；dev 清单；EL1–EL6 已由 D-114 全部按推荐确认 | product-architect |
