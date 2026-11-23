# pending 拍板可编辑 + 证据文件打开定位（task-246）

> **状态**：设计/审计，未改 src、未 commit；两条批注保持 open。
> **批注 A** `ann-mwsso2qq-55448135`：“如果拍板还没有正式被chorus处理，用户可以在这里修改拍板内容”。
> **批注 B** `ann-mwst2yb3-57899d6a`：“要求这个点击打开文件之后还得定位，就像目录定位一样（用memoria的定位管线）”。
> **覆盖**：本文新增 pending 编辑与证据定位；不改变 Decision 状态机（pending/resolved/expired/cancelled 语义），不重开 EXP-002。

---

## 0. 读源证据（直接读）

### 0.1 Decision 数据/协议/服务
- `src/contracts/decision/protocol.ts`：`DecisionRequest` 字段 `title/summary/kind/requestedBy/blocking/options/recommendation/risk/evidence/expiresAt/defaultAction/idempotencyKey`；`DecisionRecord` 只有 `revision/status/createdAt/updatedAt/resolution/cancellation`；**没有 edit/update 类型**。
- `src/contracts/decision/validation.ts`：`validateDecisionInput` 限长 title 200/summary 4000/options 1..8/evidence ≤10；`validateDecisionResolve`/`validateDecisionCancel`；`containsSensitiveData`；**没有 validateDecisionUpdate**。
- `src/daemon/decisions/decision-store.ts`：append-only `.chorus/decisions.jsonl`；`create` 幂等；`resolve`/`cancel` 只 pending→resolved/cancelled，`revision+1`；**没有 update/edit**。
- `src/daemon/http/decision-routes.ts`：`/api/decisions` GET/POST、`/:id` GET、`/:id/resolve`、`/cancel`、`/wait`；**没有 PATCH/update**。
- `src/desktop/control-plane/decisions-aggregate.ts`：跨 workspace 只读聚合 + `resolve` 路由到所属 daemon；**没有 update**。
- `src/desktop/control-plane/decisions-ipc.ts` / `preload-bridge.ts` / `decisions-channels.ts`：只暴露 `listAll` + `resolve`；`decisions-client.js` 同样只有两个方法。
- `src/desktop/renderer/shell/decisions/decision-page.js`：`render` 仅 pending 显示 composer；`renderDecisionDetail` 只读；成功 resolve 后只读保留 tab；**没有编辑入口**。
- `src/desktop/renderer/decisions-view.js`：`renderDecisionDetail` 渲染 title/summary/revision/options/recommendation/risk/evidence；evidence 只有 label/path/excerpt，`data-decision-evidence-path/workspace`；**无行号/anchor**。
- `src/desktop/renderer/shell/decisions/evidence-path.js`：`normalizeEvidencePath` 已拒绝绝对路径/URL/`..`/反斜杠/空段/超长；**只校验 path，无 anchor 格式**。
- `docs/architecture/agent/decision-workspace-scope.md`：renderer 不直接写 JSONL；写操作走所属 daemon；离线仅看；resolve actor=user；离线/冲突不伪造。
- `docs/design/brand/decisions-board-mvp.md`：pending 详情见 revision/options/recommendation/risk/evidence；evidence path “只作为可审计线索，原型点击只 toast，不打开 app 文件”；已决只读。
- `docs/design/brand/decisions-page-ui-fix.md`：pending composer 与只读边界、证据复用 AgentPage 文件链接。

