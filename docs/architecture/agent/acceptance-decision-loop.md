# Acceptance Decision 事件闭环（改完自动进拍板）

> **用途**：把用户“我要求改前端某功能→改完→拍板页面出现验收项，并指示如何验收”落成可执行契约：验收项是**独立 DecisionRequest**（不是任务完成状态），由任务 owner 在 `task.completed` 后生成，进入现有 Decisions 屏/DecisionPage，**只有 user 拍板才算验收通过**；agent 不得自报通过。本文定义 schema/kind、事件、创建/审批、幂等、证据、状态机、UI 预留与 P0/P1。
> **目标读者**：用户（拍板）、Lead、dev-implementer、dev-reviewer、design-lead（DecisionPage）、daemon/API owner。
> **关联文档**：[`decision-workspace-scope.md`](decision-workspace-scope.md)（跨工作区拍板）、[`pre-read-decision-pack.md`](pre-read-decision-pack.md)（Decision 数据包）、[`../../../src/contracts/decision/protocol.ts`](../../../src/contracts/decision/protocol.ts)（DecisionInput/Record/kind/action）、[`../../../src/contracts/decision/validation.ts`](../../../src/contracts/decision/validation.ts)（kind/action 校验）、[`../../../src/daemon/decisions/decision-store.ts`](../../../src/daemon/decisions/decision-store.ts)、[`../../../src/tasks/task-store.ts`](../../../src/tasks/task-store.ts)（`task.completed` 事件）、[`../../../.chorus/metrics/README.md`](../../../.chorus/metrics/README.md)（新事件 kind 必须先登记）。
> **状态**：设计 v0（2026-11-22，product-architect，task-202）；**只设计，不实现**；新增 kind/payload 需 Decision 契约与 UI 团队评审。

## 0. 用户需求与结论

> 用户原话要点：“一些事件，比如我要求修改前端某个功能，改完之后‘拍板页面’应该出现对应的验收项，验收项里面应该给出指示如何验收。”

**结论**：
1. 任务 `task.completed` 只代表**实现完成 + 证据齐全**，**不等于验收通过**。
2. 完成事件触发 agent 生成 **Acceptance DecisionRequest**（新 Decision kind `acceptance`），进入现有 `/api/decisions` / Decisions 屏；不新建一套 board。
3. 验收项必须包含：来源任务、变更点、实现证据、**可执行验收步骤**（路径/页面/命令/预期/通过标准/证据）、环境、预期结果、失败回退、操作路径。
4. **只有 user** 能 `approve`（通过）/`reject`/`request_changes`；agent/Lead 不能自报通过，不能 `defaultAction` 自动通过。
5. 前端只做**契约/占位**，不实现；批准/要求修改复用现有 composer 动作。

## 1. 复用 Decision 还是新建？

| 方案 | 描述 | 评价 |
|---|---|---|
| **A（推荐）** | 现有 `/api/decisions` + 新增 `kind:'acceptance'` + 结构化 `acceptance` payload | 复用审批/幂等/审计/Decisions 屏；语义清晰、可按 kind 过滤；需要 additive schema 与 UI 展示 |
| B | 复用 `kind:'confirm'`，把验收信息塞进 summary/evidence | 无新 kind，但语义弱、无法稳定展示步骤/证据；UI 靠约定识别 |
| C | 新建 AcceptanceRecord/board/API | 隔离强，但重复审批/看板/跨工作区/权限逻辑；与“拍板页面”目标背离 |

**推荐 A**；本文按 A 定义。`acceptance` 是 Decision 的**子类型**，不是新任务状态。

## 2. 契约 schema（additive）

### 2.1 DecisionInput 扩展

```ts
// 现有字段不变；新增：
kind: 'acceptance'
acceptance: AcceptancePayload
// 不使用 options/recommendation/defaultAction；blocking=false
```

- `DECISION_KINDS` 增加 `'acceptance'`；`DecisionAction` 复用现有 `approve | reject | request_changes`（`choose` 对 acceptance 非法）。
- `acceptance` 仅在 `kind==='acceptance'` 时必填；其他 kind 出现该字段 → 校验失败。
- `blocking` 固定 `false`（验收不阻塞实现完成；失败由 rework 流程处理）；`defaultAction` 禁止。
- `requestedBy.member` = 创建者（task owner/implementer），`task` = 来源 taskId；`title` 以 `[验收]` 开头。
- 旧记录/旧 reader 忽略新 kind/payload；不重写历史 journal；新记录 additive。
- 兼容：部署顺序 = daemon/validation 先支持 kind → creator 才能创建；未部署前 feature flag 关闭。

