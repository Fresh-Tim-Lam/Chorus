# D-267：T-0065 改派常驻 design-lead

## 用户授权

```text
明确允许改派给常驻 design-lead（仍是现有成员，不是新人）
```

## 背景

```text
T-0065 原 owner：visual-designer
失败路径：cefa9629 / e684b439 两次未登记后台执行失败
结果：无 closing message、无目标写域改动
```

## 处理

```text
Chorus task CLI 无 reassign/release
新建 T-0066 承接 T-0065 的：
  acceptance
  write_scopes
  screenshot
  D-266 范围

T-0065 保留 in_progress + runtime block 证据
不重复唤醒 visual-designer
不拉新 subagent
```

## 新 owner

```text
design-lead（常驻成员）
```

## 范围不变

```text
D-265：外部点击语义不改，只有 pinned 不被外部点击关闭
D-266：只重做小窗顶栏
```

截图：

```text
evidence/AGENT-UI-ANNOTATIONS-001/screenshots/popover-header-2026-11-27.png
```

---

## T-0067 执行留痕（D-269 重新招募，2026-11-28）

> 执行者：常驻成员 header-art-designer（domain=design，mode=standard）。本段只追加留痕，不改写上文 D-267 历史原文。

### 授权与派发依据

```text
用户原话（D-269）：不管了直接重新招募
授权范围：仅用于小窗顶部 UI 设计任务；不扩展到实现 / 评审 / 文档任务
新成员：header-art-designer / design / standard / T-0067
失败路径（保留审计，不复用）：
  T-0065 visual-designer：cefa9629 / e684b439 运行时失败，无写域改动
  T-0066 design-lead：b74f403c 运行时失败，无写域改动
本轮不拉临时 subagent；新成员是常驻 roster 成员
```

### 截图依据（只读目视）

```text
文件：evidence/AGENT-UI-ANNOTATIONS-001/screenshots/popover-header-2026-11-27.png
尺寸：340×48 px
sha256：08c3acc11f5dcdff1f2ec9c9a2593781b6179b994772491425bc486986ca2cde
现状元素（左→右）：
  橙色整圈 2px 边框
  点阵抓手
  方框小图标
  橙点（身份点）
  task.create #9（扁平标题）
  复制 / 最小化 / 关闭（三方框按钮）
问题定性：整圈框 + 多方框 + 扁平标题视觉噪音大、层级不清；D-265/D-266 用户要求重做顶栏样式
```

### 只读取证（未改）

```text
docs/design/0030-popover-covenant-style.md  §1–§19（现行口径：§16 令牌几何、§18 矢量图标、§19 C1–C5 门禁、§19.6 顺序）
team/tools.json                             （声明 token / 视觉来源背景：declared-not-runtime-verified；detailPopover 五态）
src/desktop/renderer/ui/tokens.css          （唯一令牌来源，核对解析值）
docs/design/brand/frontend-system.md §3     （用色/对比度/禁渐变发光/动效/焦点）
artifacts/brand/ui/popover-controls/        （8 个已交付矢量图标源，复用不重画）
```

### 交付物（本轮写入）

```text
docs/design/0030-popover-covenant-style.md
  append-only 新增 §20「顶栏视觉层级重做」：构图三段式、S24/S25/S26、尺寸/间距/颜色令牌、双状态矩阵、a11y/focus/forced-colors/reduced-motion、L5/L6 清单、开放问题 Q15/Q16、Decision/Why。§1–§19 逐字保留，无行内改写。

artifacts/brand/ui/popover-header/（gitignore 工作区，设计参考非运行时权威）
  README.md                                  五段：职责/边界/依赖/设计取舍/约束
  spec/header-anatomy.md                     顶栏构图/令牌/状态矩阵规范摘要
  preview/popover-header-composition.svg     评审板：BEFORE 现状 + normal/pinned/minimized 三态 + 令牌锚点（1080×560，XML 校验通过）

evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-reassign-d267.md
  本段：授权、截图依据、边界、交付物、未做事项。
```

### 设计要点（对应 D-266 范围）

```text
改：抓手 / 身份色点·图标 / 标题 / 复制·最小化·关闭的视觉层级、间距、状态
方案：三段式（身份区 → 标题区 → 动作簇），固定顺序 §19.6
  身份是点不是框：1px 中性 --color-border-strong 容器框 + 4px --popover-identity 左轨 + 8px 身份点（替掉橙色整圈 2px 框）
  标题主次分离：task.create（15px/600 primary）+ #9（12px mono secondary，Q15 语义待确认）
  控件去盒化：透明底 + 16px §18 矢量图标 + 32×32 命中 + 4px 簇间隙，无可见方框
  关闭 hover 沿用 §19.3 C3 的 10% danger 派生底（非 18%）
令牌：全部来自 ui/tokens.css，不新增全局令牌；候选仅建议 + Lead R1
```