### 0.2 FilePage 定位管线
- `src/desktop/renderer/shell/content/file-content.js`：TOC link 点击 → `b3Controller.scrollToHeading(id)`；无 heading 时 `scrollIntoView`；FilePage `tab` 当前只带 `path/title/workspaceId`，无 locate 参数。
- `src/desktop/renderer/reading/memoria-preview/b3/views.js`：`scrollToHeading` 在 split 用 `splitController.smoothToLine(line)`，否则 `heading.scrollIntoView({block:'start', behavior:'smooth'})`；有 `smoothToLine`/`smoothToAnchor`。
- `src/desktop/renderer/reading/memoria-preview/split-sync.js`：`captureSourceAnchor`/`capturePreviewAnchor`、`scrollSourceToAnchor`、`scrollPreviewToAnchor`、`lineToBlock`、`smoothToLine`；按源码行锚定。
- `src/desktop/renderer/reading/memoria-preview/split-scroll.js`：`animatePaneScroll` 同帧、可取消、`prefers-reduced-motion`。
- `src/document/source-map/index.ts`：`buildSourceMap`/`rangeLines`/`getBlockAtLine`，1-based 行号权威；`data-chorus-block-id`/`data-src-start-line/end-line` bridge。
- `src/desktop/renderer/reading/memoria-preview/citation.js`：citation token `@path#Lx-Ly`；`startLine/endLine` 与 evidence locator 同坐标。
- `src/document/render/reading.ts`：S1a block 有 `data-src-start/end`（vendor bridge 另有 `data-src-start-line/end-line`）。
- `src/desktop/renderer/shell/tab-model.js` / `content-view.js` / `tabs-view.js`：`tabFromItem` 只保留 id/kind/title/path/agentId；**不保留 locate**；已有 FilePage view 按 tab id 缓存，重复打开同一文件不会重定位。

---

# Part A：pending 拍板可修改

## 1. 事实边界

- 用户可编辑的前提是 **`status === 'pending'` 且 workspace 在线、可写、无冲突**；`resolved/expired/cancelled` 只读，编辑按钮不存在/禁用。
- 编辑是修正 agent 提交的 **内容**，不是改变决策状态；**不能**通过编辑把 pending 变 resolved，也不能改 kind/blocking/expiry/defaultAction 等语义字段。
- 所有写入仍走 `所属 workspace daemon`，renderer 不直接写 JSONL；控制面只代理；不改 Decision 状态机。
- 历史记录 append-only：每次编辑写一条新 revision，旧 revision 保留在 journal，不覆盖/删除。

## 2. 可编辑字段（P0）

| 字段 | 可编辑 | 说明 |
|---|---|---|
| `title` | ✅ | 1..200；非空；不改变决策 kind |
| `summary` | ✅ | 1..4000；多段纯文本 |
| `options[].label` | ✅ | 仅 `kind=choose`；1..160；**option id 不变** |
| `options[].description` / `consequence` | ✅ | 可空；≤1000；**id 不变** |
| `recommendation.optionId` / `why` | ✅ | optionId 必须仍存在；why ≤500 |
| `risk.level` / `impact` / `reversible` / `notes` | ✅ | level 枚举；文本 ≤1000 |
| `evidence` | ❌ | 证据是来源/审计；不做编辑，避免改 provenance；证据链接定位见 Part B |
| `kind` | ❌ | 改变 kind 改变状态机/动作语义，必须新 DecisionRequest |
| `blocking` | ❌ | 阻塞语义，不通过编辑改变 |
| `expiresAt` | ❌ | 过期策略，不通过编辑延长；过期后只读 |
| `defaultAction` | ❌ | agent 预授权审计，不可用户改 |
| `requestedBy` / `idempotencyKey` | ❌ | 来源/幂等身份 |
| `id` / `schema` / `status` / `revision` / `createdAt` / `resolution` / `cancellation` | ❌ | 服务端权威；revision 只能 +1 |
| `options[]` 增删/改 id | ❌ | P0 只改文本；id 变化会影响引用/审计；新增选项需新 decision |
| `evidence[]` 增删 | ❌ | 同上；如需补证，agent 新 decision |

- **语义变更**：如果修改会改变“选 A 还是 B”的含义（不是改错字/补充说明），应由 agent 生成新 DecisionRequest；UI 提示“本次仅修正内容，不改变决策语义”。（与 board MVP §3.5 一致）
- `kind=approve/confirm/escalate` 的 `options` 通常为空；只允许 title/summary/recommendation/risk。

## 3. 数据/审计模型（additive）