### 2.2 AcceptancePayload（`chorus/acceptance/v1`）

```ts
interface AcceptancePayload {
  schema: 'chorus/acceptance/v1';
  source: {
    taskId: string;
    taskRevision: number;          // 任务完成时的 revision
    taskTitle: string;
    changeRequestRef?: string;     // 用户变更请求/原话引用（task/request 路径或 id）
    completedAt: number;           // 来自 task.completed
    completionEvidence: EvidenceRef[]; // 任务完成证据（至少 1）
  };
  changePoints: ChangePoint[];     // 至少 1
  implementationEvidence: EvidenceRef[]; // diff/commit/test/log（至少 1）
  environment: {
    workspaceId?: string;
    workspaceName?: string;
    version?: string;
    build?: string;
    url?: string;                  // 页面/服务地址
    setup?: string[];              // 前置步骤（可选）
  };
  steps: AcceptanceStep[];         // 1–20，可执行
  expectedOutcome: string;         // 用户应看到/得到什么
  failureHandling: {
    symptom?: string;              // 失败表现
    rollback: string;              // 回退/恢复操作
    recovery?: string;             // 重试/排查
  };
  operationPath: string[];         // 进入验收页面的操作序列（导航/命令）
  evidence: EvidenceRef[];         // 验收相关截图/日志/E2E/命令输出
  limits?: { maxSteps?: number; maxEvidenceBytes?: number }; // 可选，服务端 clamp
}

interface ChangePoint {
  id: string;
  kind: 'file' | 'route' | 'behavior' | 'config' | 'api';
  ref: string;                     // 文件路径/路由/接口/配置项
  summary: string;                 // 改了什么
}

interface AcceptanceStep {
  id: string;
  order: number;
  title: string;
  action: 'navigate' | 'click' | 'input' | 'run' | 'observe' | 'api';
  path: string;                    // URL/路由/命令/文件
  target?: string;                 // selector/endpoint/参数
  expected: string;                // 预期现象
  passCriteria: string;            // 判定通过的标准（可观察）
  evidenceRefs?: string[];         // 该步骤对应截图/日志 id
}

interface EvidenceRef {
  id: string;
  type: 'screenshot' | 'log' | 'test' | 'diff' | 'file' | 'url' | 'command';
  path: string;                    // workspace-relative 或受控 URL
  label: string;
  sha256?: string;                 // 文件证据必须可校验
  createdAt?: number;
  redacted?: boolean;              // 含敏感信息时已脱敏
}
```

**校验（fail closed）**：
- `source.taskId`/`taskRevision`/`completedAt` 必须来自真实 `task.completed`；无完成事件不得创建。
- `changePoints` ≥1；`implementationEvidence` ≥1；`steps` 1–20；`operationPath` ≥1；`failureHandling.rollback` 非空。
- 每个 step 必须有 `path` + `expected` + `passCriteria`；禁止“打开看看/页面正常”这类不可判定描述。
- **UI 变更**至少 1 个 screenshot/log/E2E 证据；非 UI 变更至少 test/log/command/diff。
- 文件证据必须存在/可读且 `sha256` 匹配；URL 需白名单/本地；不得伪造、不得指向不存在路径。
- `acceptance` 必须在创建时通过校验；不合法 → 不创建 Decision（返回错误），任务仍保持 completed，但记录“验收项缺失”告警。
- 长度限制：title ≤200、summary ≤4000、step 文本 ≤500、证据数 ≤10、总 payload ≤64KB（P0 建议，P1 可调）。

## 3. 事件闭环

```text
用户变更请求（用户/Lead 记录）
   └─ 任务创建 → claim → 实现/测试 → 证据落盘
        └─ task.completed 事件（现有 task-store；含 evidence/revision）
             ├─ 运行时/触发钩子：agent 生成 AcceptancePayload（草案）
             ├─ 校验：来源任务/变更点/证据/步骤/回退/路径
             ├─ 通过 → POST /api/decisions（kind=acceptance）
             │        └─ 写 decisions.jsonl（append-only）+ acceptance.requested 事件
             └─ 不通过 → 不创建；告警/重试；任务仍 completed（≠验收通过）
                  │
                  ▼
        Decisions 屏左栏出现验收项（kind 徽标/待验收筛选）
             └─ DecisionPage：来源/变更点/证据/步骤/预期/回退/操作路径
                  ├─ user approve → resolved + accepted（验收通过）
                  ├─ user reject → resolved + rejected（验收不通过）
                  ├─ user request_changes → resolved + changes_requested（要求修改，需 note）
                  ├─ 过期 → expired（不自动通过）
                  └─ 取消/被新版本取代 → cancelled
```

