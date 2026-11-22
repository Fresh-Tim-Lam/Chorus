# Memoria CDP / 剧本 / 保真经验调研报告（EXP-002 复用视角）

> **用途**：把 Memoria 工作区已落地的 CDP harness、真机度量、渲染保真签名、交互剧本与反 gaming 机制，转成 Chorus EXP-002 B4 可采用的清单；同时梳理"相关 agent 上下文"（谁做过、证据在哪、结论如何被推翻或采纳）。
> **目标读者**：Lead、dev-implementer（B1/B4）、dev-reviewer（独立测量）、用户。
> **关联**：[`README.md`](README.md)、[`../../../docs/experiments/exp-002-memoria-preview-protocol.md`](../../../docs/experiments/exp-002-memoria-preview-protocol.md)、[`../../../docs/experiments/experiment-log.md`](../../../docs/experiments/experiment-log.md)、Memoria 侧 `.refs/memoria/docs/design/render-fidelity-contract.md`（只读）。
> **状态**：只读调研完成 2026-11-22（task-212）；证据标记 `[文档]` / `[脚本]` / `[痕迹]`；**未改 Memoria 任何文件，未 commit**。

---

## 0. 一页结论（10 条）

1. `[脚本]` CDP harness 是**零依赖**的：Node ≥22 内置 `WebSocket`/`fetch` 直连 Edge CDP，不用 selenium/playwright/puppeteer；入口 `.refs/memoria/scripts/benchmark/surface/cdp.mjs`。
2. `[脚本]` 受信任输入是硬要求：打字走 `Input.dispatchKeyEvent`（`keyDown` 带 `text` → 真实 `beforeinput`），拖拽走 `Input.dispatchMouseEvent` + `button:'left'` + `modifiers`，IME 走 `imeSetComposition`；`el.value=`/`dispatchEvent` 伪造事件测不出交互契约。
3. `[文档]` 真机与无头是**互斥模式**：无头 `--disable-gpu` + 无 DWM，MathJax 只排约 3 个；真机 WebView2 + GPU 排 270 个（~1.2–1.5s）。模式写进 JSON，跨模式比较 = 假 diff。
4. `[脚本]` 真机凭证是 `gpu.webgl === true`（实测 `ANGLE (NVIDIA … D3D11)`），为 false 说明跑错环境、读数作废；启动用 `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS='--remote-debugging-port=9500'`，不改源码。
5. `[文档]` 就绪判定只用 DOM 事实 + 连续 3 帧 idle 稳定，三态 `ready/timeout/failed` + 无头 `inconclusive`；**明令禁止**固定 `sleep(N)`、`getBBox`、固定帧等待。
6. `[文档]` 保真签名 `sha256(规范化投影 B)`：A 级 A1–A11 + B5–B7，v2 为当前；文本归一化必须剥离 mermaid 随机 SVG id / MathJax `MJX-*` id / `data-block-id` 等非确定内容，否则签名永不稳定。
7. `[文档]` **三个"假通过"家族**被写进契约：`END_TO_START` 被 catch 吞、A15 `failed:0` 误当 pass、比较器依赖未落盘字段导致文本恒空→0 diff；铁律是"字段缺失⇒值恒空⇒判通过"必须变为 `schema_error` FAIL。
8. `[文档]` 判别力靠自证：比较器 G-a 双跑一致 / G-b 注入必报 / G-c `unsupported` 不计失败 / G-d 只改文本必报 / G-e 缺字段必失败；门禁靠 `--sabotage` 负向验证必须 FAIL；冻结语料前后 sha 守卫曾抓到真实污染。
9. `[痕迹]` 最有价值的"被推翻"脉络：AG93（跳转不窗口化）被 AG94 用真机日志推翻；整条 K4a 窗口化被 AG97 整体回退；AG98 引入的 AST↔DOM 错位由 AG100 修复；AG103 的 180ms 延时被 AG105 纠正——"看起来整齐的改法"多次制造回归。
10. `[推断]` 对 EXP-002 B4：可复用 CDP 客户端模式、就绪三态、签名/归一化、剧本定位口径、反 gaming 自证与 K2 证据分级；**不可照搬**无头读数、Memoria 私有 DOM 类名、其窗口化/全量渲染架构与其机器上的性能数字。

---

## 1. Harness 架构与命令入口

### 1.1 分层