```ts
export interface DecisionEdit {
  actor: 'user';
  at: number;              // epoch ms
  revision: number;        // 新 revision
  fields: string[];        // 实际改动字段，如 ['title','options[0].label']
}

export interface DecisionUpdateInput {
  expectedRevision: number;
  title?: string;
  summary?: string;
  options?: DecisionOption[];       // 同 id/同数量/同顺序；只改文本
  recommendation?: DecisionRecommendation | null;
  risk?: DecisionRisk | null;
  actor: 'user';                    // 路由强制
}

// DecisionRecord 增加可选
lastEdit?: DecisionEdit;
```

- 每次保存：`revision = current.revision + 1`；`updatedAt = now`；`status` 保持 `pending`；写入 `lastEdit`；append 新记录。
- **who/when**：`lastEdit.actor='user'` + `lastEdit.at` + `revision` + `fields`；旧 revision 在 journal；API 默认返回最新，不另建 history 表。
- 不写 `resolution`；不改变 `createdAt`；不伪造 `resolved`。
- UI 详情显示 `revision N`，若有 `lastEdit` 显示“用户修改 · <时间> · revision N”；已 resolved 显示 resolution revision。

## 4. 服务端 API（P0）

### 4.1 Store

`DecisionStore.update(id, input)`：

```text
with lock:
  current = latest read by id
  if !current → not-found
  if current.status !== 'pending' → not-pending / expired
  if input.expectedRevision !== current.revision → revision-conflict
  validate merged content (kind 不变, options id 不变, recommendation 仍有效, risk 合法)
  next = {
    ...current,
    title/summary/options/recommendation/risk (仅提供的字段),
    revision: current.revision + 1,
    updatedAt: now,
    lastEdit: { actor:'user', at:now, revision:current.revision+1, fields:[...] }
  }
  append(next)
  return next
```

- 失败 code：`not-found` / `not-pending` / `expired` / `revision-conflict` / `invalid-options` / `option-not-found` / `invalid-update`。
- 不修改 `status`；不修改 `kind`/`blocking`/`expiresAt`/`evidence`/`requestedBy`。
- 并发：两个窗口同时编辑 → 后一个 409，返回最新 decision；不静默覆盖。

### 4.2 Validation

`validateDecisionUpdate(value)`：
- `actor === 'user'`（route 层也可先拒绝其他 actor，403）。
- `expectedRevision` 为正整数。
- 至少有一个可编辑字段；未知/只读字段（status/id/kind/blocking/...）出现 → `invalid-update`，不静默忽略。
- title/summary 同 create 限长；`containsSensitiveData` 拒绝 secret-like。
- options：结构与 create 相同；P0 要求 id 集合/顺序与 current 一致（store 校验），只改文本。
- recommendation：optionId 必须存在；why 非空；可置 null 删除推荐？P0 允许“清空推荐”但需显式 `recommendation:null`；UI 提供“无推荐”。
- risk：同 create；可置 null 清空风险。
- 不允许 `evidence`/`kind`/`blocking`/`expiresAt`/`defaultAction` 出现在 patch。

### 4.3 HTTP / IPC

- `PATCH /api/decisions/:id`（body `{expectedRevision, patch..., actor:'user'}`）；route 只允许 `PATCH`；draining 503；actor 非 user 403；验证失败 400；状态/revision 冲突 409/410；成功 200 `{decision}`。
- 控制面 `DecisionsAggregator.update({workspaceId, decisionId, ...})`：同 resolve 的 workspace 在线/可写校验，路由到所属 daemon `PATCH /api/decisions/:id`；离线 `workspace-offline` 503，不写文件。
- IPC：新增 channel `chorus:decisions:update`；preload `decisions.update(request)`；`decisions-client.js` 增加 `update`。
- 不新增 renderer fs；不改跨 workspace 事实源。

## 5. UI（DecisionPage）

### 5.1 入口/状态