**事件 kind（新 kind 必须先登记 `.chorus/metrics/README.md`）**：
- `acceptance.requested`：创建验收 Decision 时；`{task, decisionId, agent, revision}`。
- `acceptance.resolved`：user resolve 时；`{task, decisionId, action, actor:'user', revision}`。
- `acceptance.expired`（可选）：过期扫描时；不得自动通过。
- **不新增**“acceptance.passed_by_agent”之类事件；AI 不能写通过。

## 4. 谁创建 / 谁审批

| 角色 | 职责 | 禁止 |
|---|---|---|
| **task owner / implementer agent** | 任务 `completed` 后生成 AcceptancePayload 草案并创建 Decision；提供实现证据/步骤/回退 | 不能审批/不能自报“已通过”；不能把未验证写入 accepted |
| **Lead** | 可做**完整性预检**（步骤/证据/路径是否齐全）、协调多 agent 汇总、必要时代创建（`requestedBy.member=lead`）；不能替代 user 审批 | 不能 `approve/reject/request_changes` 验收（除非以 user 身份操作，仍受 actor=user 限制）；不能伪造证据 |
| **dev-reviewer** | 可选独立预检：步骤可执行性/证据完整性；输出建议 | 不能审批/不能判定验收通过 |
| **user** | 唯一审批者：approve / reject / request_changes；可按步骤复核 | 不要求逐步骤持久化；最终动作是验收结论 |
| **runtime** | 事件触发、校验、写 Decision/审计；不自动 approve | 不得自动通过、不得 defaultAction |

- **creator ≠ approver**：创建者只能是 agent/Lead；审批 actor 固定 `user`（现有 HTTP 层强制）。
- 多 agent 任务：Lead 汇总/指定一个 creator；其他 agent 只提供证据，避免重复验收项。
- 如果 creator 无法创建（工具不可用），Lead 可代创建但需保留原始 owner/证据来源；仍由 user 审批。

## 5. 幂等与版本

- `idempotencyKey = acceptance:<workspaceId>:<taskId>:<taskRevision>`（≤200；workspaceId 可省略则用 taskId+revision；建议显式）。
- 同一 task/revision 重复创建 → 返回已有 Decision（idempotent），不产生重复验收项。
- 任务 rework 后再次 `task.completed` → 新 `taskRevision` → 新 key/新验收 Decision；旧 pending 可 `cancelled`（superseded），保留审计。
- 已 accepted/rejected 的验收项不可重复 resolve；重复 → 409/not-pending（沿用现有 Decision 规则）。
- 过期由 `expiresAt` 读取展示为 expired，**不自动通过**；重新验收需新版本/新 Decision（用户/Lead 决定）。
- 幂等键与 Decision id 一起写入 acceptance payload/source，供审计。

## 6. 状态机（验收视角）

```text
draft (agent 侧，未创建；可失败/丢弃)
  └─ POST 成功 → pending
        ├─ user approve → accepted        (resolved; 验收通过)
        ├─ user reject → rejected         (resolved; 验收不通过)
        ├─ user request_changes → changes_requested (resolved; note 必填)
        ├─ expiresAt 到 → expired         (不通过、不自动执行)
        └─ cancel/superseded → cancelled  (不通过；保留记录)
```

| DecisionRecord 状态 | resolution.action | 验收状态 |
|---|---|---|
| `pending` | — | 待验收 |
| `resolved` | `approve` | **accepted（通过）** |
| `resolved` | `reject` | **rejected（不通过）** |
| `resolved` | `request_changes` | **changes_requested（要求修改，note 必填）** |
| `expired` | — | expired（不通过） |
| `cancelled` | — | cancelled（不通过） |

- 不新增 `acceptanceState` 持久字段（避免 schema 再扩）；由 `status + resolution.action` 派生；UI 显示派生状态。
- `request_changes` 不自动 reopen task；Lead/user 决定是否重开/返工；重开后再完成 → 新 revision/新验收。
- `rejected` 不自动改任务状态；任务仍 completed（实现事实），但验收失败；需要返工时由 Lead 重开任务。
- **completed = 实现完成；accepted = 用户验收通过**；二者不可互相替代。