```
Python runner（起服务/桥、落报告）
  └─ run_probe.py / run_interaction.py / run_lazy_gate.py / run_fidelity.py
       └─ load_harness()  ← 共用同一套 harness
            └─ Node CDP 执行器（零依赖 WebSocket）
                 ├─ cdp.mjs          C1–C12 渲染/性能探针（输入只有打字）
                 ├─ interaction.mjs  11 个交互契约剧本（鼠标/键盘/IME）
                 ├─ lazy_gate.mjs    L0–L5 惰性路径门禁（≥1000 块）
                 └─ fidelity*.mjs    投影/断言/签名/对比
```

- `[脚本]` `cdp.mjs` 的 `launchEdge()`：临时 `user-data-dir`、`--headless=new`、`--disable-gpu`、`--remote-allow-origins=*`、`--remote-debugging-port=<随机>`；等 `/json/version` 就绪（20s 超时），`/json/list` 找 page，必要时 `PUT /json/new`；`cleanup()` 杀进程并删临时目录。
- `[脚本]` `CDP` 类：`send(method, params)`（id→pending map）、`on/waitEvent`、`evalJS`（`Runtime.evaluate` + `awaitPromise` + `returnByValue` + `userGesture`，`exceptionDetails` 抛错）、`waitFor`（轮询表达式）、`typeText`、`pressKey`、`screenshot`（`Page.captureScreenshot` → base64 写 PNG）、`close`。
- `[文档]` 页面内助手 `window.__probe` 以函数 stringify 后 eval 注入，闭包只用页面全局；`#preview .-src-block[data--block-index]` 是块定位的稳定锚点。
- `[脚本]` 真机 attach 另走 `update-e2e-probe.mjs` 一类：`/json/list` 找目标 → `waitFor('!!(window.MemoriaApp && window.MemoriaBridge)')` → `Page.enable` / `Runtime.enable` → 断言 + 截图。

### 1.2 剧本与 fixture

- `[文档]` `scenarios/interactions.json`：11 个交互契约剧本（拖选同块/跨块、双击选词、Shift+方向、Ctrl+Shift 按词、Shift+Home/End、Ctrl+A、Shift+点击、IME、样式画笔）；快照取"选区 anchor/focus（节点偏移 + 所属块）+ 块可见文本"，**不用绝对像素/绝对行号**，抗布局漂移。
- `[文档]` `scenarios/lazy-gate.json` + `make_lazy_gate_fixture.py`：确定性生成 160 节 ≈3662 块（含公式/表格/mermaid/代码/列表/引用），fixture 入库可 diff；`fixtures/lazy-gate-kb/` 不依赖 `artifacts/**`。
- `[文档]` `tests/probe-kb/cases/cases.json`：14 条操作序列 + 断言；覆盖率以 `covers` 字段为准，**未覆盖的 C 必须标"未测"**。
- `[痕迹]` 剧本库 S-01..S-12（研究/设计/开发/测试/效率审计/架构重整/打断重派/单向交接/跨组经 Lead/协议演进/长沉默）见 `.refs/memoria/artifacts/agent/plugin-design/SCENARIOS/`，是"真实团队场景"的剧本化样板。

---

## 2. 真机 vs 无头：差异、判据与陷阱

| 维度 `[文档]` | 无头 harness | 真机（WebView2 + GPU） |
|---|---|---|
| GPU | `--disable-gpu`，SwiftShader 软光栅 | NVIDIA + Direct3D11，`gpu.webgl=true` |
| 窗口/合成 | 无真实窗口、无 DWM | 真实窗口、DWM、真实 vsync |
| 输入 | CDP 合成（`isTrusted=true` 但非 OS 输入栈） | 同一 CDP 通道或真人键盘 |
| MathJax | 排不完（`mjx-container`≈3） | 排得完（270，~1.2–1.5s） |
| 适用 | 快速回归、CI | 完整 A3/A10、用户手感、性能基线 |
| 混跑 | **禁止**：模式写进 JSON，跨模式比 = 假 diff | 同 |

**真机启动四个坑** `[文档]`：① 默认源码视图，`#preview` 空 ⇒ 先 `ensurePreviewView`；② 打开文件后视图按文件偏好复位 ⇒ 每次打开后再确保；③ 启动期异步自动打开默认文件并恢复视图 ⇒ 等 `currentPath` 稳定 + `state.doc` 已加载；④ `/json/list` 混有 DevTools 页面 ⇒ 按 URL 过滤 `devtools://` 与 `about:blank`。

**两个"假完成"陷阱** `[文档]`：
- 旧块冒充新块：`t≈0.1ms` 时 `#preview` 还有上一文档旧块（实测 16 个），只判 `blocks>=minBlocks` 会报 0.1ms。**必须等 `currentPath` 变成目标文件**。
- 公式没排完：`MathJax.startup.document.state()` 在 v3 SVG 输出下恒不 ready；唯一可靠信号是应用自己的 `state._mathPending` Promise settle。