- pending 详情头部右侧（或详情 actions 行）显示 `编辑拍板内容` 按钮；resolved/expired/cancelled 不显示。
- 离线/conflict/unreadable → 按钮禁用 + 可见原因（离线/不可读），tooltip 说明；不本地编辑。
- 点击进入 **inline edit mode**：详情区域替换为编辑表单；composer 隐藏（避免两套输入）；记录当前 composer 选择/noteDraft，取消/保存后恢复（option id 未变则恢复，变化则清空选择并要求重选）。
- 表单标题：“编辑拍板内容 · revision N → N+1”。
- 保存按钮：`保存修改（新 revision）`；取消：`取消`；dirty 时取消需确认（可 toast + 二次点按，不做全屏 modal）。
- 成功后：用返回 decision 重渲染；toast “已保存为 revision N”；列表/badge 刷新（`chorus:decision-edited` 事件）；不改变 tab/页面。
- 409 revision-conflict：显示“已被其他窗口修改”，加载最新 revision，保留用户输入但要求确认后重新保存；不自动覆盖。
- 400 校验：字段级错误 + 顶部错误摘要；焦点首个错误；不关闭表单。
- 403/404/410/503：按既有 errorCopy 语义，不伪造成功。

### 5.2 字段布局

- 标题（单行，200）；摘要（textarea，4000）。
- 选项（仅 choose）：每行 label/description/consequence；只读 option id 小字；不提供增删/改 id。
- 推荐：select（选项列表 + “无推荐”）+ why textarea；选项 id 不存在时禁选。
- 风险：level select（low/medium/high/critical）；impact/notes textarea；reversible switch/checkbox（可选）。
- 不显示 evidence/kind/blocking/expiresAt 编辑控件；只读事实继续在详情显示。
- 字符计数/剩余量；敏感内容错误；`aria-describedby` 关联提示；表单 `aria-busy`。
- 键盘：Tab 顺序自然；Enter 不提交多行；Ctrl/Cmd+Enter 保存；Esc 取消（dirty 确认）。
- 视觉：沿用 `.c-input/.c-textarea/.c-select/.c-button` token；错误用 danger；不新增 ad-hoc 颜色。

## 6. 验收（Edit）

1. pending 有“编辑拍板内容”；点击进入 inline form；标题/摘要/选项文本/推荐/风险可改；kind/blocking/expiry/evidence 无编辑控件。
2. 保存：revision N→N+1；`lastEdit.actor=user`/at/revision/fields 可见；旧 revision 仍在 `.chorus/decisions.jsonl`（append-only）；状态仍 pending。
3. 取消：不写 journal、revision 不变；composer 草稿/选择恢复。
4. resolved/expired/cancelled：无编辑入口；服务端 PATCH 被拒（409/410）。
5. 两个窗口同时编辑：后保存 409 revision-conflict；不覆盖；刷新最新 revision 后用户可重试。
6. 离线：按钮禁用/提示；无本地写入/假成功。
7. 校验：空 title/summary、超长、recommendation 指向不存在 option、风险非法、secret-like → 400/字段错误；表单保留。
8. 选项 id/数量被篡改 → 服务端拒绝；UI 不提供增删。
9. 1280/960：表单不横向溢出；字段可键盘操作；保存后详情/列表/badge 同步。
10. 不回归 resolve 语义、decision status 机、跨 workspace 路由。

---

# Part B：证据文件打开并定位

## 7. 事实与现状

- `DecisionEvidence` 仅 `label/path/excerpt`；`decisions-view` 输出 `.agent-file-link` button，data 只有 path/workspace。
- `evidenceOpenIntent` 只返回 `{kind:'file', path,title}`；**没有 line/anchor/block**。
- FilePage 打开后不会滚动；TOC 的 `scrollToHeading` 已有 split/preview 平滑定位能力，但没有暴露给外部 tab。
- `tabFromItem` 不保留 locate；同一文件 tab 已打开时只激活，不重新定位。
- sourceMap/bridge 已有 block 行区间；split-sync 已有 `smoothToLine`/anchor；citation 已有 `@path#Lx-Ly`。