## 7. 与任务 `completed` 的关系

- `task.completed` 是现有事件（`task-store` 在完成校验通过后写），代表实现 + 证据；**不写 accepted**。
- Acceptance Decision 只在 `task.completed` 成功后创建；`task.completion_rejected`（完成校验失败）不创建验收项。
- 任务板可显示“待验收/已验收/验收不通过”的投影徽标（P1），但**任务状态仍 completed/in_progress**，不新增任务状态；验收状态只存在于 Decision。
- 若 acceptance 创建失败（校验/IO），任务保持 completed，但产生告警/指标；不得把“没有验收项”当“验收通过”。
- 若 task 被重开（若后续支持）并再次完成，旧 pending acceptance 应 supersede/cancel；新 acceptance 新 revision。

## 8. 验收步骤如何生成/校验（可执行、带证据）

**生成要求**：
1. 从真实变更点/路由/测试出发，不写泛泛描述；至少一个步骤能直接对应“用户看到的改动”。
2. 每一步给：操作（navigate/click/input/run/observe/api）、路径/命令/选择器、预期、通过标准、证据引用。
3. 环境/版本/地址写清；前置 setup 可选；操作路径（怎么进到页面）单独列出。
4. 失败回退必须可执行（命令/操作/恢复数据），不能写“联系开发”。
5. 证据必须来自实际产物：截图、E2E/测试日志、命令输出、diff/commit；文件证据带 sha256。

**例子（前端功能修改）**：
```text
source: task T-0123, revision 4
changePoints: [{kind:'route', ref:'/settings/profile', summary:'保存按钮改为即时保存'}]
steps:
  1. action=navigate, path=/settings/profile, expected=页面加载, passCriteria=标题/表单可见
  2. action=input, path=/settings/profile, target=#display-name, expected=可输入, passCriteria=输入回显
  3. action=click, target=[data-test=save], expected=出现“已保存”提示, passCriteria=toast 文本+无报错
  4. action=observe, expected=刷新后值保留, passCriteria=重新加载仍显示新值
evidence: screenshot-before.png, screenshot-after.png, e2e-log.txt
failureHandling.rollback: 重新加载页面；如数据异常执行 <回滚命令/恢复步骤>
operationPath: 打开 Settings → Profile
```
- 允许 agent 写步骤/预期，但**不能写“已验证通过”**；验收结论只能由用户动作产生。
- 步骤可复制/可执行；UI 提供 copy 命令/打开路径；P0 不自动执行。

## 9. DecisionPage / 左栏 UI 预留（不实现）

### 9.1 左栏
- 验收项与普通 Decision 同列；显示 kind 徽标 `验收` + workspace 前缀（跨工作区时）。
- 建议新增 kind 过滤 `待验收`（pending + kind=acceptance）；不改变现有“全部/阻塞/可后置/已决”四项语义。
- 计数包含验收项；已决包含 accepted/rejected/changes_requested（各自徽标区分）。

### 9.2 DecisionPage（占位契约）
```text
[验收] <title>                         [待验收/通过/不通过/要求修改]
来源：task T-xxxx / 用户变更请求 / 完成时间 / 环境（workspace/version/url）
变更点：file/route/behavior...（ref + summary）
实现证据：diff/commit/test/log/screenshot（路径+hash+打开/预览）
操作路径：1) ... 2) ...
验收步骤：☐ 1. action + path/target；预期；通过标准；证据
          ☐ 2. ...
预期结果：
失败回退：rollback / recovery
证据：截图/日志/E2E；可复制命令
[通过] [要求修改（必填说明）] [不通过（必填说明）]   ← 复用现有 composer
提示：任务完成 ≠ 验收通过；只有你批准才通过；AI 不会自动判定
```
- 步骤勾选为本地辅助（P0 不持久化）；最终以 user 动作为准；P1 可持久化逐步骤结果。
- 证据缺失/不可读/哈希不符 → 禁用通过按钮或标记异常；不能凭 AI 描述放行。
- 不改现有 DecisionPage 实现；组件/路由命名由 design-lead 定（建议 `AcceptancePanel`/`AcceptanceStepList`/`AcceptanceEvidence`）。
- 移动端/窄屏：步骤纵向；证据缩略图；横向不溢出。

## 10. P0/P1 切片与回滚