**读数口径** `[文档]`：全部时间戳用页面内 `performance.now()` 埋点，脚本只发指令、不把 CDP 往返/轮询间隔算进读数——这是脚本读数与人工读数可比的前提。真机三项 A/B/C 预算：按键→真源 16ms、首开→可见 3000ms、切页 800ms；实测记录形如 `26.5 / 1434 / 1292`（A/B/C，ms）。

**已知限制** `[文档]`：真机协议仅 Windows + WebView2；无头公式排版不可用于 A3/A10；`performance.memory.usedJSHeapSize` 不是进程 RSS，受 GC 时机影响，看"峰值/驻留增量 + 是否严格单调"而非单点。

---

## 3. 截图 / DOM / console / CDP passthrough 用法

| 用途 | 做法 `[脚本]` | 注意 |
|---|---|---|
| 截图 | `Page.captureScreenshot({format:'png'})` → base64 写文件 | 真机 probe 同时记录 `shots/*.png`；与 DOM/body 文本一起落证据 |
| DOM 断言 | `Runtime.evaluate` + `returnByValue`，查 `.-src-block`、`data--block-index`、`mjx-container`、`svg[viewBox]`、表格行列、`language-*` | 只用属性存在性，不用 `getBBox`/尺寸/可见性 |
| 文本快照 | `innerText`/`textContent` 归一化（`textNorm`），逐块比 `{tag,textNorm}` | 参与签名；缺失即 `schema_error` |
| console/pageerror | 监听器收集 `Runtime.consoleAPICalled` / `Runtime.exceptionThrown`；真机 E2-R2 要求 `pageerror=0`、`console error=0` | `[文档]` 诊断曾统一改 error 级，因为 log 级在长日志里"一条都没有" |
| 受信任输入 | `Input.dispatchKeyEvent`（keyDown 带 `text`）、`Input.dispatchMouseEvent`（`button:'left'`、`modifiers`）、`imeSetComposition` | `[文档]` `mouseMoved` 必须带 `button:'left'` 才扩选 |
| 资源/网络 | 真机 probe 记录请求元数据（mock server 只记不改）；EXP-002 协议要求资源失败记录 | 安全臂要求外链自动打开=0 |
| 页面内打点 | `window.__ram` / `window.__probe` 注入 | 读数与输入来源无关 |

**三个实测坑** `[文档]`（写进 interaction README）：① `mouseMoved` 只给 `buttons:1` 不扩选，必须 `button:'left'`；② 跨块拖拽两点必须同时在视口内，否则浏览器丢弃事件；③ 应用启动会异步自动打开默认文件，抢在前面 `open` 会被覆盖 ⇒ 先等 `currentPath` 稳定。

---

## 4. 保真签名、fixture 与反 gaming

### 4.1 两个投影 + 分级断言 `[文档]`

- 投影 A（期望）：`window.MemoriaParser.parse(doc.body).blocks` → `{kind, level?, lang?, itemsCount?, headerCount?, rowsCount?, inlineKinds{}, mathInlineCount}`；**只取顶层 blocks**，不递归 blockquote 内层段落（否则块下标整体前移，实测 21–24 处假红）。
- 投影 B（实测）：`#preview .-src-block` → `{tag, kindClass, blockIndex, textNorm, hasKindClass, textEmpty}`；反推 kind 后与 A 比，**不是**要求 AST kind 去匹配 kindClass（多数块无 kindClass，实测全红）。
- A 级 A1–A11：块数一致、块序+块类型一致、公式保真（环境敏感）、静默空白看门狗 W1/W2、图片、链接三类、代码高亮、表格行列、可见效果下限、行内公式按块计数、mermaid svg。**任何 A 级红 ⇒ FAIL**。
- 单一事实源纪律 `[文档]`：`data--src-line`/`data--src-line-end` 取自 `parser.emit()` 落盘区间；此前 app.js 另写一套启发式，实测 223/274 文档行号漂移、最大 871 行 ⇒ 高亮落错位置。

### 4.2 签名与归一化 `[文档]`

`fidelitySignature = sha256(规范化投影 B)`；v1（A1–A4+B5–B7）标 `superseded`，v2（A1–A11+B5–B7）为当前生效，**中途不得换口径**。必须剥离非确定内容：mermaid 随机 SVG id、MathJax `MJX-*` id、CSS `#id` 选择器引用、`data-block-id`；两类块文本置占位符，保真由 A2/A3 覆盖。自证：只换随机 id ⇒ 签名不变；真改内容 ⇒ 签名变。