## 8. Evidence 数据结构（additive）

```ts
export interface DecisionEvidenceLocator {
  startLine?: number;      // 1-based
  endLine?: number;        // >= startLine
  blockId?: string;        // data-chorus-block-id，可选
}

export interface DecisionEvidence {
  label: string;
  path?: string;
  excerpt?: string;
  location?: DecisionEvidenceLocator;
}
```

- 旧记录无 `location`，完全兼容。
- `path` 永远是不带 `#L` 的 workspace-relative 路径；legacy `path#L12-L30` 在读取/渲染时解析为 `path` + `location`，不写入新数据。
- 与 citation 兼容：`location.startLine/endLine` 与 `@path#Lx-Ly` 同坐标；可调用 `citationToken({path,startLine,endLine})` 生成人类可读 token；`blockId` 来自 sourceMap。
- 若同时有 `blockId` 与 lines：`blockId` 优先定位 block，lines 作为 fallback/高亮范围；不一致时以 sourceMap block range 校正并提示（不伪造）。

## 9. 链接格式/安全校验

### 9.1 Display

- 链接只对 **valid path + 在线/active workspace** 可点击；无 path/label 只有文字。
- 可见：文件 icon + label + 行号 badge `L12–L30`（无 anchor 不显示 badge）。
- `aria-label="打开证据 <label>：<path>，第12–30行"`；`data-tooltip` = `path#L12-L30`（PRI-14，无原生 `title`）。
- data attributes：`data-decision-evidence-path`、`workspace`、`start-line`、`end-line`、`block-id`；不把 anchor 塞进 path。
- 点击/keyboard Enter/Space 都走同一 open intent；焦点保持链接。

### 9.2 Path 安全

- `normalizeEvidencePath` 保留现有规则：非空、≤512、无 `\0`/反斜杠、非绝对/非 `//`/非 scheme/非盘符、无 `.`/`..`/空段、不以 `/` 结尾。
- 新逻辑先解析 anchor：`#L12-L30`/`#L12`/`#block:<id>` 从 path 剥离；剥离后 path 再 normalize；**带 `#` 的 path 不再直接传给文件 API**。
- 文件必须属于 decision 的 workspace（`data-decision-evidence-workspace`），且是当前 active workspace（P0 语义）；否则 warn，不开浏览器。
- 不信任 renderer：daemon `/api/workspace/file?path=` 仍有 forbidden/路径校验；不新增直接 fs。
- 拒绝：绝对路径、`file://`、`http(s)://`、`..`、反斜杠、null、空段、超长、`?`/`%00` 等；path 只允许 workspace-relative 普通相对路径。
- 不打开外部 URL/浏览器；不跟随 symlink 越界（daemon 现有校验）。

### 9.3 Anchor 校验

- `startLine`/`endLine`：正整数，1..1e6；`endLine >= startLine`；单行只传 start；非法数字/NaN 忽略 anchor 并提示，不阻断打开文件。
- `blockId`：`/^[A-Za-z0-9._:-]{1,120}$/`；不接受路径分隔符/空格。
- 无 path 但 location → 无效；无 location → 允许（无 anchor 行为）。
- 行号超出文件实际行数：**不 clamp 到末行伪造**；打开文件 + 提示“未找到第 N 行（文件可能已变化）”，无高亮。
- blockId 找不到：若同时有 line，用 line fallback；否则打开文件 + 提示。
- `excerpt` 仅展示，不参与定位；不长于 1000。

## 10. 定位管线（复用 Memoria 风格）

### 10.1 Open intent

```ts
file: {
  kind: 'file',
  workspaceId,
  path,                 // clean
  title,
  locate: {
    startLine?, endLine?, blockId?,
    token: 'path#L12-L30' // optional human-readable
  }
}
```

- `evidenceOpenIntent` 先 validate path/locator；无效 path → `action:null`；非法 anchor → open path without locate + message（不伪造定位）。
- 不新增独立文件定位 API；FilePage 内部消费。

### 10.2 Tab/打开已有文件