### 边界与未做事项（本轮**没有**做）

```text
不改产品代码 / CSS / 测试 / todo / decisions / 任务状态 / dispatch-log / 索引 / 既有证据
不改 tools 列表、详情正文、多窗口管理器逻辑
不改 D-265 外部点击语义：只有 pinned 不被外部点击关闭（保持现行）
不改 §16 令牌几何、§18 矢量图标定义、§19 C1–C5 门禁、§3 五态、§14 z map
不新增按钮、不改 §19.2 C2 稳定可及名、不用字符/emoji fallback（D-246）
不是实现批准 / 评审通过 / 验收 L0–L6 结果；不关闭 D-239，不认定 T-0035 L6 通过
L5 真实会话与 L6 用户点检由 Lead / 用户执行，Agent 不代替
未做门禁：design-lead 评审（必要时 Lead R1）、L0 typecheck、L1 test、pnpm check、L4 build 均由后续 Lead 组织
```

### 开放问题

```text
Q11（承接 §16.7）：头栏身份表现形式，纯色浅染 vs 同色渐变，design-lead 签核
Q15（NEW）：标题中 #9 的语义（实例序号？ID？），视觉按次级序号处理，待产品确认
Q16（NEW）：标题区与动作簇之间是否加 1px 分隔线，默认不加，待 L6 复核
```

### 提交

```text
提交信息带 Decision: / Why:（不变量 L10）
仅提交三个写域内路径；本段与 ADR §20 为 git 留痕，artifacts 目录被 gitignore 不入库。
任务状态：未标记完成，等待 Lead 评审。
```

---

## T-0072 执行留痕（REV-T-0067 的 ADR 前置修正，2026-11-29）

> 执行者：design-lead（generation 3，v10 model-routing re-spawn，deepseek-flash；domain=design）。本段只追加留痕，不改写上文 D-267 与 T-0067 历史原文。任务 T-0072，write_scopes 仅本证据与 ADR-0030。

### 修改依据

```text
来源：.chorus/reviews/REV-T-0067-design-lead.md（verdict=approve_with_conditions）
  条件 C1–C5 与本段逐条对应；MUST RULE 覆盖 Q11 / Q15 / Q16
Lead 派发 T-0072：把 approve_with_conditions 的 ADR 前置修正落成 append-only 条文
基线（本轮实证，非引用）：
  b6bf778 交付版 ADR sha256 = b5d90d587334419aabc3f4815d09b14f126f8a10e279fab74dde9b6d0d3206da（84250 字符）
  同版本证据 sha256 = a0ffdbfd4e69ee113e7afe52292d8f9281612a0aadcb1f0f56949708c720ca32（3634 字符 / 149 行 / 行尾无换行）
  只读复核对象：tokens.css、markup.js(99 行)、shell.css(1988 个 \n、无 CRLF)、icons.js(57 行)、
    popover/{ids.js,manager.js,state.js}（仅取证 ordinal/createSeq 与五态来源）
```

### 写入内容（append-only）

```text
docs/design/0030-popover-covenant-style.md
  原 84250 字符 + 新增 §21「§20 的评审前置修正」；§1–§20 逐字保留、零行改写（前缀校验通过）
  §21.0 S27–S31 SUPERSEDE 索引（新增 5 个标记，不改写 §20.0 的 S24–S26）
  §21.1 C3 关闭按钮无 pressed（S27）
  §21.2 C5 16px 视觉非本批变更、去盒化才是（S28）
  §21.3 C2-a 4px 身份条是 §16.3 既定几何（S29）
  §21.4 C2-b Q11 仍 OPEN、12% 浅染是待迁移状态（S30）
  §21.5 Q15 RULED #9 = 窗口实例序号（S31）
  §21.6 Q16 维持 OPEN 默认不加分隔线
  §21.7 C1 / C2 / C4 实现派发硬前置（运行时权威、零 artifacts 读取、rail 用真实元素、
         titleId→aria-labelledby 不变、§20/§21 不新增图标资产须显式声明、shell.css 冻结预算）
  §21.8 仍 OPEN / 仍未做状态表
  §21.9 Decision / Why（L10）

evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-reassign-d267.md
  本段 T-0072：修改依据、C1–C5 逐条闭合、仍 OPEN 项、L5/L6、未做事项。
```

### C1–C5 逐条闭合（ADR 侧）

