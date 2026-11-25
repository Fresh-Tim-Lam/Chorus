# 0024 — Agent Session 详情：一屏一命令、归档与可证过程

> **状态**：用户已提出需求（D-196）；待 design-lead / visual-designer 审阅信息层级。
> **日期**：2026-11-24
> **背景**：批注 `ann-mwuucrfl-b8780d49`：希望一屏显示一个命令，把旧列表“裱起来”，并看到思考过程、工具调用过程；用户指出 Chorus 还没设计这些。
> **关联**：[`README.md`](README.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-196、[`../../src/runtime/slice/runtime-slice.ts`](../../src/runtime/slice/runtime-slice.ts)。
> **状态源**：`.chorus/runtime/slice-events.jsonl`、`commands/command-results`、runtime turn 的可证事件字段。

## 职责

定义 Agent Session 详情的信息架构：当前命令、过程轨迹、历史归档、失败可见性。

## 边界

只展示运行时已记录的过程事件，不伪造模型内部思考链；没有事件时显示“未记录/未接入”，不写假过程。

## 设计取舍

### 一屏一命令

```text
主区默认显示最新一条命令的 detail view
历史命令收进“历史记录”抽屉/时间线入口，不默认堆叠
```

### 可证过程

按事件顺序展示：

```text
route 决策
slow-leader 审查（如发生）
worker.started / completed
post-read evidence
finishReason / truncation / failed
```

字段缺失显示 `未记录`，不得推断成 `未发生`。

### 旧记录归档

```text
“历史记录”只列 commandId/时间/状态/一句摘要
点击切换到详情，不改变主区当前命令的语义
```

### 用户追加布局约束（D-199 / ann-mwvj9rxt-126a894a；D-201 修订）

```text
历史列表放到 agent-command-list 区域顶部
默认收起，通过一个按钮下拉展开
点击历史行仍切换到该命令详情
当前命令详情主区语义不变

D-201（用户 L6 否决后修订）：
用户要的是圆角矩形框按钮，点击后展开下拉列表；
<details>/<summary> 文本折叠不满足验收，不作为合格实现。

D-202（用户追加修订，覆盖 D-201 的部分视觉形态）：
按钮为 --radius-md 圆角矩形（不是 --radius-pill 胶囊）；
按钮位于滚动区之外的固定顶栏，不随命令详情滚动；
点击顶栏按钮展开历史下拉列表，命令详情仍在下方独立滚动。

D-203（用户新批注 ann-mwvo1ryu-622d5565，覆盖 D-202 的位置）：
历史下拉入口放到 Agent 详情页 tabs（概览/会话/文件引用）下方的独立一栏；
不再放在 Session 内部顶栏；
该栏在 tabs 与内容区之间，点击按钮展开历史列表。

D-204（用户澄清，覆盖 D-203 的作用域）：
该历史栏只属于“会话”页签；
data-agent-detail="session" 激活时才显示；
概览/文件引用页签不显示，也不响应历史栏点击；
避免点击历史行更新隐藏的 Session 面板。

D-205（用户澄清，覆盖所有 in-flow 展开形态）：
历史列表必须是覆盖式下拉浮层；
点击按钮后列表脱离正常文档流；
顶栏高度和内容区位置不因展开而改变；
需处理 overflow 裁剪、点击外部/Escape 关闭、z-index 与锚点定位；
“把顶栏撑开”的内联 disclosure 不合格。

D-206（用户新批注 ann-mwvotsyh-7c04c8e5）：
命令详情与输入框同层；
article.agent-command 与 form.lead-composer 同处 section.agent-session；
不再套 .agent-command-shell/.agent-command-list 等额外外包容器。

D-207（用户批注 ann-mwvs066x-fb688ad8）：
历史栏样式与页签栏一致；
按钮保持圆角矩形；
不再使用独立 boxed 按钮外观。

D-208（用户批注 ann-mwvs0is0-93676e3c）：
下拉列表必须不透明背景；
不得依赖可能透明的 --color-bg-panel；
需测试 pin 背景属性。

D-209（用户批注 ann-mwvt2cwk-2caa718c）：
article.agent-command 的“内部内容”也要与输入框同层；
可见内容节点直接放在 section.agent-session；
form.lead-composer 与内容节点并列；
article 包装本身取消。
```

## 依赖

runtime event detail、Agent detail content、Markdown result renderer（D-194）。

## 约束

先完成 design-lead / visual-designer 审阅再上新布局；实现不得以 CSS 堆叠伪造“一屏一命令”。