### 4.3 比较器三态与铁律 `[文档]`

| 结论 | 含义 | 算失败？ |
|---|---|---|
| `match` | 双方逐块 `{tag,textNorm}` 完全一致 | 否 |
| `diff` | 双方都支持但不一致 | 是 |
| `unsupported` | 至少一方未实现 | 否（**未实现 ≠ 退化**） |
| `schema_error` | 缺/无法解析 `signatureNorm` | 是（**绝不静默 match**） |

归属：`compare_signatures.mjs` 是阶段 2 **唯一**比较器，任何其它人不得另写第二个判据。自证 G-a..G-e 全过（见 §0 第 7 条）。

### 4.4 反 gaming 与守卫 `[文档]`/`[痕迹]`

- 冻结语料只读、写类测试用副本、前后各算一次全 13 文档 sha，不一致判红并点名文件；曾抓到测试自动保存写入 `ZZZ`（778B→814B，LF→CRLF），导致基线失效并重建。
- 门禁负向验证 `--sabotage viewport-placeholder` / `--sabotage noevict` 必须 FAIL，证明守卫不是摆设。
- 就绪自证 S1（注入 40 个未排公式，不得 ready）、S2（坏 mermaid ⇒ failed）、S3（timeout）、S0（真机正常 ready）。
- `[痕迹]` K2 审计把"代码存在"判为**不是证据**；A 类硬门槛要求 `artifacts/**` 有针对该条目的真机证据（截图/DOM/坐标/会话 JSONL）；"量具盲区"要求问"测的是哪条实现路径"（AG58 的 L4 桩几何读数明确不算人眼验收）。31 条 K2 中 0 条升 ✅。
- `[痕迹]` `agent-arch` 记忆：三次自我更正被采纳，其中"改签名后只跑子集就报 PASS"被记为失败路径。

---

## 5. 相关 agent 上下文：谁做过、证据在哪、被推翻/采纳

| 角色/成员 `[痕迹]` | 做过什么 | 证据路径 | 后续状态 |
|---|---|---|---|
| `metrics-baseline` | task-11 真机 WebView2 远程调试+页面打点+人工/自动偏差校验；task-22 渲染保真结构签名；task-24 性能操作矩阵+基线+预算；task-25 覆盖面补齐+S_old v2；task-31 就绪三态+判别力自证；task-58 签名确定性+frozen-v2 重建 | `.refs/memoria/team/memory/metrics-baseline.md`；task-58 产物 `artifacts/agent/verify/signature-determinism-report.md`、`artifacts/baseline/s_render_frozen_v2` | 多数条在记忆卡里标"（未绑定产物）"，**证据不在记忆卡**，要到 `scripts/benchmark/surface/results/**` 与 verify 取 |
| `render-perf` | task-133 压缩可观测的"真机验证"缺口 | `artifacts/agent/verify/todo/0.4.7-task-91-realmachine/{evidence-summary.json,status-post.png,system-row-reload.png,result.json}` | 有截图+JSON 真机证据，但只覆盖新增观测，不给 AG 条目升 ✅ |
| `sync-mapper` | task-140 落点重写；12 剧本 12/12；Lead 代跑 1474 tests | `.refs/memoria/team/memory/sync-mapper.archive.md` | 真机时间序列断言**未完成**；实例 shell 0xC0000142 失败已如实上报，未谎报绿灯 |
| `panel-graph-fixer` | agent 面板拖拽/缩放 CDP 验证 | `tools/cdp-verify-interaction.mjs`、`artifacts/agent/panel-ui/browser-check/239-interaction.json`、`239-drag.png` | CDP 交互+截图留证 |
| `plugin-design-researcher` | 剧本库 S-01..S-12 | `artifacts/agent/plugin-design/SCENARIOS/**` | 真实团队场景剧本化，可供 Chorus 研讨参考 |
| 多 agent（Lead/人） | AG93 跳转不窗口化 | `.refs/memoria/docs/todo/13-agent-panel.md` AG93 | **被 AG94 用真机日志推翻**：整篇 4000 块进 DOM、4.7s 无事件+11s 空白 ⇒ 回滚 |
| 多 agent（Lead/人） | K4a 窗口化 AG71–AG96 | AG97；`design/ledger-archive-2026.md` | **整体回退**（删代码不是禁用）；结论"不能靠打补丁，要革新渲染架构" |
| 多 agent | AG98 块级提交 → AG100 修 AST↔DOM 错位 | AG98/AG100 | 自己引入的回归自己修；差分基准改为 `_domBlockSig` |
| 多 agent | AG103 180ms 延时 → AG105 纠正"先源码后预览" | AG103/AG105 | 前置条件变化（用户又开一次 IME）需在定时器到点时复查 |
| Steward/审计 | 快照过期、报告引用不存在路径、writeScope 重叠 | `artifacts/agent/verify/steward/r6/final-audit.json` | 机器审计发现"文档路径不存在""快照过期"——引用产物时必须核存在性 |

