# D-255 / D-256：tools UI 二次返工

> **用途**：记录用户新批注对 tools 展示与详情的否决。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-255、D-256。

## 批注

```text
ann-mwyvoiyy：
  能力类别组是 evidence 不是 “evidence.read”

ann-mwyvth1g：
  不要双栏的设计了，改成点击组或者 tool 按钮，
  组按钮可以角标显示该组绑定数量，
  点击之后可以把其内部的显示在这个容器，
  点击别的组按钮/再次点击这个 tool 组按钮就收起
```

## D-255 能力类别

```text
toolDetailMarkup 的“能力类别”字段显示组级 ID
primitive / evidence / decision / task
不显示 evidence.read / evidence.append 等细项 ID
```

细项仍可在工具自身 id / description 中表达，不改 registry 粒度语义。

## D-256 accordion

```text
删除 agent-tools-columns / left / right 双栏语义
单一容器内：
  顶层组按钮
  顶层独立 tool 按钮
  组按钮角标 = 已绑定细项数

点击组：
  展开内部 tool 到同容器
点击另一个组：
  收起旧组，展开新组
再次点击同组：
  收起

点击 tool 仍打开浮窗详情
保留 D-244 / D-247 浮窗约束
```

## 边界

这是 L13 革命式替换，不做左右栏兼容层。Lead 不直接写产品代码。

## 设计落地 note additions（T-0057，product-architect）

> **用途**：把上文用户原话逐条映射到已生效裁决与本轮 ADR 的 SUPERSEDE 条款，作为设计证据留痕。
> **状态**：设计证据（created 2026-11-27）；**非实现、非评审 verdict、非 L5/L6 通过证明**。T-0057 不因此标记完成，D-255 / D-256 不因此关闭。
> **任务**：T-0057（writeScopes 仅三处：本文件、`docs/design/0027-agent-tools-display.md`、`docs/design/0029-tool-registry.md`；见 `.chorus/tasks/board.jsonl` 的 T-0057 记录）。

### 1. 批注 → 决策 → ADR 条款映射

| 原话要点 | 决策 | ADR 落点 | 设计口径 |
|---|---|---|---|
| `能力类别组是 evidence 不是 "evidence.read"` | D-255 | 0029 R30；0027 S4 | 详情「能力类别」= `team/tools.json` 组级身份：`operation → parent → 组名`（去 `chorus.` 前缀）、`group → 自身 name`、primitive → `primitive`；`chorus.evidence.read → evidence`。细项串 `evidence.read` 禁止出现在该字段；`tags.capability` 不删不改（仍服务绑定/筛选）。`parent` 未解析 ⇒ `未记录`，不回退细项串。SUPERSEDES R27 的 `capabilityCategory.sourcePath = tools[].tags.capability` 直接渲染口径。 |
| `不要双栏的设计了` | D-256 | 0029 R31/R33；0027 S1/S3 | `uiModel.layout.type` 从 `two-column` 革命式替换为 `single-container-accordion`；删除 `.agent-tools-columns` / `-left` / `-right` markup、`data-testid` 与 `shell.css` 双栏 grid / `:empty` 规则；无隐藏 wrapper、无别名属性、无双渲染路径、无兼容 shim。历史只在 ADR / 证据 / supersede 留痕。 |
| `改成点击组或者 tool 按钮` | D-256 | 0029 R31；0027 S1/S2 | 单一容器内顶层同时列组按钮与顶层 tool 按钮（top-level tool = 绑定的 atomic primitive，无角标）。 |
| `组按钮可以角标显示该组绑定数量` | D-256 + D-234 | 0029 R32；0027 S2 | 角标 = 该组已绑定叶子项数：粗组绑定按 `expandsTo` 全计 + 直接绑定子项，按 tool id 去重，与当前展开状态无关；复用 D-234 项数口径，不另立计数。 |
| `点击之后可以把其内部的显示在这个容器` | D-256 | 0029 R31；0027 S1 | 组内细项在同一容器内联展开、紧跟组按钮；状态 `expandedGroupId: string|null`，初始 `null`，至多一组展开；展开只改展示，不改绑定、不计为调用。 |
| `点击别的组按钮/再次点击这个 tool 组按钮就收起` | D-256 | 0029 R31；0027 S2 | 点另一组 → 收起旧组并展开新组；再点同组 → 收起；点 tool 只开详情（`intent:'click'`），不改 accordion 状态。 |
| （保留既有交互） | D-218 / D-244 / D-247 / D-248 | 0029 R34；0027 S4 | 点击 tool 仍打开只读详情；无关悬停不得关闭/替换/降级/重排持久窗；浮窗仍为程序级多窗基础设施（上限 10、逐窗 record、显式拒绝、不静默关闭 pinned）；详情字段仍只读声明事实、缺失 `未记录`、无执行声明。 |

