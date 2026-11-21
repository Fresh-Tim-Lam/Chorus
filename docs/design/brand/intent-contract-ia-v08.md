# Intent Contract: MainState v0.8 单例页面 / Dual 双类型（task-147）

> **状态**：`confirmed`（用户已确认；可派 UI-52；Intent Confirm 业务语义仍归 product-architect）。
> **contract_id**：`mainstate-ia-v08`
> **版本**：v1.1（confirmed）
> **confirmed_at**：2026-11-21T13:29:43+08:00（Asia/Shanghai）
> **confirmed_by**：用户
> **confirmation_quote**：`双页可存在，Agent 类型最多一个`
> **contract_sha256**：见 §12（v1.1 正文哈希）
> **derived_from**：`intent-contract-ia-v07.md` v1.0 confirmed（`5210f331…e8b2`）
> **owner**：design-lead（仅前端呈现/视觉/交互与 MainState 控件状态机；Intent Confirm 业务事件/权限/审计/存储仍归 product-architect）
> **边界**：只写 `docs/design/brand/` 与 `artifacts/design/`；不写 src，不 commit；不改业务语义。
> **变更原因**：用户报状态机 bug：AgentPage 可开多个；任意顺序点 Agent/文件后主区两侧都变 FilePage、文件同时加两边且删除不同步。根因是 v0.7 触发规则只按 type+identity，没有限制“每种 Page 类型最多一个”；用户澄清主区允许双页，但 Agent 类型最多一个。

## 1. 目标

1. **每种 Page 类型最多一个**：FilePage / AgentPage / ArchitecturePage 各自 singleton。
2. **Dual 只能是两个不同类型的 Page**：File+Agent、File+Architecture、Agent+Architecture；不允许 File+File、Agent+Agent、Architecture+Architecture。
3. **文件多开用 FilePage 内 tabs**：只有唯一 FilePage，多个文件在该页加/聚焦 tabs；不得出现第二个 FilePage。
4. **Agent 不同 identity 替换现有 AgentPage**：不新增第二个 AgentPage；在唯一 AgentPage 内替换 agent，保留 AgentPage 位置/side；详情 tabs 仍是该 agent 的概览/会话/文件引用（A1 不变）。
5. **任意顺序交错点击不产生重复类型**：先 Agent 后 File、先 File 后 Agent、File 之间、Agent 之间均成立。
6. 保留 Contract 全主区、文件树跟随、Agent 详情 tabs、scene 生命周期；源页面不被“跨类型目标”替换。

## 2. 非目标

- 不定义 Intent Confirm 业务事件/权限/审计/存储。
- 不实现 src/生产组件；不 commit。
- 不改变 v1.0 已确认的 A1–A7（仅新增 singleton 约束）。
- 不决定未列出的 UI 视觉细节；原型只表达状态机。

## 3. 术语

| 术语 | 定义 |
|---|---|
| **PageType** | file / agent / architecture |
| **Singleton** | 每种 PageType 在 MainState 中最多出现一次 |
| **Dual** | 两个 Page，且 `left.type != right.type`；activeSide 指向其一 |
| **Target type exists** | 当前 MainState 已存在同类型 Page（唯一那个） |
| **Target type absent** | 当前 MainState 没有该类型 Page |
| **in-place update** | 在已存在的唯一 Page 内替换 identity/scene，不创建新 Page |
| **FilePage tabs** | 唯一 FilePage 内多个文件；不是多个 FilePage |

## 4. 核心状态/不变量

```ts
type PageType = 'file' | 'agent' | 'architecture';
type MainState = Empty | Single(Page) | Dual(left,right,activeSide);

// 不变量
countPagesOfType(state, t) <= 1  // 对所有 t
state.kind !== 'dual' || state.left.type !== state.right.type
FilePage: 唯一；tabs.length >= 1，tabs 全是文件
AgentPage: 唯一；恰好绑定一个 agent；tabs = agent detail tabs（概览/会话/文件引用）
ArchitecturePage: 唯一；单 workspace
```

- 任何时刻不允许两个 FilePage、两个 AgentPage、两个 ArchitecturePage。
- Dual 必是两个不同 PageType；不能通过交错点击退化成同类型双页。
- 只有唯一 FilePage 可以持有多个文件 tabs；File 加 tab 不改 Page 数。
- 只有唯一 AgentPage；Agent identity 变化是 in-place 更新，不是新增 Page。

