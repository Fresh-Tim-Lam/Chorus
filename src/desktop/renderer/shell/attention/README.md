# src/desktop/renderer/shell/attention/

> **状态**：D-302 包 3（T-0099）实现层。MVP **只做**「通知 / 拍板」范围内的 comment；不扩展成全局批注系统。

## 职责

通知 / 拍板与 comment 的 MVP 对象与视图（规格 v0.8 §9.2，D-294 / D-297 / D-301）：

- `attention-item.js`：`AttentionItem` **父类** + `Notice` / `DecisionRequest` **子类**（判别联合，`itemType` 为子类标签）。含创建校验、comment 追加、拖拽锚点校验（`start/end/quote`）、拍板 resolve、父类共享字段访问器。
- `comment-batch.js`：同一 `AttentionItem` 内 **全部 comments 聚合为 1 个 `CommentBatchEvent`**，分发到 `item.ownerAgentId`；owner 缺失标 `UNROUTED_ATTENTION` 且**不产出可分发事件**。
- `attention-view.js`：父类共享外壳 + 两个子类差异视图（「界面各自设计但复用」，D-297）。

## 边界

- **只做通知/拍板**：不把 comments 挂到全 Chorus 其他角落，不做批注版融合（规格 §9.2.2 明示另立规格）。
- **纯文本**：通知正文、comment 正文均为文本；含 HTML 标签按富文本拒绝（`rich-text`），不渲染富文本。
- **不定义 control 通信**；**不改** `team/tools.json`；**不启用** `architecture` 工具组。
- 与 `src/contracts/decision/protocol.ts` 的 `DecisionRequest` **不是同一概念**：那是 agent→用户的运行时拍板请求（`chorus/decision/v1`）；本目录的 `DecisionRequest` 是 §9.2.1 的 AttentionItem 子类，类型命名为 `AttentionDecisionRequest` 以防读串，且不 import contracts/decision。
- 不落持久化、不发 HTTP、不挂 DOM 事件（本目录是对象 + 只读 HTML 字符串）。

## 依赖

- `render-utils.js` 的 `escapeHtml`（唯一渲染依赖）。
- 上游权威：`docs/research/agent-framework/editable-mvp-spec.md` §9.2；`evidence/AGENT-FRAMEWORK-LEARNING-001/notification-comment-user-original-d294.md`（D-294 原文）；`evidence/AGENT-FRAMEWORK-LEARNING-001/v07-rulings-d301.md`（owner 必填 + `UNROUTED_ATTENTION` + 锚点 `start/end/quote`）。

## 设计取舍

- **为什么用判别联合而不是 class 继承**：JS 项目里 `instanceof` 在跨 bundle/序列化后不可靠；`itemType` 是**数据里的**子类标签，序列化后仍成立，也让 UI 能按类型分派而无需导入类。
- **为什么 owner 缺失不在创建时拒绝**：`ownerAgentId` 缺失是**路由**问题（`UNROUTED_ATTENTION`），不是对象非法。若在创建时拒绝，创建者拿到的是一个错误而不是一条「需要补 owner」的真实记录，反而更丢信息（L6：让失败可见）。
- **为什么未路由时 `event: null`**：若产出一个 `ownerAgentId: ''` 的事件，下游会把它当已路由并静默丢弃；`null` 强制调用方显式处理。
- **为什么锚点要求 `quote === bodyText.slice(start,end)`**：`quote` 按规格用于**校验/展示**；只存 start/end 会在正文变化后指向错字，只存 quote 又无法定范围。
- **为什么父类视图抽出 `attentionFields()`**：两个子类必须产出同一顺序的公共字段；写两遍必然漂移。

## 约束

- 文件 ≤300 行（L12）；测试 ≤400 行。
- 任何改变「comment 事件化范围」「owner 路由规则」「锚点字段」的改动都需先改规格/决策，不在本目录自行扩展。
- 不新增全局 CSS 令牌；`shell.css` 本包**未改**（仍 1988 行）——本目录暂无样式规则，避免为未验证的 UI 提前冻结预算。
