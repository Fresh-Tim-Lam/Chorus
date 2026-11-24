# 共享行为台账（SDB 防治）

> **用途**：防止“同一领域行为散写”（Scattered Domain Behavior, SDB）：一个稳定语义的行为被多个业务入口各自手写，造成体验、状态、事件与证据不一致。
> **目标读者**：Lead、owner、dev-implementer、dev-reviewer、后续维护者。
> **关联文档**：[`README.md`](README.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §0.5 L6/L10、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-152–D-155、`scripts/check-shared-navigation.mjs`。
> **状态**：初版台账（2026-11-24）；随新行为与批注持续追加。

## 0. 一页规则

```text
一个行为 = 一个 owner + 一个公共入口 + 一条真实路径 + 一个机器检查 + 一组验收证据
```

出现第二个调用点就收口，不等第三个。

业务代码不得复制行为的细节：

```text
不直接写 DOM 滚动 / 文件打开 / 事件 detail / 状态推进 / 校验规则
只调用 owner 提供的入口
```

## 1. 职责

- 登记跨入口复用的领域行为；
- 指明唯一 owner / 唯一入口 / 允许调用方；
- 给每个行为配机器检查或人工验收；
- 用户批注发现同类问题时，先归类到本台账，再决定是否新增规则。

## 2. 边界

以下不是 SDB，不必强行抽象：

```text
只在一个地方使用的一次性逻辑
纯展示字符串
局部 DOM 事件绑定
一次性脚本 / 实验代码
```

以下必须登记：

```text
跨两个以上入口复用
有状态变化或副作用
涉及校验 / 权限 / 事件 / 证据 / 定位
用户会感知一致性
```

## 3. 当前台账（2026-11-24 审计）

| 行为 | owner / 唯一入口 | 允许调用方 | 机器检查 | 状态 |
|---|---|---|---|---|
| 打开文件引用 | `openFileReference` (`src/desktop/renderer/shell/content/file-reference.js`) | Agent 文件链接、Markdown 内部链接、Decision 证据链接 | NAV1：禁止业务代码直接 `onOpenFile({kind:'file'})` | 已收口；D-153 |
| 内容定位 / 高亮 | `locateByReference` (`file-locate.js` → `b3/locate.js`) | tabs-view（唯一调用点）、FilePage 内部队列 | NAV2：禁止业务代码 `.locateEvidence(...)` | 已收口；D-152 |
| 决策 resolve / amend / ack | `decisionsClient` + DecisionPage controller | DecisionPage、确认面板、重审 ack | 静态检查覆盖部分；需继续补 | 主路径已收口；旧 `decisions-ui.js` 未挂载 |
| 运行时消息提交 | `postRuntimeMessage` (`shell/runtime/post-runtime-message.js`) | Agent composer（活跃）；legacy runtime/sessions UI 仅保留 | NAV3：`api.postRuntimeMessage(...)` 只允许 api/helper/legacy | 已收口；D-156 |
| 决策生命周期事件 | `emitDecision*` (`shell/decisions/events/decision-events.js`) | DecisionPage；sidebar/review ack 只监听 | NAV4：禁止 `new CustomEvent('chorus:decision-')` | 已收口；D-156 |
| 文件读取 | `api.getWorkspaceFile` (`renderer/api.js`) | FilePage、citation | NAV5：禁止直接 `fetch('/api/workspace/file')` | 已收口；D-156 |
| 执行 store 装配 | `createExecutionTaskStore` (`daemon/commands/task-store-factory.ts`) | CLI task、orchestrator | NAV6：禁止直接 `taskGateHook(...)` | 已收口；D-162 |
| 冻结角色校验/视图 | `isFrozenRoleId` / `publicRoleViews` (`runtime/pool/roles.ts`) | CLI create/run、HTTP roles/run | NAV7：禁止直接 `loadRoles(...).map(...)` | 已收口；D-162 |

## 4. 依赖

- 机器门禁：`check-shared-navigation.mjs`（NAV1/NAV2），已接入 `pnpm check`；
- 用户批注：`.chorus/dev-annotations.jsonl`，每条批注必须归类：UI bug / SDB / 语义偏差 / 其他；
- 重复规则：同类批注出现 ≥2 次，必须新增机器检查或协议门禁，不可只修当前点（D-131）。

## 5. 设计取舍

- 不要求所有重复代码都抽象：只管有状态、有副作用、用户可感知一致性的行为；
- 静态检查只抓已知反模式，不能替代 owner 审阅；
- 台账比“口头规范”更适合跨会话交接，因为新 agent 先读台账再写代码。

## 6. 约束

- 新增共享行为必须同步更新本台账与 owner；
- 调用点从 1 变 2 时立即收口；
- 绕过入口的 hotfix 必须同时写 `supersedes`/原因，不能静默留下第二条实现。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-24 | 初版：登记文件打开、定位、决策动作、运行时消息、事件、文件读取；确立 SDB 定义与三层防线。 |
| 2026-11-24 | A3 第一批：登记执行 store 装配与冻结角色校验，新增 NAV6/NAV7。 |
