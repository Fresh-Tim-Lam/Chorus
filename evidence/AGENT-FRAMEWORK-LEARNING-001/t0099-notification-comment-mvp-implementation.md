# T-0099：D-302 包 3 — 通知/拍板 comment MVP

> 执行者：常驻成员 dev-implementer（domain=core）。
> 任务：T-0099（D-302 包 3），write_scopes = `src/desktop/renderer/shell`、`tests/unit`、`evidence/AGENT-FRAMEWORK-LEARNING-001`。
> 本文件只追加实现留痕；不改 AGENTS / todo / decisions / 任务状态 / 索引；**不启用** architecture 工具组；**不改** `team/tools.json`。

---

## 1. 权威输入（逐条引用）

| 输入 | 用途 |
|---|---|
| D-293 / D-294 / D-297 / D-301（todo/decisions.md） | 通知/拍板产品方向；comment 聚合为事件；父类/子类建模；`ownerAgentId` 必填 + `UNROUTED_ATTENTION` + 锚点 `start/end/quote` |
| `docs/research/agent-framework/editable-mvp-spec.md` v0.8 §9.2 | 对象模型与字段、aggregation/分发规则、与 Decisions/批注版的边界 |
| `evidence/AGENT-FRAMEWORK-LEARNING-001/notification-comment-user-original-d294.md` | D-294 用户原文（通知拍板放一起、可 comment、拖拽选字 comment、MVP 只做拍板与通知） |
| `evidence/AGENT-FRAMEWORK-LEARNING-001/v07-rulings-d301.md` | owner 必填 + `UNROUTED_ATTENTION` + 锚点最小字段裁决 |

**未触碰**：AGENTS.md、`todo/`、decisions、任务状态、索引、`team/tools.json`；**不启用** architecture 工具组。

---

## 2. 实现（3 个模块 + 五段 README + shell README 索引）

目录：`src/desktop/renderer/shell/attention/`

| 文件 | 行数 | 职责 |
|---|---|---|
| `attention-item.js` | 176 | AttentionItem 父类 + Notice / DecisionRequest 子类（判别联合）、创建校验、comment 追加、锚点校验、resolve、父类共享字段 |
| `comment-batch.js` | 90 | 同一 item 内 comments → **1 个** CommentBatchEvent；owner 路由；`UNROUTED_ATTENTION` |
| `attention-view.js` | 97 | 父类共享外壳 + 两个子类差异视图 + 状态视图 |
| `README.md` | 38 | 五段：职责 / 边界 / 依赖 / 设计取舍 / 约束 |
| `shell/README.md` | +1 行 | 索引新子目录 |

### 2.1 父类 + 子类（必做项 1）

- 同一构造函数 `createAttentionItem(input, now)` 产出两个子类，由 `itemType` 判别（`'notice'` / `'decision'`）。
- **用判别联合而非 class 继承**：`itemType` 是**数据里**的标签，序列化后仍成立；`instanceof` 跨 bundle/序列化不可靠。
- 子类差异只在 `DecisionRequest`：`options`（approve/reject/request-changes）与 `result`。`Notice` 上**不存在**这两个键（测试钉住）。
- 父类共享字段由 `attentionFields()` 单一来源产出，两个子类同序同集合（测试钉住）。
- 视图：`attentionItemMarkup()` 是父类外壳；`noticeMarkup()` / `decisionMarkup()` 只追加差异；给错子类会 **throw**（不静默强制转换）。

### 2.2 MVP 只做通知/拍板范围（必做项 2）

- 只有这三类 comment 入口：文本通知、普通 comment、拖拽选字 comment。
- 不做全 Chorus 批注；不做批注版融合（规格 §9.2.2 明示另立规格）。
- 富文本一律拒绝（`rich-text`）——正文/标题/comment 三处。

### 2.3 comments 聚合为 1 个 CommentBatchEvent（必做项 3）

- `buildCommentBatchEvent(item, { newEventId, now })`：item 内**全部** comments → 一个事件，`commentIds` 全列。
- `summaryRef` = `comment-digest:<itemId>#<count>`：**有界指针**，不内联正文（测试断言事件 JSON 不含 comment 正文）。
- `category='attention'`、`type='attention.comment.batch'`，与规格 §9.2.2 字段一致。

### 2.4 ownerAgentId 必填 / UNROUTED_ATTENTION（必做项 4）

- 创建**不因 owner 缺失而失败**：缺失即 `ownerAgentId: ''`，交路由层标记。
- `buildCommentBatchEvent` 在构造事件**之前**判定路由：未路由 ⇒ `{ ok:true, routed:false, event:null, marker:'UNROUTED_ATTENTION' }`。
  **不产出** `ownerAgentId:''` 的可分发事件——否则下游会当已路由并静默丢弃。