## 5. 触发规则（目标类型存在 / 不存在）

> 输入 target={type, identity}。source=触发源页面（active Page 或页面内来源）；source 仅作为“另一个槽位”的参照，不是目标页选择依据。

### 5.1 目标类型已存在（singleton 优先）

先找 `findPageByType(target.type)`；存在则**只更新/聚焦该唯一 Page，不新建**：

| target.type | 已存在 Page | 动作 |
|---|---|---|
| File | 唯一 FilePage | 同 workspace/任意 workspace？→ 在 FilePage 加/聚焦 file tab；activeSide=该页 side；Page 数不变 |
| Agent | 唯一 AgentPage | 同 agent → 聚焦/详情 tabs；不同 agent → **in-place 替换该 AgentPage 的 agent**（保存旧 scene，新 agent scene 恢复）；不新增 Page |
| Architecture | 唯一 ArchitecturePage | 同 workspace → 聚焦；不同 workspace → **in-place 替换该 ArchitecturePage 的 workspace**；不新增 Page |

- 已存在 Page 可能在 source side 或 target/other side；无论哪边，都更新那一页：
  - 若在 other side：source 不动，activeSide=other side；
  - 若在 source side：同一页 in-place 更新（这是 singleton 语义，不是新开目标页）。
- **源保护**：不得因“目标类型已存在”而在 other side 再建一个同类型页；source 的跨类型目标规则不变。

### 5.2 目标类型不存在

| 当前 MainState | 动作 |
|---|---|
| Empty | Single(target Page) |
| Single(source) | `canFitDual` 且 target.type != source.type → Dual(source,target)，activeSide=target；否则 no-op（源不替换） |
| Dual(source + other) | 目标类型是第三种 → 用 target **替换 other side**；source 保留；结果仍是 source.type + target.type 两个不同类型 |

- Dual 不存在目标类型时只能替换**对侧**（不是 source），因为不能有三页，也不能同类型双页。
- 目标类型不存在且 Single 不可承载 → no-op，绝不新建第二个同类型/替换 source。

### 5.3 Agent 交换与 source（singleton 自身更新，不是例外）

- **主区允许最多两页；Agent 类型最多一个**。source 保护的含义是：打开目标时不得**另开一个目标 Page 替换 source**。
- 当唯一 AgentPage 就是 source 时，打开另一个 Agent → 必须**原地更新这个 AgentPage 的 identity**；不新建第二个 AgentPage，不把新 Agent 作为目标页替换 source。这是 singleton 的唯一实现方式，**不是“源页面不替换”的例外**：被更新的就是唯一 AgentPage 自身，不是另一个 Page 替换 source。
- 唯一 AgentPage 在 other side：打开另一个 Agent → 原地更新 other side 的 AgentPage；source 不动。
- AgentPage 的 side/位置保持；页面内 detail tabs 重命名为新 agent 的详情 tabs；旧 agent scene 写入 archive（可按 A2/v0.7 scene 规则恢复）。

## 6. 交错点击回归（必须通过）

### R1：Agent → Agent → File → File

1. 打开 Agent A → Single(Agent A)。
2. 打开 Agent B → 唯一 AgentPage in-place 变为 Agent B；**仍 1 个 AgentPage**。
3. 打开 File 1 → 目标类型 File 不存在，Single 可承载 → Dual(Agent B, File 1)。
4. 打开 File 2 → FilePage 已存在 → FilePage 加 tab；**仍 1 个 FilePage**，不是两个 FilePage，不把 File 加到 Agent side。

### R2：File → File → Agent → File

1. File 1 → Single(FilePage，1 tab)。
2. File 2 → FilePage 加 tab；仍 1 个 FilePage。
3. Agent A → 目标类型 Agent 不存在 → Dual(FilePage, Agent A)。
4. File 3 → FilePage 已存在 → 加 tab 到唯一 FilePage；不新建第二 FilePage，不影响 AgentPage。

### R3：Agent → File → Agent → File

1. Agent A → Single(Agent)。
2. File 1 → Dual(Agent, File)。
3. Agent B → Agent 已存在 → 在唯一 AgentPage in-place 替换；File 保留；activeSide=Agent side。
4. File 2 → FilePage 已存在 → 加 tab；仍一个 Agent、一个 File。

### R4：Dual 第三类型

1. Dual(File, Agent)。
2. Architecture → 目标类型不存在 → 替换对侧（source 为 Agent 则替换 File；source 为 File 则替换 Agent）；结果 Dual(File,Architecture) 或 Dual(Agent,Architecture)，源保留。

