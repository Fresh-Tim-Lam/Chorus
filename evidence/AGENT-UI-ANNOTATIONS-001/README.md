# AGENT-UI-ANNOTATIONS-001 — Agent UI 新批注实现证据

> **用途**：记录用户新批注状态点、Session 详情与 Markdown 渲染的处理结果。
> **目标读者**：用户、Lead、评审员。
> **关联文档**：[`../../todo/decisions.md`](../../todo/decisions.md) D-194/D-195/D-196、[`../../docs/design/0023-agent-runtime-status.md`](../../docs/design/0023-agent-runtime-status.md)、[`../../docs/design/0024-agent-session-detail.md`](../../docs/design/0024-agent-session-detail.md)。
> **状态**：正式证据，created 2026-11-24。

## 职责

- `result.json`：三个批注的最终状态、API 输出与门禁；
- `annotation-ann-mwvj9rxt.md`：D-199 历史列表置顶批注登记；
- `t0004-history-dropdown.md`：T-0004 实现提交、哈希、门禁结果与未决风险（append-only）；
- `annotation-ann-mwvj9rxt-l6-rejection.md`：用户对 T-0004 的 L6 否决与 D-201 返工任务；
- `t0005-history-dropdown-button.md`：T-0005 圆角矩形框按钮下拉实现提交、哈希、门禁与未决风险（append-only；T-0005 未 complete，形态已被 D-202 覆盖）；
- `t0006-history-topbar.md`：T-0006 圆角矩形（`--radius-md`）固定顶栏历史控件实现提交、哈希、门禁与未决风险（append-only；T-0006 未 complete）；
- `t0007-history-bar-below-tabs.md`：T-0007 按 D-203 把历史下拉移到 tabs 下方独立栏的实现提交、哈希、门禁与未决风险（append-only；T-0007 未 complete，全 tabs 常驻作用域被 D-204 覆盖）；
- `t0008-session-tab-scoped-history-bar.md`：T-0008 按 D-204 把历史栏限定到会话页签的实现提交、哈希、门禁与未决风险（append-only；T-0008 未 complete）；
- `t0009-overlay-popover-same-level-detail.md`：T-0009 按 D-205/D-206 把历史列表改为覆盖式浮层、把命令详情放到与输入框同层的实现提交、哈希、门禁与未决风险（append-only；T-0009 未 complete）；
- `t0009-n1-portal-menu-lifecycle-fix.md`：T-0009 N1（评审指出的 portal 重复菜单残留）修复的提交、哈希、门禁、变异检验与未决风险（append-only；T-0009 仍未 complete）；
- `annotation-tab-style-and-opaque-menu-d207-d208.md`：用户 2026-11-25 15:02 两条新批注登记（D-207 页签同款圆角矩形历史栏、D-208 不透明下拉）；
- `t0010-tab-style-opaque-menu.md`：T-0010 按 D-207/D-208 把历史栏/按钮改为页签同款并让下拉背景不透明的实现提交、哈希、门禁与未决风险（append-only；T-0010 未 complete，T-0009 批准在冲突处被覆盖）；
- `annotation-command-inner-content-same-level-d209.md`：用户 2026-11-25 15:31 新批注登记（D-209：命令详情内部内容也要与输入框同层）；
- `t0011-command-inner-content-same-level.md`：T-0011 按 D-209 移除 `article.agent-command` 包装、把可见详情节点直挂 `section.agent-session` 的实现提交、哈希、门禁与未决风险（append-only；T-0011 未 complete）；
- `annotation-d212-edge-semantics.md`：D-212 `detail-edges` 批注原话、只读源码核对与哈希锚点、示意边 vs 团队架构/协议库候选边界（registered / 待用户与 Lead 裁决；design-only，无代码变更）；
- `t0017-result-band-pane-level.md`：T-0017 按 D-210/D-214 把 `div.agent-command-result` 上提为 `section.content-pane.agent-detail-content` 的直接子节点（历史栏之后、面板之前；仅会话页签可见；无结果直接移除）的实现提交、哈希、门禁与未决风险（append-only；T-0017 未 complete）；
- `annotation-page-scroll-natural-reply-d219.md`：用户 2026-11-25 18:32 对 T-0017 的否决与新要求登记（D-219：整页签滚动、回复自然铺开）；
- `t0021-whole-pane-scroll.md`：T-0021 按 D-219 取消结果内部 `max-height/overflow`、由整页签承载垂直滚动的实现提交、哈希、门禁与未决风险（append-only；T-0021 与 T-0017 均未 complete）；
- `annotation-history-hover-detail-d220.md`：用户 2026-11-25 18:38 新批注登记（D-220：历史下拉项 hover 显示详情悬浮小窗，字段只能来自可证记录）；
- `t0023-history-hover-detail.md`：D-220 精确字段映射（实现前登记）+ T-0023 实现提交、哈希、门禁与未决风险（append-only；T-0023 未 complete）；
- `t0023-n1-js-ratchet-fix.md`：dev-review N1（JS 269→300 棘轮偏差）的拆分修复证据——D-220 职责迁到 `history-hover-detail.js`、内容文件回到 268 行、哈希/行数/门禁与不 rebaseline 声明（T-0023 仍未 complete）；
- `t0018-hide-declared-edges.md`：T-0018 按 D-216 隐藏概览 `detail-edges` 入边/出边的实现证据——行数/哈希、隐藏非否定的行为核对、门禁与未决风险（T-0018 未 complete）；
- `t0024-agent-tools-display.md`：T-0024 按 D-217/D-218 在概览渲染 tools 四态、点击真实工具打开只读悬浮详情窗的实现证据——字段来源、无伪造纪律、门禁与未决风险（替代 T-0019；T-0024 未标记 complete）；
- `t0035-bindings-writer.md`：T-0035 / D-238 通过 bindings writer API 落 12-agent 矩阵与高风险批准的实现证据——校验/审批/原子写/审计/回滚契约、门禁自报与未决风险（append-only；T-0035 未 complete）；
- `t0041-focus-color-scroll-fixes.md`：T-0041 / D-239 按 T-0040 request-changes 补齐焦点所有权、同色头栏渐变、`.cvn-body` 滚动排除与证据更正的实现证据（append-only；T-0040 / T-0041 / D-239 均未关闭）；
- `t0044-chorus-native-smooth-popover.md`：T-0044 / D-241/D-242/D-243 去引导线、Q11 纯色浅染、Chorus-native 令牌几何与 rAF 合帧拖拽的实现证据（append-only；T-0044 / D-239 未关闭，L5/L6 未做）；
- `t0045-popover-hover-persistence.md`：T-0045 / D-244 持久窗口不被无关悬停关闭、hover 预览的门控与 verify 按钮删除的实现证据（append-only；T-0045 / D-239 未关闭，L5/L6 未做）；
- 本 README：索引。

## 边界

CDP 自动点击详情两次超时；API 与单测已验证，不把 CDP 点击写成通过。状态来自 queue/slice events，未记录即 unknown。

## 依赖

`/api/runtime/status`、`/api/runtime/events/:id`、Markdown renderer、slice events。

## 设计取舍

一屏一命令，旧记录折叠为历史；过程只展示可证事件，不伪造思考链/工具调用。

## 约束

append-only；不记录 API key；批注未关闭的用户点检项仍以用户确认关闭为准。
