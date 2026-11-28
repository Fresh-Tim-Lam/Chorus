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