- `tab-model.tabFromItem` 保留 `locate`（additive；不改变 tab id）。
- `openTab`/`navigateFrom` 若同一 `file:path` tab 已存在：激活该 tab，并把 `locate` 交给现有 view；**不新建重复 tab**。
- `content-view`/`tabs-view` 缓存 view：暴露 `view.locateEvidence(locate)`；若 view 尚未 ready，保存 pending locate，`onReady` 后执行。
- FilePage 首次 mount 时读取 `tab.locate`；render/enhance 完成后定位；不等待用户再点。

### 10.3 FilePage/Views 实现

`mountFileContent` 返回 `locateEvidence(locate)`；`views.js` 增加 `locateEvidence({startLine,endLine,blockId})`：

1. `blockId` 存在 → 找 `article.querySelector('[data-chorus-block-id="..."]')`；取 `data-src-start-line`；否则 `startLine`。
2. 目标行 `line = startLine`，无 line/block → no-op（文件顶部）。
3. 模式：
   - **split**：`splitController.smoothToLine(line)`（同一套 `split-scroll.js`；源码左/预览右，两侧同帧对齐；任务-238 顺序不变）。
   - **preview**：找包含 line 的 block；用 `scrollPreviewToAnchorInBody`/smooth 滚到 block 顶部；等价 TOC heading 的 smooth 行为。
   - **source**：找 `[data-src-line="line"]`，按实际 rect 平滑滚到顶部；不假设固定行高（换行行高可变）。
4. 定位后加临时高亮 `data-evidence-located`（源码行/预览 block）1.6s；不常驻、不改布局。
5. 布局/增强变化后沿用 task-236 的 reanchor；用户 wheel/pointer 立即取消后续补差。
6. 无 anchor：不滚动、不高亮，文件打开到顶部。
7. 行/块找不到：打开文件 + status “未找到定位（Lx / block），文件可能已变化”；不高亮、不猜最近行。
8. `scrollToHeading` 与 evidence 共用 smooth 原语；TOC 行为不回归。

### 10.4 与 citation 兼容

- citation token 仍为 `@path#Lx-Ly`；evidence 的 `location` 只是结构化副本，不另造格式。
- `excerpt` 与 citation 的 quote 不冲突：evidence excerpt 仅展示；citation 仍由 `buildCitation` 生成。
- 预览选区 citation 的 block 行号与 evidence location 同一 sourceMap 坐标；不引入 mapper 或第二套坐标。
- 已存在 `fileSha256`/stale 检测不变；evidence 定位不改变文件 hash/引用过期语义。

## 11. 验收（Locate）

1. 证据有 path + startLine（单行/范围）：点击打开 FilePage（已有 tab 则激活），滚到对应行；预览 block 顶部/源码行顶部；临时高亮约 1.6s。
2. split 模式：源码左/预览右，两 pane 同帧滚到同一源码行；内容对应不回归（task-236）。
3. 仅有 blockId：按 block 起始行/块定位；有 lines 冲突时以 block 为准并提示。
4. 仅 path（无 anchor）：打开文件到顶部，无滚动/高亮；链接仍可点。
5. 非法 path（绝对/`..`/URL/反斜杠/超长）：不打开；可见“路径不可用”；不请求文件 API。
6. 行号越界/block 不存在：打开文件 + 可见“未找到定位”，不 clamp/不伪造。
7. 同一文件 tab 已打开：激活并重新定位，不新增重复 tab。
8. evidence workspace 非 active/离线：按现有语义提示，不跨区打开。
9. 1280/960：FilePage 正常；split/source/preview 都可定位；无横向溢出；浏览器无原生 title tooltip（PRI-14）。
10. Keyboard：链接 Enter/Space 打开；焦点不丢；Esc/滚动不产生错误状态。

---

## 12. Dev 清单