**采纳/推翻的规律** `[推断]`：Memoria 的多次回归都不是"没想到"，而是"改了共享机制没补消费者"（AG97 删挂钩导致 AG82 的 `keepPosition()` 丢失 → AG105 漂移回归）或"用整齐口径替换真实现象"（AG93）。真机日志/用户手感是最终裁决，静测全绿不能替代。

---

## 6. 对 EXP-002 B4 的复用清单（3–5 项）

> **B4 歧义声明**：Memoria `preview-and-citation.md` 中 B4 一处为"结构化 citation + S1a A/B 对照"，另一表为"窗口化渲染 + 性能对照"；Chorus `src-module-layout-audit.md` 的 B4 是 daemon 拆分（无关）。本清单按**EXP-002 的 B 臂测量/对照阶段**（E2-R2 CDP、E2-C1 citation、E2-P 性能）理解；若 Lead 另指窗口化阶段，需重开评估。

| # | 可直接复用 | 落到 EXP-002 | 不可照搬的边界 |
|---|---|---|---|
| **R1** | CDP 零依赖客户端模式（`WebSocket`/`fetch`、`/json/list` 找 target、`Runtime.evaluate`+`returnByValue`、受信任 `Input.*`、`Page.captureScreenshot`） | `artifacts/experiments/EXP-002/cdp.mjs`（协议 §8 固定 CLI） | Chorus 是 Electron，target/启动参数不同；须按 EXP-002 §4.1 记录 env，不能沿用 Edge 端口/参数 |
| **R2** | 就绪三态 + DOM 事实判据 + 连续 3 帧 idle；禁 `sleep`/`getBBox`/固定帧 | E2-R2 截图前等待、E2-P1 首开终点、E2-C2 滚动稳定 | 具体信号换成 Chorus 自己的渲染完成 Promise/DOM 锚点（`data-chorus-block-id`），不用 Memoria 的 `_mathPending` 名称 |
| **R3** | 保真签名两层投影 + 非确定内容剥离 + `schema_error` 三态比较 + G-a..G-e 自证 | E2-R1 正确性 95%/silent-wrong=0 的可机器判定；B4 与 S1a 对照唯一比较器 | Memoria DOM 类名（`.-src-block`、`mjx-container` 等）不可直接用；须按 Chorus vendor DOM 重建投影并冻结 schema v1 |
| **R4** | 冻结 fixture + 前后 sha 守卫 + 剧本"块内第 N 字符"定位 + `--sabotage` 负向验证 | `tests/fixtures/reading/**` 的 10 fixtures、manifest sha 冻结、E2 门禁自证 | Memoria 的 160 节/3662 块 fixture 与 K4a 门禁阈值不适用；Chorus 需按 E2-P3 的 120,000 节点上限自定 |
| **R5** | K2 证据分级与量具盲区："代码存在≠真机证据"、"测的是产品路径"、无条目级证据不升 ✅ | dev-reviewer 独立复核清单；EXP-002"实现者自报不作为验收" | 不能把 Memoria 的 `✅·K2` 或截图当 Chorus 证据；每条必须落在 `artifacts/experiments/EXP-002/**` |

**明确不复用**：Memoria 无头读数（26.5/1434/1292 是其机器）、窗口化 K4a 与惰性物化家族（已整体回退）、固定 sleep/帧等待、`getBBox`、以"跟 legacy 一致"判绿、`unsupported` 计失败、跨模式签名比较。

---

## 7. 风险与待 Lead 裁决

1. **证据可得性**：Memoria 多数 memory card 标"（未绑定产物）"，本报告的细节主要来自设计文档/脚本/verify 产物；若需逐条 task 级证据，需再到其 git log / results 深挖（本次未做）。
2. **只读边界**：`.refs/memoria` 有独立团队与契约；本报告未写其任何文件，也未跑其任何命令（只读源码与文档）。
3. **B4 语义**：见 §6 歧义声明，需 Lead 确认复用清单指向哪个阶段。
4. **不可据本报告改 EXP-002 阈值**：协议已预注册，任何口径变更需新 EXP 或正式协议修订。

## 8. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-22 | v0.1 | 初稿：harness/真机/保真/剧本/反 gaming/agent 上下文/复用清单 | open-source-researcher |