### 2. 本轮写入白名单（仅三处）

| 文件 | 变更 |
|---|---|
| `docs/design/0027-agent-tools-display.md` | 追加「SUPERSEDE（D-255 / D-256，T-0057）」S1–S5 + 变更记录行；全文历史保留 |
| `docs/design/0029-tool-registry.md` | 追加「SUPERSEDE（D-255 / D-256，T-0057）」R30–R35 + 变更记录行；§1–§6、R1–R29 与历史全文保留 |
| 本文件 | 追加本 note additions；上文原话与 D-255 / D-256 摘要保留 |

未改：`src/**`、`tests/**`、任何 CSS、`team/tools.json`、`todo/**`（含 `decisions.md` 与任务状态）、`.chorus/tasks/board.jsonl`、`team/agent-bindings.json`、`team/roles/manifest.json`、既有证据文件、任何索引（含 `docs/design/README.md`、`evidence/AGENT-UI-ANNOTATIONS-001/README.md`）、AOCI 索引。工作区中其它改动属其他成员在飞任务，本轮未触碰、未 staged、未提交。

### 3. 与既有裁决的关系（不变量 L13）

- **革命式替换，不是补丁**：双栏 markup/CSS/右栏写入路径整段删除；不保留 `.agent-tools-columns` 兼容层、不保留左/右双语义、不以「旧 reader 还需要」为理由。
- **保留项**：D-234 计数语义、D-244 持久 hover、D-247 多窗上限与逐窗隔离、D-248 详情字段契约均按 0029 R34 / 0027 S4 原样保留；本轮不改 `team/tools.json` 任何字段、不提升 `verification`、不创建绑定。
- **`tools.json` 对齐缺口（后续任务，非本轮改动）**：`declaredDetailFields.fieldContract.capabilityCategory.sourcePath` 仍指向 `tools[].tags.capability`，`uiModel.layout.type` 仍为 `two-column`，`uiModel.honestStatesTwoColumn` 仍按双栏重述。三者已由 0029 R30 / R31 / R33 声明 SUPERSEDE，降为历史/待改写；改写归 team-architect 的注册表任务并过 R1 门禁（Lead 亲跑），在改写前实现只认本节 SUPERSEDE 契约，不得把旧字段当第二权威。

### 4. 验收边界

- 本文是设计证据，**不是实现证据、不是评审 verdict、不是 L5 / L6 通过证明**；任何「单容器 accordion 已显示」「能力类别已显示 evidence」「双栏已删除」的结论必须由后续实现、L5 真实 GUI 截图/日志与 L6 用户点检支撑。
- 单测覆盖（后续任务编写）：accordion 状态机、角标与 `Tools.<组数>.<项数>`、组级类别标签与细项负向断言、L13 无双栏负向断言、`aria-expanded` / `aria-controls` / 焦点、D-244 / D-247 回归；L5 逐步会话脚本见 0029 R35、0027 S5；L6 由用户点检，Agent 不得替代。
- 提交带 `Decision:` 与 `Why:`（不变量 L10）；自报 PASS 不算验收（验收 L0–L6）。

### 5. 开放问题（本轮新增，交 Lead / 用户拍板）

| # | 问题 | 本轮默认口径 | 影响 |
|---|---|---|---|
| OQ-A | primitive 的组级标签用 `primitive` 还是工具自身名（`read`/`grep`）？ | D-255 列举 `primitive` 为组级 ID，故默认 `primitive`；若用户要求按工具名需另立决策 | 详情「能力类别」文案与 L6 点检 |
| OQ-B | `tools.json` 三处历史字段的改写由哪个任务执行、是否升 schema 版本？ | 本轮不写；归 team-architect 注册表任务并过 R1；按 T-0028 先例 additive 不升版，但须 Lead 确认 | R1 门禁与实现入口唯一性 |
| OQ-C | accordion 默认全折叠是否需要按 agent 记忆上次展开组？ | 本轮默认 `null`，切换 agent 重置；如需记忆需另立决策 | 状态模型与 L6 体验 |
| OQ-D | 细项单独绑定且父组未绑定时，父组按钮角标如何显示？ | 按 D-234 归入父组展示、角标 = 该组已绑定叶子数（含该细项）；L6 复核 | 边界可见性与计数一致性 |