### Edit
1. `src/contracts/decision/protocol.ts`：加 `DecisionEdit`/`DecisionUpdateInput`/`DecisionRecord.lastEdit?`；`DecisionEvidence.location?`。
2. `src/contracts/decision/validation.ts`：`validateDecisionUpdate`；扩展 `validateEvidence`；只允许白名单字段；limits/sensitive 检查。
3. `src/daemon/decisions/decision-store.ts`：`update(id,input)`（lock/revision/status/option ids）；新增 `revision-conflict` code。
4. `src/daemon/http/decision-routes.ts`：`PATCH /api/decisions/:id`；actor=user；draining；400/403/404/409/410。
5. `src/desktop/control-plane/decisions-aggregate.ts` + `decisions-ipc.ts` + `decisions-channels.ts` + `preload-bridge.ts`：`update` 路由/IPC；离线/冲突透传。
6. `src/desktop/renderer/shell/decisions/decisions-client.js`：`update`。
7. `src/desktop/renderer/shell/decisions/decision-page.js`：pending 编辑入口、inline form、save/cancel/409/offline、composer 草稿恢复、`chorus:decision-edited` 事件。
8. `src/desktop/renderer/decisions-view.js`：revision/lastEdit 显示；pending 编辑按钮 slot；已决只读。
9. Tests：store/validation/route/aggregate; UI form; concurrency/offline/resolved.

### Locate
1. `src/contracts/decision/protocol.ts` + `validation.ts`：`DecisionEvidence.location`；path/anchor validation/limits。
2. `src/desktop/renderer/shell/decisions/evidence-path.js`：`parseEvidenceLocation` / `normalizeEvidenceLocation` / legacy `#L` 解析；不把 anchor 传给 path。
3. `src/desktop/renderer/decisions-view.js`：证据 link data attrs/aria/tooltip/行号 badge；invalid path 不可点。
4. `src/desktop/renderer/shell/decisions/decision-page.js`：evidenceOpenIntent 携带 locate；attrs 读取；onOpenFile 带 locate。
5. `src/desktop/renderer/shell/tab-model.js`：保留 locate；`openTab` 已有 tab 时把 locate 交给 view。
6. `src/desktop/renderer/shell/content/file-content.js`：mount 后 `tab.locate`；暴露 `locateEvidence`；pending locate until ready。
7. `src/desktop/renderer/reading/memoria-preview/b3/views.js`：`locateEvidence`（split/source/preview；blockId→line；smooth；temporary highlight；no anchor/no match）。
8. `src/desktop/renderer/reading/memoria-preview/split-sync.js`/`split-scroll.js`：复用 smooth；无新算法；确保换行后实际 rect。
9. CSS：evidence line badge/临时高亮 token；不新增 ad-hoc。
10. Tests：path/anchor validation; evidence intent; tab locate; locate in 3 modes; no anchor/out-of-range; existing tab.

## 13. Electron 验收（1280/960）

- 1280：pending 编辑/保存/revision；resolved 只读；evidence line open preview + split；TOC 定位仍正常。
- 960：编辑表单不横向溢出；FilePage split 可用（≥900）；证据定位不破布局；无横向页面滚动；TOC dropdown 仍可用。
- 窄窗 <900：split 禁用；证据定位在 preview/source 仍可用；编辑可用（在线）。
- 断网：编辑禁用、证据打开提示离线；不写 false success。
- 键盘：编辑表单 Tab/Ctrl+Enter/Esc；证据链接 Enter；tooltip hover/focus。
- 并发：两窗口编辑 409；不覆盖。

## 14. 待确认

- `options` 是否允许 P1 增删/改 id；P0 只改文本（本设计）。
- `recommendation`/`risk` 是否允许清空；本设计允许显式 null。
- 编辑是否允许修改 `evidence`/`blocking`/`expiresAt`；本设计不允许（需新 decision）。
- 证据 anchor 的字段命名 `location.startLine/endLine/blockId`；与 citation 字段一致。
- 行号越界是否 clamp 到末行；本设计不 clamp，打开 + 提示。
- 是否保留临时高亮；本设计 1.6s 临时，不常驻。
- 两条批注保持 open；不 commit；不重开 EXP-002。