| 切片 | 内容 | 回滚 |
|---|---|---|
| **P0.1** | Decision 契约 additive：kind `acceptance` + AcceptancePayload schema/校验（fail closed） | 关闭 feature flag，不创建新 kind；旧记录不受影响 |
| **P0.2** | `task.completed` 触发 agent 生成/校验/创建 Decision；幂等；失败告警 | 关闭钩子 → 不生成验收项（任务仍 completed）；不伪造通过 |
| **P0.3** | Decisions 屏左栏 kind 徽标/待验收筛选 + DecisionPage 只读展示（步骤/证据/回退/路径） | 隐藏验收 UI；普通 Decisions 照常 |
| **P0.4** | 复用 composer 的 approve/reject/request_changes；audit/metrics 事件登记；无 defaultAction | 禁用 resolve 入口；pending 保留 |
| **P1.1** | 步骤 runner/E2E 自动截图/命令执行（仍不自动判通过）、逐步骤结果持久化 | 关闭自动化，回手工步骤 |
| **P1.2** | 验收历史/统计、任务板投影、rework/reopen 工作流、批量验收 | 关闭投影，Decision 保留 |
| **P1.3** | 证据保留/脱敏/大小限制、跨工作区验收视图 | 回 P0 展示 |

- **无 DecisionRecord 破坏性变更**：新 kind/payload additive；旧 reader 忽略；不重写 journal；回滚不迁移数据。
- 事件 kind 登记是 P0 前置：`.chorus/metrics/README.md` 先登记 `acceptance.requested/resolved`（可含 expired），未登记不得写。

## 11. 风险

| 风险 | 缓解 |
|---|---|
| AI 自报通过/伪造证据 | 只有 user 能 resolve；kind 创建即 pending；无 defaultAction；文件证据 hash；禁止 agent actor |
| 步骤不可执行/太泛 | schema 强制 path/expected/passCriteria；creator 校验；reviewer/Lead 预检；反例 |
| 证据过期/环境漂移 | 记录 version/build/url/时间；重建后标记 stale，需重新验收 |
| completed 被误当 accepted | 文案/徽标/接口分离；任务状态不变；无自动 accepted |
| 验收项重复/风暴 | idempotencyKey；一 task revision 一条；supersede 旧 pending |
| 用户不处理导致 pending 堆积 | 不自动通过；提醒/统计；P1 批量/过期策略（仍不自动通过） |
| 验收失败与任务重开混淆 | request_changes/rejected 不自动重开；Lead 明确决策；新 revision 新验收 |
| 截图/日志泄密 | redacted 标记；本地存储；P1 脱敏/权限；不注入外部 |
| UI 复杂/跨工作区 | 复用 Decision 列表 + workspace 前缀；P0 只读展示；P1 增强 |
| 契约膨胀 | payload 版本化 `chorus/acceptance/v1`；限制 steps/evidence/bytes；P1 再扩展 |

## 12. 决策包条目（待拍板，A/B/C）

| # | 问题 | A | B | C | 推荐 |
|---|---|---|---|---|---|
| **AD1** | 用新 kind 还是复用 | **新 `kind:'acceptance'` + payload** | 复用 `confirm` + payload | 独立 Acceptance board/API | **A** |
| **AD2** | 谁创建 | **task owner agent（Lead 可代创建/预检）** | Lead 统一创建 | runtime 全自动生成（无 agent 语义） | **A** |
| **AD3** | `blocking` | **false（不阻塞实现）** | true（阻塞后续） | 仅 accepted 才允许 close | **A** |
| **AD4** | 证据门槛 | **UI 必截图/日志；非 UI 必 test/log/command/diff** | 仅需文字说明 | 证据可选 | **A** |
| **AD5** | 失败/要求修改后 | **不自动重开任务；Lead 决策；新 revision 新验收** | 自动 reopen task | 自动 reject 过期项 | **A** |
| **AD6** | 左栏 | **kind 徽标 + 待验收筛选** | 只显示在“全部” | 单独一级导航 | **A** |
| **AD7** | 过期 | **expired 不通过、不自动执行** | 自动通过 | 自动取消 | **A** |
| **AD8** | 逐步骤结果 | **P0 本地勾选不持久化；P1 持久化** | P0 就持久化 | 不记录步骤 | **A** |

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-22 | v0 | 首版（task-202）：Acceptance Decision 事件闭环、加 kind/payload schema、task.completed 触发、creator/approver 边界、幂等/状态机、证据与步骤校验、DecisionPage 预留、P0/P1/回滚、风险、AD1–AD8 待拍板 | product-architect |