- **不猜 owner**：不从 `audience`、`createdBy` 推断（测试断言 unrouted 结果里不出现 `dev-implementer`）。
- `assignOwner()` 只接受显式非空赋值；空白返回 `null`（不清空、不推断）。
- `ownerRouting()` 与 `buildCommentBatchEvent` 同源判定，避免两处规则漂移（测试互证）。

### 2.5 拖拽锚点（必做项 5）

`anchor: { start, end, quote }`，纯文本，且 `quote === bodyText.slice(start, end)`。
理由：只存 start/end 在正文变化后指向错字；只存 quote 又无法定范围。校验失败分别报 `bad-anchor` / `anchor-out-of-range` / `anchor-quote-mismatch`。

### 2.6 明确**未**做

- **不定义 control 通信**（必做项 6）：本目录无 control 概念。
- **不改 `team/tools.json`**、**不启用 architecture 工具组**：`git diff` 实测为空。
- `shell.css` **未改**，实测仍 **1988** 行。

---

## 3. 测试（2 文件 / 38 例）

| 文件 | 行数 | 例数 | 覆盖 |
|---|---|---|---|
| `tests/unit/t0099-attention-item.test.ts` | 229 | 19 | 父类/子类、文本校验、comment（普通+拖拽）、resolve |
| `tests/unit/t0099-attention-comment-batch.test.ts` | 248 | 19 | 聚合为单事件、owner 路由、父/子类视图、转义 |

### 3.1 测试名（38 例）

**§9.2.1 父类 + 子类**
- `creates Notice and DecisionRequest from one parent constructor, labelled by itemType`
- `subclass difference: only DecisionRequest carries options and a result slot`
- `records createdAt from the injected clock and starts open`
- `both subclasses are frozen (immutable value objects)`
- `rejects an unknown itemType instead of guessing a subclass`

**文本与选项校验**
- `rejects empty title/body/id and empty audience`
- `rejects rich-text bodies: MVP is plain text only`
- `rejects decision options outside the minimal action set or duplicated`
- `notice never accepts decision options semantics: it simply has none`

**comment（普通 + 拖拽）**
- `appends an ordinary comment with anchor=null`
- `appends a drag-selected comment carrying start/end/quote`
- `anchor requires exactly start/end/quote with quote matching the body slice`
- `rejects a drag comment whose anchor is invalid, and empty/rich comment bodies`
- `keeps comments ordered by append`

**拍板 resolve**
- `resolves a decision with an allowed action and marks it resolved`
- `refuses to resolve a notice (subclass-only capability)`
- `refuses an action outside the item declared options`
- `refuses an unknown action even when options are permissive`
- `a resolved decision no longer accepts comments`

**§9.2.2 聚合为单事件**
- `three comments become exactly ONE batch event, not three`
- `dispatches to item.ownerAgentId`
- `summaryRef is bounded: a pointer + count, never the comment bodies`
- `refuses to build a batch with no comments`
- `both subclasses produce a batch event carrying their own itemType`

**owner 必填 / UNROUTED_ATTENTION**
- `missing ownerAgentId yields UNROUTED_ATTENTION and NO dispatchable event`
- `does not guess an owner from audience or createdBy`
- `ownerRouting agrees with the batch builder (single source of truth)`
- `an explicit owner assignment makes a previously unrouted item dispatchable`
- `rejects an empty event id instead of emitting an unnamed event`

**父类外壳复用 + 子类差异视图**
- `the shared parent shell renders both subclasses with the same testid and fields`
- `subclass difference: only the decision view renders options and result`
- `shows the resolved action once decided`
- `renders an ordinary comment without an anchor and a drag comment with one`
- `shows the UNROUTED_ATTENTION badge instead of a normal owner chip`
- `escapes user text: markup never becomes live HTML in the rendered shell`
- `escapes the routed owner id instead of interpolating it raw`
- `attentionStatusView reports routing, status and comment count honestly`
- `rejects calling a subclass view with the wrong subclass (no silent coercion)`

### 3.2 失败注入证明（非空转，本轮实际重放）

逐条注入 → 跑 T-0099 两文件 → 从备份还原（3 个源文件逐一还原）。