| # | 条件（REV-T-0067） | ADR 侧落地 | 状态 |
|---|---|---|---|
| C1 | 运行时权威落 tracked src；§20 不新增图标资产须显式声明；rail 用真实元素；`titleId`→`aria-labelledby` 不变；零 artifacts 读取 | §21.7「C1 — 运行时权威落 tracked src（MUST）」5 条 | **ADR 侧已写**；实现侧未落地 |
| C2 | 派发单写清三处（4px 身份条非新值 / Q11 未决暂不染色 / `#9` 已有唯一含义） | §21.3（S29）/ §21.4（S30）/ §21.5（S31），§21.7「C2」再列引用清单 | **ADR 侧已落**；派发单仍须逐条引用 |
| C3 | §20.3 pressed 行对 close 不成立，须更正或列实现前置 | §21.1（S27）：close 只有 10% danger hover/focus、无 pressed；补 pressed 属新决策 | **ADR 侧已更正**；实现侧回报「补/不补」 |
| C4 | 去盒化须在冻结 `shell.css` 内净减或持平、前后实测回报 | §21.7「C4」：原地等价/净减改写；前后同一工具各测一次；口径提示（本轮 `\n` 计数 1988，非 pin 权威值） | **ADR 侧已写**；实现侧实测 |
| C5 | §20.5 未做清单补「16px 视觉不是纯文档变更，去盒化才是」 | §21.2（S28）：16px 网格是现状；去盒化 + 标题主次 + 4px 左轨是真正的运行时视觉变更；copy 几何仍复用 §18.3.6/§19.4 | **ADR 侧已更正** + 本证据补齐 |

### Q11 / Q15 / Q16 处置（MUST RULE）

```text
Q11 — 保持 OPEN（§16.7 状态不变）
  设计侧推荐：不染色（不透明 --color-bg-raised 底 + 4px 左轨 + 8px 身份点）
  现行 shell.css 的 12% 浅染 = 待迁移实现态，不写成已批准口径
  染色/保留浅染的决策权在 Lead + 用户（L6）；实现落地期写「Q11 未决 → 暂不染色」

Q15 — RULED by design-lead（§21.5）
  #9 = ids.js nextOrdinal(toolId) 产生、manager.js 写入 record.ordinal 的窗口实例序号
       （每 tool 单调递增、关窗不回退、进程内不复用；= 该 tool 的第 N 个实例窗口）
  不是任务 ID；不是 createSeq（createSeq 只生成 titleId 的 DOM 唯一后缀，不直接显示）
  视觉：保持次级实例序号（12px mono secondary、tabular-nums、--space-2 间隔），主标签不动
  边界：序号纳入 aria-labelledby 容器属 DOM 变更，须进派发单；§19.2 C2 六处稳定名不变
  不改：windowIdFor 规则、smallestFreeSlot 的 windowOrdinal（管理器内部，不上 UI）、多窗管理器逻辑

Q16 — 保持 OPEN（§21.6）
  默认不加 1px 分隔线，仅 --space-4（8px）间距；L6 可复核
```

### 部分更正的 N 项（顺手，不扩大范围）

```text
N1（尾随空格）：REV-T-0067 指出 ADR:956 尾随空格。该行属 §20.1 既有正文，
  按 append-only 规则本轮不得改写 §1–§20，故未删除；留待后续显式章节修订时处理。
N2（Q11 时点写法）：§21.4 已写清「Q11 只 OPEN、recommendation 不是签核」，不再出现「待签核」歧义。
N5/N7（L5 项）：不改条文，已由 §20.5 L5 清单覆盖；§21 不新增 L5 条目，避免与 §20.5 重复。
```

### 仍 OPEN / 仍未做

```text
OPEN：Q11（染色，Lead+用户）、Q16（分隔线，L6 复核）、Q2（跨进程持久化，维持）
未落地：C1 运行时权威（派发前置）、C3 实现侧回报、C4 前后实测
未做：L5 真实 DSH 会话（Lead 组织）、L6 用户点检（用户 only）
未跑门禁：pnpm typecheck / test / check / build 均未运行——本轮为文档修正，
  提交集不含产品代码/CSS/测试；门禁由 Lead 在实现轮亲跑贴输出
不改：产品代码 / CSS / 测试 / todo / decisions / 任务状态 / dispatch-log / 索引 / 既有证据
不改：tools 列表、详情正文、多窗口管理器逻辑
不改：D-265 外部点击语义（只有 pinned 不被外部点击关闭）
不新增：全局令牌（候选 --popover-header-rail-width / --popover-title-ordinal-color /
  --color-control-close-hover 仍须 Lead R1）
不关闭：T-0067 / T-0072 / D-239 / D-266 / D-269
```

### 提交

```text
提交信息带 Decision: / Why:（不变量 L10）
只提交 ADR-0030 与本证据两个写域内路径；artifacts/brand/ui/popover-header/ 仍 gitignored，不入库，不作运行时权威。
任务状态：未标记完成，等 Lead 收口。
```
