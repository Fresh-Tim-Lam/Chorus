# Skill: `cdp-real-machine-evaluation`（v0.2，active/bootstrap）

> **用途**：Chorus 第一个自有 Skill——用 **CDP 真机证据**验收 UI/渲染/交互，覆盖零依赖客户端、就绪三态、保真签名、自证/sabotage、冻结 fixture、K2 证据分级；面向 EXP-002 B4 与后续 UI 验收。**不是 DSH `~/.agents/skills` 宿主技能**，是 Chorus 仓库内可版本化、可评审的程序性知识。
> **目标读者**：dev-implementer（执行）、dev-reviewer（独立复核）、Lead、实验负责人、用户。
> **关联文档**：[`README.md`](README.md)（Chorus Skill 注册表/EXP 消费）、[`cdp-real-machine-evaluation-bootstrap.md`](cdp-real-machine-evaluation-bootstrap.md)（bootstrap 证据链/verdict）、[`../concepts/skill-tool-agent-capability.md`](../concepts/skill-tool-agent-capability.md)、[`../../experiments/exp-002-memoria-preview-protocol.md`](../../experiments/exp-002-memoria-preview-protocol.md)（首个消费者）、[`../../../evidence/README.md`](../../../evidence/README.md)（正式证据根语义）、[`../../research/memoria-cdp/report.md`](../../research/memoria-cdp/report.md)（经验来源）、[`../../conventions/review-protocol.md`](../../conventions/review-protocol.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §4/§7。
> **状态**：Skill **`active`（bootstrap；仅 P0 文档/命令模板）v0.2**（2026-11-23，product-architect，task-215/216/217/240）；**无 runner/loader/自动注入**；SK2 证据见 [`cdp-real-machine-evaluation-bootstrap.md`](cdp-real-machine-evaluation-bootstrap.md)；CDP3/CDP4 仍“Lead 按解释记录，待用户复核”；**active ≠ runtime 已实现、≠ EXP-002 已登记、≠ 用户验收产品**。EXP-002 的 `uses_skills` 正式登记仍待 EXP 负责人补。

## 0. 一句话与边界

> 在**真机 Electron + GPU** 环境中，用零依赖 CDP 取得可复核证据（截图/DOM/签名/就绪/自证/sabotage），按 EXP/任务协议判定；**任何“通过”都必须由证据 + 独立 reviewer/用户确认，不由 agent 自报**。

- **Skill ≠ EXP**：本 Skill 给方法；EXP-002 是实验（假设/臂/指标/阈值/停止/accept），Skill 不替 EXP 拍板。
- **Skill ≠ Tool**：本文可给命令模板，但不注册执行接口；runner/loader 未实现。
- **Skill ≠ DSH 宿主技能**：不写 `~/.agents/skills`，不依赖宿主 skill 加载；Chorus 项目内文档资产。
- **Skill ≠ reviewer verdict**：reviewer 判“是否符合本 Skill”；EXP accept/reject 由实验 owner/Lead/user 定。

## 1. 触发 / 非触发

**触发（满足任一）**：
- 需要**真机/浏览器证据**的 UI、渲染、交互、性能、验收（尤其前端功能改完）。
- EXP 预注册声明 `uses_skills: [cdp-real-machine-evaluation@v0.1]`（如 EXP-002 B4）。
- 需要截图/DOM/签名/自证/sabotage 作为可复核证据，而不是“代码存在/单测绿”。
- 需要区分真机与无头，避免跨模式假 diff。

**非触发**：
- 纯单元/逻辑测试、无需浏览器证据的改动。
- 只做静态代码检查/类型/构建（用其他门禁）。
- 无 Electron/CDP 目标且无法合法 attach（记录 `blocked`，不伪造）。
- 用户/协议明确只要求 mock 证据（标注非真机，不升级为验收）。

## 2. 输入

| 输入 | 必需 | 说明 |
|---|---|---|
| `cdpEndpoint` | 是 | 本地 loopback CDP（`http://127.0.0.1:<port>`）；只 attach 既有 Electron，不启动任意远程浏览器 |
| `target` | 是 | 目标页面 URL/origin；从 `/json/list` 选择；过滤 `devtools://`、`about:blank` 等 |
| `allowedOrigins` | 是 | 允许 attach/断言的 origin 白名单；跨 origin 导航记 `blocked`/限制 |
| `mode` | 是 | `real` 或 `headless`；**同一指标不得混用** |
| `fixtures` | 是 | fixture 清单 + `sha256/bytes/lines`；真实文档只读，写测试用副本 |
| `scenarios/assertions` | 是 | 目标断言/交互剧本；定位用块序号+块内字符偏移，不用像素/行号 |
| `environment` | 是 | Electron 版本、build/commit、OS、devicePixelRatio、viewport、mode |
| `evidenceRoot` | 是 | **正式证据根**：默认 `evidence/<exp-id>/<phase>/`（如 `evidence/EXP-002/B4/`）；EXP 可覆盖但必须是语义化 evidence 目录，**不得默认 `artifacts/`** |
| `timeout` | 否 | 默认 10s；超时记 `timeout` |
| `selfTest/sabotage` | 否（P0 建议必跑） | 就绪自证 S0–S3、签名自证 G-a..G-e、≥2 sabotage |
| `skill_deltas` | 否 | 相对本 Skill 的加严/差异；必须显式，不得静默放宽 |

**输入红线**：不得为了跑通而改页面源码/CSP/安全策略；不得 attach 非授权 origin；不得把真实用户文档写入。

## 3. 输出

| 输出 | 内容 |
|---|---|
| `result.json` | 每个 fixture/断言的结果；必含 `mode`、`credential`、`evidenceRoot`、`env`、`build`、`target`、`readyState`、`assertions`、`limitations`、`skipped` |
| `screenshots/*.png` | 真实截图（真机模式）；命名含 fixture/step/time；不得复用旧截图冒充 |
| `dom/*.json` | DOM 事实/断言快照（结构/可见文本/块 id），不依赖像素 |
| `signature.json` / `signature-self-test.json` | 保真签名、归一化、self-test G-a..G-e、schema_error 记录 |
| `sabotage.json` | 负向验证：sabotage 用例必须 FAIL；通过=FAIL |
| `ready-self-test.json` | S0 正常→ready；S1 延迟/未完成→非 ready；S2 异常→failed；S3 超时→timeout |
| `manifest-before/after.json` | fixture sha256/bytes/lines；前后不一致=FAIL |
| `reviewer-verdict.json` | 非作者 reviewer 的 verdict/checklist/证据覆盖（见 §8） |
| `limitations.md` | 量具盲区/未覆盖项/环境限制；不得隐藏 |

**输出红线**：没有 `mode/credential` 的结果 JSON = `schema_error`/无效；没有截图/DOM/自证不得声称真机通过；不得输出“用户已通过”。

## 4. R1–R5 步骤（执行纪律）

### R1 零依赖 CDP 客户端

- Node ≥22 内置 `WebSocket`/`fetch` 直连 Electron CDP；**禁止** selenium/playwright/puppeteer/CDP npm 包。
- 流程：`/json/version` 就绪 → `/json/list` 找 Chorus target → attach；`Runtime.evaluate`（`awaitPromise`/`returnByValue`/`userGesture`，检查 `exceptionDetails`）；`Input.dispatchKeyEvent`/`Input.dispatchMouseEvent`（`button:'left'`、`modifiers`）做受信任输入；`Page.captureScreenshot` 存 PNG；结束清理。
- **Chorus 是 Electron**：target/启动参数/端口按本次 env 记录；不得沿用 Memoria 的 Edge/WebView2 端口或 `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS`。
- 每份结果带 `mode` + `credential`（§5）；缺字段 → 无效证据。

### R2 就绪三态 + DOM 事实（禁 sleep/getBBox）

- 三态：`ready` / `timeout` / `failed`；**headless 一律 `inconclusive`**，不得记 ready/pass。
- 判据：渲染完成 Promise/信号、块 id 数量稳定、公式/Mermaid 完成状态、无 pending、连续 3 个 rAF idle 且 DOM 无变化；用 Chorus 自己的完成信号，不抄 Memoria 私有字段名。
- **禁止**固定 `sleep(N)`、固定帧等待、用 `getBBox`/布局测量代替 DOM 事实；超时 10s 记 `timeout`，异常/页面错误记 `failed`。
- 就绪自证 S0–S3 必须落 `ready-self-test.json`。

### R3 双投影保真签名 + 非确定剥离 + schema_error + 自证/sabotage

- A 投影=结构（块类型/顺序/DOM 标签/可见文本）；B 投影=保真（公式/Mermaid/表格/图片/代码/链接标记）；`fidelitySignature = sha256(规范化投影)`；schema 版本冻结，中途不换口径。
- 剥离非确定内容：Mermaid 随机 SVG id、MathJax `MJX-*` id、`data-block-id`/`data-src-*` 等易变属性、CSS `#id` 引用、空白/实体归一化；剥离后仍能区分真内容变化。
- 比较器状态：`match`/`diff`/`unsupported`/`schema_error`；**`schema_error` 必须 FAIL**（缺字段/坏 schema 不静默 match）；`unsupported` 不计失败；唯一比较器，不另写第二判据。
- 自证：G-a 双跑一致；G-b 注入变化必报；G-c `unsupported` 不计失败；G-d 只改文本必报；G-e 缺字段/坏 schema 必 FAIL；≥2 sabotage 必须 FAIL（sabotage 通过=FAIL）。
- 禁止跨模式比较；禁止用“跟 Memoria legacy 一致”代替 Chorus 投影。

### R4 冻结 fixture + sha 守卫 + “块内第 N 字符”剧本

- 测量前冻结 fixture 与真实文档基线（`manifest.json`：sha256/bytes/lines/env）；测量前后各算一次 sha，任一变化=FAIL 并点名文件；真实文档只读。
- 定位：块序号 + 块内第 N 字符（`{fixture, blockOrdinal, charOffset, expectedAnchor/文本}`），**不用绝对像素/行号/getBBox**；同一剧本跨臂复用。
- citation 精确选区归 B3（EXP-002）；本 Skill 只复用块/字符锚点做截图/断言/L6，不另立 citation 门禁。

### R5 K2 证据分级与量具盲区

- **代码存在 ≠ 真机证据**；每条结论必须绑定 `evidenceRoot` 下可复核产物（result JSON/截图/DOM/自证/sabotage）；无条目级证据不升级为通过。
- 记录“测的是哪条产品路径”（真实用户路径 vs 测试壳/mock）；mock/单测不作为真机证据。
- reviewer 独立抽检、不看实现者结论；实现者自报 PASS 不是验收（AGENTS §0.5 L2/L5）。
- 不得把 Memoria 的 `✅·K2`/截图/读数当 Chorus 证据。
- 复核清单至少覆盖 R1–R5、mode/credential、每条结论→artifact。

## 5. 真机 / 无头互斥与凭证

| 项 | 真机（real） | 无头（headless） |
|---|---|---|
| 环境 | Electron + GPU | `--disable-gpu` 等无 GPU |
| 凭证 | **`credential.gpuWebgl === true`** + userAgent/Electron/version/devicePixelRatio | 记 `mode:headless`；结果 `inconclusive` |
| 用途 | 验收/性能/渲染/手感 | 开发 smoke/快速回归 |
| 比较 | 不得与无头跨模式比较 | 不得冒充真机 |
| 结果字段 | `mode:"real"`、`credential{...}`、`env`、`build/commit` | 同，但 `credential.gpuWebgl` 必须记录（通常 false） |

- `gpu.webgl !== true` 仍记真机通过 = **FAIL/无效**；缺 `mode/credential` = `schema_error`。
- 真机启动坑沿用调研报告：确保 `#preview`/视图、等目标文档路径稳定、过滤 DevTools 页；Chorus 用自己的启动/端口，不照搬 Memoria WebView2。
- 读数口径：页面内 `performance.now()` 埋点；脚本只发指令，不把 CDP 往返/轮询算进读数。

## 6. 禁止项（红线）

1. **禁止固定 `sleep(N)`/固定帧等待**；就绪必须 DOM 事实 + idle。
2. **禁止 `getBBox`/布局测量**代替 DOM 就绪/定位。
3. **禁止放宽 CSP/安全策略**：`script-src` 不得开 `unsafe-inline`/`unsafe-eval`；`style-src 'unsafe-inline'` 暂留（不视为安全通过，目标后续收紧）；CSP 阻止时记 `blocked`/`unsupported`，不改安全策略（含 `--disable-web-security`、删 CSP、改页面 meta）。**此项为 Lead 按解释记录，待用户复核（2026-11-22）**。
4. **禁止假通过**：缺字段当 match、`failed:0` 当 pass、异常被 catch 吞、旧截图/旧 DOM 冒充、未等目标文档就判完成、agent 自报 PASS。
5. **禁止跨模式比较**（真机 vs 无头 = 假 diff）；禁止混用同一指标。
6. **禁止用 Memoria 私有 DOM 类名/窗口化/全量渲染实现/其机器性能数字**照搬；禁止把 Memoria 证据当 Chorus 证据。
7. **禁止修改 fixture/真实文档**、伪造 sha、跳过 sha 守卫。
8. **禁止 attach 非授权 origin/远程 CDP**；禁止为跑通改被测页面源码。
9. **禁止用 Skill 替代 user 验收/EXP 决策**；reviewer verdict 也不能替代 L6。

## 7. 证据布局 / 自证 / sabotage

建议（EXP 可指定根；**默认 `evidence/<exp-id>/<phase>/`**）：

```text
<evidenceRoot>/
  result.json
  screenshots/
  dom/
  signature.json
  signature-self-test.json
  sabotage.json
  ready-self-test.json
  manifest-before.json
  manifest-after.json
  reviewer-verdict.json
  limitations.md
```

- **正式证据根约定**：默认 `evidence/<exp-id>/<phase>/`（如 `evidence/EXP-002/B4/`），可 commit、append-only；**不得默认 `artifacts/`**。`artifacts/` 只放 runner 临时/可重建工作区；`evidenceRoot` 必须写进 result JSON。
- **自证**：S0–S3 就绪、G-a..G-e 签名、≥2 sabotage；自证失败 = Skill 使用失败，不得继续宣称通过。
- **sabotage**：故意不剥离随机 id/把缺字段当 match 等必须 FAIL；sabotage 通过=FAIL。
- **证据保留**：截图/DOM/JSON 不得静默覆盖；失败证据保留供复盘；敏感信息脱敏（`redacted`）。
- **无证据**：记录 `blocked`/`inconclusive`，不写“通过”。

## 8. Reviewer verdict（非作者独立评审）

```ts
interface SkillReviewerVerdict {
  reviewer: string;              // 非作者
  skillId: 'cdp-real-machine-evaluation';
  version: string;
  taskOrExp: string;
  verdict: 'approve' | 'request-changes' | 'block';
  checklist: {
    r1ZeroDependency: boolean;
    r2ReadyTriState: boolean;
    r3SignatureSelfTest: boolean;
    r4FixtureSha: boolean;
    r5K2Evidence: boolean;
    modeCredential: boolean;
    forbiddenRedlines: boolean;
    conclusionToArtifact: boolean;
  };
  evidenceCoverage: string;      // 覆盖哪些 fixture/结论
  gaps: string[];
  reviewedAt: number;
}
```

- `approve` 仅表示**方法/证据符合本 Skill**；不表示 EXP accept、不表示 user 验收。
- `request-changes`/`block` 必须列 gap；作者不能自评；实现者自报 PASS 无效。
- reviewer 必须抽检至少：mode/credential、每条结论→artifact、self-test/sabotage 结果、sha 前后、禁止项。

## 9. 与 EXP-002 的关系

- EXP-002 B4 §4.5 是本 Skill 的**首个验证消费者**；Skill 拟被声明为：
  ```yaml
  uses_skills:
    - id: cdp-real-machine-evaluation
      version: v0.2
      mode: real
      evidence_root: evidence/EXP-002/B4   # 正式证据根；不得默认 artifacts/
  skill_deltas: []      # EXP 可加严；放宽必须显式并经 reviewer/Lead 批准
  ```
- **SK3 已拍板**：CDP 真机实验**强制**声明 `uses_skills`；EXP-002 B4 已收口，但 `docs/experiments` 的 `uses_skills` 正式登记**仍待 EXP 负责人/Lead 补**（本任务只写 skills，未改实验目录；当前是拟绑定，不是已登记）。
- **Skill 不替 EXP-002 拍板**：B/C 臂、E2 指标、阈值、停止条件、accept/reject、rollback 仍由 EXP-002 协议/owner/Lead/user 决定。
- **EXP-002 专用协议优先**：若 EXP-002 的 B4 R1–R5 更具体，按 EXP-002；差异记 `skill_deltas`，不得静默改口径。
- EXP-002 的 B4 完成 + 本 Skill reviewer verdict 可作为本 Skill 晋升证据之一；但 Skill 晋升 ≠ EXP accept，EXP accept ≠ L6 用户验收。
- 本任务**未修改 EXP-002**（写域限制）；正式 `uses_skills` 登记由 EXP 负责人/Lead 在 B4 收口后补（B4 已收口，登记仍未做）。

## 10. P0/P1 与状态

| 切片 | 内容 | 回滚 |
|---|---|---|
| **P0（文档；SK1/SK6 已拍板）** | 先 docs；Skill 卡 + 注册表 + EXP 消费模板 + 命令模板；EXP-002 拟绑定（未登记）；reviewer 按本文评审；**不做可执行 runner** | 删除/降级文档不影响运行 |
| **P1（运行时；SK1 另切片）** | skill loader/显式引用、证据 schema 校验、reviewer verdict 聚合；不自动注入 | feature flag 关闭，回文档引用 |
| **P1（复用）** | 把 CDP runner/自证/sabotage 提取为实验/验收共用工具；仍不在 Skill 本体执行 | 回各实验自带 runner |

- 当前状态：**`active`（bootstrap；P0 文档/命令模板）**；无 runner/loader；不得声称“runtime 已实现/已自动注入/EXP-002 已登记”。
- 晋升/active 依据（**SK2**）：EXP-002 B4 v0.13 accept + **dev-reviewer** verdict（SK4）+ 失败模式复盘 + 证据；见 bootstrap 文档。当前缺口：`limitations.md` 旧稿漂移、R2/R3/S1 historical-pass、B3 credential caveat、EXP-002 uses_skills 未登记（均见 bootstrap §5）。

## 11. 已拍板（SK1–SK6）/ 仍待拍板（CDP）

**已拍板（2026-11-22，用户）**：

| # | 决定 |
|---|---|
| SK1 | Chorus Skill 先 docs；runtime 另切片，不默认注入 |
| SK2 | 首个 Skill 晋升 `active` 需 EXP-002 B4 + dev-reviewer + 失败模式复盘 |
| SK3 | CDP 真机实验**强制** `uses_skills`；EXP-002 正式登记等 B4 收口 |
| SK4 | Skill reviewer = **dev-reviewer**；作者不得自评 |
| SK5 | **不桥接** DSH 宿主 skill；Chorus 项目资产独立 |
| SK6 | P0 只文档/命令模板，**不做可执行 runner** |

**CDP3/CDP4 待用户复核；CDP6 已按用户 2026-11-22 要求更新**：

| # | 问题 | Lead 按解释记录（白话） | 状态 |
|---|---|---|---|
| CDP3 | 真机失败时是否允许 fallback 无头 | **不允许**用无头替代真机验收；真机失败时无头结果只能记 `inconclusive`/开发 smoke，不能记通过、不能拿来判 accept | **Lead 按解释记录，待用户复核**（2026-11-22） |
| CDP4 | `unsafe-inline` 红线范围 | **`script-src` 禁止 `unsafe-inline`/`unsafe-eval`**；`style-src 'unsafe-inline'` 暂留（不视为安全通过，目标后续收紧）；CSP 阻止时记 `blocked`，不放宽安全策略 | **Lead 按解释记录，待用户复核**（2026-11-22） |
| CDP6 | Skill 默认证据根 | 默认 **`evidence/<exp-id>/<phase>/`**（如 `evidence/EXP-002/B4/`）；EXP 可覆盖，但必须是语义化 evidence 目录，**不得默认 `artifacts/`** | **已按用户要求更新**（2026-11-22，task-217） |

> 状态：Skill **已于 2026-11-23 bootstrap 为 `active`（仅 P0 文档/命令模板）**；SK 拍板确认机制/边界，不等于 runtime 已实现或 EXP-002 已登记。CDP3/CDP4 的“Lead 按解释记录”不是用户已拍板；用户复核前不得写成已拍板。回退见 bootstrap §8。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-22 | v0.1 | 首版（task-215）：Chorus 首个 Skill `cdp-real-machine-evaluation`——触发/输入/输出/R1–R5/真机凭证/禁止项/证据/self-test/sabotage/reviewer verdict/EXP-002 绑定/P0-P1/待拍板 | product-architect |
| 2026-11-22 | v0.2（task-217） | 默认证据根改为 `evidence/<exp-id>/<phase>/`（CDP6；不得默认 artifacts）；result JSON 增 `evidenceRoot`；证据布局/EXP 绑定同步；CDP3/CDP4 按白话解释写入并标“Lead 按解释记录，待用户复核”；EXP-002 B4 证据根=`evidence/EXP-002/B4/` | slow-leader |
| 2026-11-23 | v0.2（task-240） | bootstrap 为 **active（P0 文档/命令模板）**；新增 bootstrap 文档；状态/缺口/kill switch/后续引用更新；方法未改 | product-architect |