| # | 注入的缺陷 | 首轮 | 修正后 |
|---|---|---|---|
| I1 | 去掉 `UNROUTED_ATTENTION` 路由守卫 | 2 红 | 2 红 |
| I2 | 只聚合第一条 comment | 2 红 | 2 红 |
| I3 | 去掉锚点校验 | 1 红 | 1 红 |
| I4 | 去掉 decision 动作词表检查 | **0 红（漏）** | **1 红** |
| I5 | 接受富文本 comment | 1 红 | 1 红 |
| I6 | 去掉 owner id 转义（XSS 路径） | 未应用 | **1 红** |

**I4 漏检是真实发现，不是测试噪音**：`resolveDecision` 有两道守卫（词表 `ACTIONS.includes` 与选项 `item.options.includes`），对默认选项而言二者**等价**，删掉第一道仍有第二道兜住。补了一条「把 options 人为放宽到含 `archive`」的用例，使词表守卫**独立可观测**。这说明首版测试对「两道守卫互为冗余」这一点是无感的——已修正，未掩盖。

**I6 首轮未应用**：锚点字符串写错导致替换未命中；修正锚点后 1 红（`escapes the routed owner id…`）。

**自身犯过的错（如实记录）**：
1. 首版把 TypeScript 语法（`interface` / `type` / `as const` / 参数类型标注）写进 `.js` 渲染层模块，vitest 解析失败（`Expected '{', got 'type'`）。已整体改写为纯 JS。
2. `attention-view.js` 首版 import 路径多了一层 `../`（`../../../render-utils.js`）→ 模块解析失败；`shell/attention/` 与 `shell/content/` 同深度，应为 `../../`。
3. 转义用例首版试图用含 `<img>` 的 **title** 构造 item，但创建校验会拒绝富文本——用例与实现自相矛盾。已改为「纯文本 item 的 `<完成>` 转义」+「绕过创建直接喂给视图的防御性对象」两段。

---

## 4. 门禁（本代理自跑；R1 仍须执行 owner 亲跑）

```text
pnpm test      → Test Files 168 passed (168) / Tests 1298 passed (1298)   （基线 1260 → +38）
pnpm typecheck → exit 0
pnpm build     → exit 0
pnpm check     → exit 0（25 debt WARN 为存量已登记，本轮未新增）
```

**新增测试数：38（2 文件）。**
**`shell.css` 仍 1988 行**（实测，未改动）。
**`team/tools.json` 未改**（`git diff` 为空）；architecture 工具组**未启用**。

---

## 5. 风险与已知边界

1. **只落对象模型 + 只读 HTML 字符串**：无持久化、无 HTTP 路由、无 DOM 事件绑定。`CommentBatchEvent` 只是构造出来，**没有**投递到 owner 的队列/会话。
2. **`DecisionRequest` 同名但不同概念**：本目录的子类是产品内用户拍板对象（`itemType:'decision'`）；`src/contracts/decision/protocol.ts` 的是 agent→用户的运行时拍板请求（`chorus/decision/v1`）。两者**未打通**：本对象 resolve 后不写 decision 存储，也不产生 `chorus/decision/v1` 记录。这是有意的 MVP 边界（规格 §9.2.3 说「是否落决策由后续流程决定」），但读者容易混淆。
3. **未路由的 item 仍可创建**：这是设计选择（让失败可见），但意味着下游必须先查 `ownerRouting()` 才安全。若某个调用方忘了，会拿到 `event: null` 而不是异常。
4. **`anchor` 未做正文版本校验**：`quote === bodyText.slice(start,end)` 只在**追加时**校验；若 item 正文之后被修改（本模块无此路径），既有 anchor 会失配。当前无正文修改入口，故不构成现实缺陷，但不是「已防住」。
5. **视图无 CSS**：`shell.css` 未加任何 `.attn-*` 规则，因此 `attn-item` 等 class 目前无样式。这是刻意的——避免为未验证的 UI 提前冻结 CSS 预算；样式需配合 L5/L6 另立。
6. **`data-plain-text` 只是标记**：视图对含 HTML 的内容只转义并打标，不阻止渲染（创建层已拒绝，此标记是防御性冗余）。

---

## 6. 未做（明确不在本轮）

- **L5 真实会话未做**：本包无持久化/路由/DOM 绑定，无可跑端到端链路；真实会话验证须等接入层落地。
- **L6 用户点检未做**：用户 only；且视图目前无 CSS，点检应在样式落地后进行。
- **全 Chorus 批注扩展未做**（规格 §9.2.2 明示另立规格）；**批注版融合未做**。
- **control 通信未定义**（本包不涉及）；**`team/tools.json` 未改**、**architecture 工具组未启用**。
- **CommentBatchEvent 的投递/回执未做**：owner 收到后如何 ack、如何影响 item 状态，属后续包。
