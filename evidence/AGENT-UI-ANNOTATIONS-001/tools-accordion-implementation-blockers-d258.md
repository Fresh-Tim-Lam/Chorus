# D-258：accordion 实现前阻塞

> **评审**：[`../../.chorus/reviews/REV-T-0057-dev-reviewer.md`](../../.chorus/reviews/REV-T-0057-dev-reviewer.md)。
> **状态**：T-0057 设计本身可实现，但 B3–B5 必须在实现派发前写进 ADR。

## B3：旧测试正向锁定 retired 语义

```text
t0031 正向断言 agent-tools-columns / left / right / empty right column
t0031 断言 CSS grid / right:empty
t0051:63 断言 capability = tags.capability.join(' / ')
```

必须删除/重写，不允许“新增 accordion 测试，同时保留旧测试”。

## B4：组级能力派生落点

`toolDetailMarkup(tool)` 只有单个 tool，无法按 parent id 精确解析 group.name。

可选：

```text
在 popover.open 边界预计算 derived capability display value
或安全传入 registry/byId 查找上下文
```

禁止：

```text
前缀截取冒充派生
未解析时回退 tags.capability
伪造 group name
```

未解析必须是“未记录”。

## B5：预算与 focus

```text
冻结预算：
  agent-tools-ui.js 182/300
  shell.css 1989/1995
测试当前 pin 300/1995，不足以证明 L12

accordion state / aria / badge / focus 必须明确模块归属
full-innerHTML setHostInner 会丢 focus，冲突 R31 focus retention
需 surgical update 或 focus restore
```

## B6：验收边界

```text
L5 当前 CDP blocked，Lead 无法执行真机脚本
L6 用户点检未做
```

不是源码实现前置，但不允许写成通过。

## B3–B5 → ADR / 测试映射（T-0060，append-only 追加）

> **状态**：上方 B3–B5 / B6 原文逐字保留为历史；本追加节只更新映射与清除口径，**不改产品代码、CSS、测试、registry、todo、任务状态或索引**。B3–B5 的设计侧清除已写入 ADR 的显式 SUPERSEDE 节；实现侧仍待后续独立任务，本证据不宣称已实现、不宣称验收通过。
> **来源**：[`../../.chorus/reviews/REV-T-0057-dev-reviewer.md`](../../.chorus/reviews/REV-T-0057-dev-reviewer.md) §2/§3/§5；[`../../todo/decisions.md`](../../todo/decisions.md) D-258；[`../../docs/design/0027-agent-tools-display.md`](../../docs/design/0027-agent-tools-display.md) S6–S8；[`../../docs/design/0029-tool-registry.md`](../../docs/design/0029-tool-registry.md) R36–R38。

| Blocker | 现行 ADR 落点 | 必须删除/重写的旧断言（逐条） | 清除判据 |
|---|---|---|---|
| **B3** | 0029 `R36`（权威清单）；0027 `S6` | `t0031:75` `describe('T-0031 / D-229 two-column behavior', …)`；`:79` "renders left groups and an initially empty right column"；`:81` `toContain('data-testid="agent-tools-columns"')`；`:82` `...agent-tools-left`；`:83` `...agent-tools-groups`；`:84` `toMatch(/data-testid="agent-tools-right"><\/div>/)`；`:85` 对应 `not.toMatch`；`:29` "3 left groups" 措辞；`:147` "right column" 措辞；`:250` "pins the two-column CSS…"；`:252` `/\.agent-tools-columns\s*\{[^}]*display:\s*grid/`；`:253` `/\.agent-tools-right:empty\s*\{[^}]*display:\s*none/`；`t0051:63` `expect(detail[1].value).toBe(tool.tags.capability.join(' / '))` | 旧正向断言**就地删除/翻转**；禁「新增 accordion/组级断言 + 保留旧断言」；L13 负向断言从「有双栏」翻转为「无双栏」，能力类别字段不得出现 `evidence.read` 等细项串 |
| **B4** | 0029 `R37`（SUPERSEDES R30 通路缺口）；0027 `S7` | 无删除项；缺口是 `toolDetailMarkup(tool)`（markup.js:64）无 registry/byId，无法按 R30 精确解析 `parent` | 首选：`popover.open` 边界（`onClick` click 与 `onPointerOver` hover 两处）预计算 `capabilityCategoryDisplay` → renderer-only 入参 → `toolDetailMarkup(tool, derived)`；备选：调用点注入只读精确 byId 上下文。去前缀对象 = 已解析组条目 `name`（裸 `evidence/decision/task`）；禁对 operation/parent id 做字符串前缀截取；未解析 = `未记录`；**无 `tags.capability` 回退** |
| **B5** | 0029 `R38`（细化 R33 / R35 第 5 项）；0027 `S8` | `t0031:263` `≤300`、`:265` `≤1995`；`t0051:197` `≤1991` | 冻结 `agent-tools-ui.js` **182**、`shell.css` **1989**；state/aria/badge/focus 归属 `agent-tools-ui.js`，`markup.js` 只读派生值，CSS 删 948–950 双栏规则且净减/持平。toggle 用 surgical DOM 更新（不整体 `innerHTML`），重绘路径用 focus restore；测试 pin 182/1989 并断言 `300`/`1995`/`1991` 不再作为预算字面量；182 行超额按 L12 新建同目录 ≤300 行模块，不放宽旧上限 |

**未随本轮清除（原样保留，不写成通过）**：B1 `team/tools.json` 的 `declaredDetailFields.schemaChange` 现行块由 team-architect 在 T-0059 改写；B2 D-257 的 R1 门禁由 Lead 亲跑 `test`/`typecheck`/`build`/`check` 并贴输出；B6 L5 仍受 CDP 阻断、L6 用户点检未做。执行者自报不算验收（不变量 L2），设计通过 ≠ 验收通过。

**决策留痕（L10，提交 message 同步）**：
```text
Decision: D-258 把 dev-reviewer B3–B5 写成两份 ADR 的显式 SUPERSEDE——B3 逐条删除/重写 t0031 与 t0051 正向锁定双栏和 tags.capability 细项串的断言并禁 supplement-only 留存；B4 固定 popover.open 边界预计算派生组级类别（未解析=未记录、无 tags.capability 回退、无字符串前缀派生）；B5 按 agent-tools-ui.js 182 / shell.css 1989 冻结值分配 state/aria/badge/focus 并用 surgical DOM 或 focus restore 保焦点，测试 pin 冻结值且禁 300/1995/1991。
Why: 旧断言留存即双语义污染；细项串/前缀截取会在 parent 悬空时臆造组名；整体 innerHTML 重绘丢焦点违反 R31；宽松预算 pin 无法证明 L12。只更新 ADR 与本证据，不改实现或验收状态。
```
