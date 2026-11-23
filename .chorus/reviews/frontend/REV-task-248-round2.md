schema: chorus/review-verdict/v1
review_id: REV-task-248-round2
task: task-248
title: 拍板证据文件打开并定位——第二轮未覆盖路径独立复核
reviewer: dev-reviewer (temporary frontend-tester role, task-253)
review_type: independent-frontend-acceptance-round2
verdict: full approve
verdict_scope: 本轮派发的 7 个未覆盖路径（见 §3），不等于 Part B §11 全 10 条均已由本轮验证
confidence: high
reviewed_at: 2026-11-23T16:12:00+08:00
git_head: ba0b97744879308afc03d0b1f40a3be5441d96a2
predecessor: .chorus/reviews/frontend/REV-task-248-dev-reviewer.md (approve-with-caveats)

independence:
  self_run: true
  dev_screenshots_reused: false
  harness: artifacts/frontend-tests/round2/fe-round2.mjs
  harness_sha256: 7c0ea8013f768d5b6ef2eac130db4be18f88453fe076f7db5d7f76606571bb70
  method: 真实 electron.exe + 真实 dist/desktop/main.js 入口 + CDP Runtime.evaluate/DOM 读取；断言只来自本评审自跑采集
  electron_run_as_node_cleared: true

isolation:
  strategy: 将 dist/、src/desktop/renderer、src/desktop/assets 复制到 artifacts/frontend-tests/round2/app-root，
             以此作为 Electron app root（ WORKSPACE_ID=chorus 与 fixture workspace.json id=chorus 一致）；
             另起独立前台 daemon（随机端口），Electron 壳通过 .chorus/daemon/chorusd.json 复用；
             不启动/不干扰仓库 daemon（127.0.0.1:5178，pid 51572 仍存活）。
  fixture: artifacts/frontend-tests/round2/app-root/fixtures/split-correspondence.md
  fixture_sha256: 0693ea18a4bb64bdb32a4efa0061591ef0aa9c6dbeebbf85bcc117ea6a69c5a3
  real_decisions_sha256_before: 206139b53730a51736604bd128178fcc572ca7e4914f37c66f6b5a0bcf8a87e4
  real_decisions_sha256_after:  206139b53730a51736604bd128178fcc572ca7e4914f37c66f6b5a0bcf8a87e4
  real_decisions_untouched: true
  write_scope_observed: 仅 .chorus/reviews/frontend/REV-task-248-round2.md 与 artifacts/frontend-tests/round2/**
  no_commit: true

summary:
  checks_total: 34
  checks_pass: 34
  checks_fail: 0
  screenshots: 13
  fatal: null
  console_errors: 0
  result_json: artifacts/frontend-tests/round2/fe-round2.json
  result_json_sha256: ad8a81567d0b2cccbb837188f5a7380755790f28a6fa797346976295796b6d09

---

## 1. 首轮遗留 harness 的修复

| 问题 | 本轮处理 |
|---|---|
| `electronPath` 在 `repoRoot` 声明前使用（TDZ），且未锁定真实二进制 | 先声明 `repoRoot`，再取绝对路径 `node_modules/electron/dist/electron.exe` 并 `existsSync` 断言 |
| 父 shell 注入 `ELECTRON_RUN_AS_NODE=1`，会把 Electron 变成 Node | 子进程 env 显式 `delete env.ELECTRON_RUN_AS_NODE`；同时清掉 `CHORUS_READING_ENGINE`/`CHORUS_WORKSPACES` |
| `CHORUS_WORKSPACES` 只附加 workspace，active 仍是仓库根，会命中真实 `.chorus/decisions.jsonl` | 改用隔离 app-root + 独立 daemon，前后校验真实 decisions sha256 不变 |
| 从 `[data-testid="file-view"]` 读 `data-locate-*`，实际属性在 `[data-testid="file-content"]` | 改为读 `file-content`；`file-view` 只用于 viewMode/scrollTop |
| 证据链接按 `textContent` 全等匹配被行号 badge 破坏 | 改从 `.agent-file-link-text` 读 label，并保留 includes 兜底 |
| 只覆盖 preview 定位，缺 split/blockId/excerpt 无匹配/越界/960/同 tab/高亮/非法路径 | 补齐 7 个测试点的 34 条断言 |
| `shot()` 在 `send` 定义前引用（TDZ），截图全失败 | `send` 提升为可赋值变量；本轮 13 张截图全部落盘 |
| 高亮采样早于 `markAfter(560ms)`；误把旧高亮当本次 | 先等旧高亮清零，再轮询出现/消失，并以点击时刻计时 |

## 2. 逐项结果（覆盖矩阵）

| 测试点 | 断言 ID | 结果 | 实测要点 | 证据 |
|---|---|---|---|---|
| 1. split 证据定位 | `T1-split-mounted` / `T1-split-locates` / `T1-split-top-lines-aligned` / `T1-split-no-rebound` | **pass** | 源码左/预览右均可见；`locateMode=split`、`located@L3`；4 次采样 `syncTopSource=syncTopPreview=3`（差 0 ≤ 2）；`smoothState=done`，top/scrollTop 漂移全为 0，无回弹 | `fe-round2.json` → `split`/`splitSamples`/`splitDrift`；[split 截图](artifacts/frontend-tests/round2/screenshots/round2-1280-split.png) |
| 2. blockId 定位 | `T2-blockId-locates` / `T2-blockId-uses-source-map-line` | **pass** | `memoria-L1` 命中 sourceMap `data-src-start-line=1`，`locateState=located`、`locateLine=1` | `fe-round2.json` → `blockTarget`/`blockId`；[blockId 截图](artifacts/frontend-tests/round2/screenshots/round2-1280-blockid.png) |
| 3a. excerpt 唯一匹配 | `T3-excerpt-unique-locates` | **pass** | 定位到第 70 行（`expected=70`），`located` | `fe-round2.json` → `excerptUnique`；[截图](artifacts/frontend-tests/round2/screenshots/round2-1280-excerpt-unique.png) |
| 3b. excerpt 多匹配 | `T3-excerpt-multi-no-locate` / `T3-excerpt-multi-visible-count` | **pass** | 状态行显示"证据摘录在文件中出现 12 次…已打开文件顶部"，`missing`、scrollTop=22（顶部） | `fe-round2.json` → `excerptMulti`；[截图](artifacts/frontend-tests/round2/screenshots/round2-1280-excerpt-multi.png) |
| 3c. 无锚点 | `T3-no-anchor-opens-top` / `T3-no-anchor-visible-notice` | **pass** | "该证据没有行号锚点；已打开文件顶部。"，`missing`、scrollTop=0 | `fe-round2.json` → `noAnchor`；[截图](artifacts/frontend-tests/round2/screenshots/round2-1280-no-anchor.png) |
| 3d. 无匹配（本轮新增 fixture） | `T3-excerpt-no-match-no-locate` / `T3-excerpt-no-match-visible-notice` | **pass** | "文件中未找到该证据摘录…已打开文件顶部"，`missing`、scrollTop=0 | `fe-round2.json` → `excerptNoMatch`；[截图](artifacts/frontend-tests/round2/screenshots/round2-1280-excerpt-no-match.png) |
| 4. 越界行号 | `T4-out-of-range-no-clamp` / `T4-out-of-range-visible-notice` / `T4-out-of-range-no-highlight` | **pass** | 请求 L179（文件共 129 行）→ "未找到第 179 行…未做定位"，`missing`、scrollTop=0、无高亮，未 clamp | `fe-round2.json` → `outOfRange`；[截图](artifacts/frontend-tests/round2/screenshots/round2-1280-out-of-range.png) |
| 5. 960 宽 FilePage | `T5-960-no-horizontal-overflow` / `T5-960-locate-still-works` | **pass** | 960×780 下 pageOverflow=0、viewOverflow=0；定位仍为 `located@L3` | `fe-round2.json` → `narrow`；[截图](artifacts/frontend-tests/round2/screenshots/round2-960-file.png) |
| 6. 非法路径 | `T6-unsafe-path-not-clickable` / `T6-unsafe-path-no-file-api` | **pass** | `../AGENTS.md` 渲染为纯文本 LI、无 button、无 `data-decision-evidence-path`；点击后无文件页、文件 API 日志为空 | `fe-round2.json` → `unsafeProbe`/`afterUnsafe`；[证据链接截图](artifacts/frontend-tests/round2/screenshots/round2-1280-evidence-links.png) |
| 7. 同 tab 重定位 + 1.6s 高亮 | `T7-same-tab-no-duplicate` / `T7-relocate-again` / `T7-locate-count-increments` / `T7-highlight-appears` / `T7-highlight-clears-after-1600ms` / `T7-highlight-not-permanent` | **pass** | 滚离 420px 后重定位：file tab 始终唯一 `file:chorus:fixtures/split-correspondence.md`，locateCount 13→14，scrollTop 回 0、`located@L3`；高亮在点击后 563ms 出现、2126ms 清零（≈560ms 动画 + 1600ms 临时高亮） | `fe-round2.json` → `sameTab`/T7 checks；[高亮](artifacts/frontend-tests/round2/screenshots/round2-1280-highlight.png)、[重定位](artifacts/frontend-tests/round2/screenshots/round2-1280-relocated-same-tab.png) |
| 附加：legacy 锚点 | `T0-legacy-locates` | **pass** | `path#L68-L70` 渲染为纯 path + badge `L68–L70`，点击定位 L68 | `fe-round2.json` → `legacy` |
| 附加：主路径回归 | `T0-startLine-locates` / `T0-startLine-highlight-appears` / `T0-anchor-not-in-path` / `T0-evidence-rendered` | **pass** | 8 个可点按钮（第 9 条 unsafe 为文本），path 均不含 `#`，定位 L3 且高亮出现 | `fe-round2.json` → `evidenceLinks`/`startLine` |

## 3. 评审检查单（review-protocol §4）

- **acceptance: pass** —— 派发的 7 个未覆盖路径全部逐条断言通过（34/34），无 fail、无 fatal、无 renderer 异常。
- **evidence: pass** —— `fe-round2.json` 含完整 checks 明细、期望值、隔离前后哈希、13 张自跑截图；截图已目视核对（split 左右同帧、越界提示可见、高亮状态行可见）。
- **scope: pass** —— 只写 `REV-task-248-round2.md` 与 `artifacts/frontend-tests/round2/**`；未写 src/tests/docs/AGENTS/package.json/真实 `.chorus/decisions.jsonl`；真实 decisions sha256 前后一致；未 commit。
- **gate: pass（本轮范围内）** —— 本轮不改任何源码/构建产物，故未重跑 typecheck/test/build；沿用首轮记录的 102 files / 748 tests 基线，仅作说明不作为本轮新证据。渲染引擎使用仓库既有 dist + src renderer（未重新构建）。
- **regression: pass（已覆盖部分）** —— startLine 主路径、legacy 解析、同 tab、越界/多匹配提示均未见回归；未覆盖项见 §5。

## 4. 次要观察（不阻塞 verdict）

1. `OBS-stale-locate-line-on-miss`：定位失败时 `data-locate-line` 保留上一次成功的值（如越界后仍为 `3`）。可见状态行与 `data-locate-state=missing` 均正确，scrollTop=0，不构成 clamp 或假成功；仅影响把 dataset 当测试/埋点来源的消费者。建议在 `file-locate.js` 失败分支清空该属性。
2. `OBS-excerpt-notice-overwritten`：唯一 excerpt 定位的专用文案"按证据摘录唯一定位到第 70 行"被通用"已定位到第 70 行"覆盖（定位行号正确）。若产品希望用户知道是摘录兜底定位，需要在 `locate.js:finish` 中保留 excerptNote 文案优先级。
3. 非法路径 `../AGENTS.md` 渲染为纯文本且不可点，但**没有**设计 §9/§11.5 所述的"路径不可用"可见提示；本轮派发口径为"不可点/不可越界"，该项按派发口径 pass，提示缺失记为观察。

## 5. 未覆盖 / 局限

- 未重测首轮已覆盖项（badge/aria/tooltip/无原生 title、startLine 点击主路径）：首轮 `REV-task-248-dev-reviewer.md` 已记录，本轮不重复宣称。
- Part B §11 中仍未被本轮或首轮独立验证的分支：键盘 Enter/Space 打开且焦点保持（§11.10）、离线/非 active workspace 提示（§11.8）、`source` 模式独立定位（§11.9 三模式中的 source）、窗口 <900 时 split 禁用回落、blockId 与 lines 冲突时以 block 为准的提示。
- 本轮 fixture 为单决策、单 Markdown 文件、单 workspace；未覆盖真实多 workspace 聚合下的同名路径与跨区拒绝。
- 视觉/可用性仍需 **验收 L6 用户点检**；本评审不替代人验，也不替代 R1 门禁亲跑。
- 异步高亮/动画时序在 1280/960 两档、单台 Windows/Electron 44.7.0 环境实测；其他 DPI/reduced-motion 分支未单独复现。

## 6. 结论

`verdict: full approve`（限定于本轮派发的 7 个未覆盖路径）。首轮的 approve-with-caveats 所列的 split、blockId、excerpt 唯一/多匹配/无匹配、越界、960、非法路径、同 tab 与 1.6s 高亮现已全部由本评审自跑 Electron/CDP 独立验证并通过；三项次要观察均为测试可观测性/文案优先级问题，不改变用户可见的定位结果，建议作为后续小修而非本任务返工。真实 `.chorus/decisions.jsonl` 未被写入，共享 daemon 未被干扰。