- 断言：任何序列后 `count(file)<=1, count(agent)<=1, count(architecture)<=1`；Dual types distinct；FilePage tabs 内含所有打开文件，关闭 tab 只影响唯一 FilePage。

## 7. 关闭/窄窗/scene（沿用）

- 关闭唯一 Page 的最后 tab → Page 移除；Dual→Single/Empty；不会出现同类型双页。
- 窄窗 Dual→Single(active Page)；不会自动重建第二页。
- scene 按 Page identity/type+identity；Agent in-place 替换时旧 agent scene archive，新 agent 可恢复；FilePage scene 包含 tabs/active/scroll/selection/draft。
- Contract 全主区、文件树跟随 active Agent workspace、Agent detail tabs 沿用 v0.7。

## 8. 已确认规则（B1–B5 是 singleton 的必然结果，不再待拍板）

| ID | 规则 | 必然结果 |
|---|---|---|
| B1 | **主区最多两页；Agent 类型最多一个**。唯一 AgentPage 是 source 时，打开另一个 Agent 必须原地更新该 AgentPage；不新建第二个。 | 这是 singleton 自身 identity 更新，不是 source 被另一个 Page 替换，因此不是“源页面不替换”的例外。 |
| B2 | 目标类型已存在（任意 side）时，只作用于那唯一 Page；若在 other side，activeSide=该 side。 | 保证不新增同类型页；File 加 tab、Agent/Architecture 更新既有页。 |
| B3 | Agent/Architecture identity 更新走既有 cooling/saved→替换节奏；File tab 即时。 | 与 v0.7 生命周期一致；唯一 Page 的位置不因 identity 更新而新增。 |
| B4 | Agent in-place 更新前 archive 旧 agent scene；新 agent scene 独立恢复。 | 保证 scene 不串；旧 agent 再打开仍可按 identity 恢复。 |
| B5 | Dual 已满且目标类型是第三种 → 必须替换**对侧**；不允许三页/同类型双页。 | 主区上限两页、每类唯一性的直接结果。 |

## 9. 明确不做

- 不允许第二 FilePage/AgentPage/ArchitecturePage；Agent 类型最多一个。
- 不允许 Dual 同类型双页；Dual 最多两页且类型不同。
- 不允许把多个文件拆到两个 FilePage；File 多开只加唯一 FilePage tabs。
- 不定义 Intent Confirm 业务事件/权限/存储；不替代 product-architect。

## 10. 确认结果

- 当前 `confirmed`；用户已确认页面上限（主区双页、Agent 类型最多一个）与 A1–A7；B1–B5 是 singleton 必然结果，不再逐项拍板。
- 可派 UI-52 实现；实现前不再改动业务语义。

## 11. 变更记录

| 版本 | 日期 | 变更 | 确认 |
|---|---|---|---|
| v1.1-draft | 2026-11-21 | task-147：singleton PageType、Dual 双类型、FilePage 多文件 tabs、Agent in-place 替换、交错回归 B1–B5 | 未确认（历史） |
| **v1.1** | 2026-11-21 | task-147 收口：用户澄清主区双页、Agent 类型最多一个；B1 改为 singleton 自身更新（不是源页面例外），B2–B5 定为必然结果；记录 confirmed_at/quote/hash | 已确认 |

## 12. 确认记录

| 字段 | 值 |
|---|---|
| contract_id | `mainstate-ia-v08` |
| version | `v1.1` |
| status | `confirmed` |
| confirmed_at | `2026-11-21T13:29:43+08:00`（Asia/Shanghai） |
| confirmed_by | 用户 |
| confirmation_quote | `双页可存在，Agent 类型最多一个` |
| contract_sha256 | `b942358af6b6155a60251d8d01f8821b71ec432d3e696debe45081adffee0136` |
| hash_scope | v1.1 正文 §1–§11（UTF-8，不含本 §12 确认记录） |
| 规则 | 主区最多两页；File/Agent/Architecture 各最多一个；Dual 两类型不同；B1–B5 为必然结果 |
| 实施门禁 | confirmed；可派 UI-52；Intent Confirm 业务事件/权限/审计/存储仍归 product-architect |

> 确认事件来源：Lead 转述用户“双页可存在，Agent 类型最多一个”。本文件是 design-lead 的 UI/IA Intent Contract；不替代 product-architect 的业务规格。
