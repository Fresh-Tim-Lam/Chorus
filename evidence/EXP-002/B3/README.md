# evidence/EXP-002/B3/ — B3 E2-C1 citation 正式证据

## 职责

- 保存 EXP-002 **B3 E2-C1（sourceMap 引用精度）** 的正式、可复核证据：9 个非 XSS fixture 的 33 个选区、token/path/line/block/precision/fileSha、窗口化 binding、stale 检测、Split/Source 边界。
- 为 B4 / EXP 报告提供 citation 结果指针；**B4 只消费、不重跑**，本目录不替代 B4 的性能/L6 证据。
- 绑定协议 `v0.6 + amendment v0.7`、task-222、实现 commit `18f9c05`。

## 边界

- **不是** `artifacts/` 临时工作区：源结果在 `artifacts/experiments/EXP-002/citation/`，本目录是正式副本与 envelope；不改 artifacts 原件。
- **不是** B4 真机证据：本 citation 结果不声明 B4 mode/GPU credential；B4 仍 blocked。
- **不是** EXP accept 结论：B3 E2-C1 通过不等于 EXP-002 accept。
- 不包含 XSS fixture（F10）或未脱敏数据；stale 测试使用 artifacts 下的派生副本，原始 fixture 不被修改。

## 依赖

- 协议：[`../../../docs/experiments/exp-002-memoria-preview-protocol.md`](../../../docs/experiments/exp-002-memoria-preview-protocol.md) v0.6、[`../../../docs/experiments/exp-002-v0.7-amendment.md`](../../../docs/experiments/exp-002-v0.7-amendment.md) v0.7。
- 源结果：`artifacts/experiments/EXP-002/citation/e2c1-2026-11-22T17-14-14-682Z.json`（sha256 `12a8fcc75c2c9768c0a3849f21e65e628c7a93758e2fc27c856b4eee1e33eefd`）。
- 源报告：`artifacts/experiments/EXP-002/citation/E2C1-REPORT.md`（sha256 `7b2b6e3c98f9f54ad5fd5b06fdbed0b73e77ba26992ee2e100e3aac99a2045a1`）。
- 实现：`src/desktop/renderer/reading/memoria-preview/citation.js`、`b3/views.js`；commit `18f9c05`。
- reviewer：dev-reviewer（非作者），Independent audit 见本目录 `reviewer-review.json`。

## 设计取舍

- **保留原始 JSON**：`e2c1-...json` 原样复制，不修改；envelope 单独记录证据根、环境/构建、源 artifact 身份和修正后的统计口径。
- **原文保留 artifacts 路径**：`sourceArtifact.path` 明确指向 artifacts 原件 + sha256，便于复核和避免“以副本冒充源”。
- **窗口化口径**：selected block 33/33 attached+materialized；其中窗口化 24/24（F1–F6），非窗口化 9/9（F7–F9）。不得写“窗口化 33/33”。
- **sourceQuoteMisses**：3 项（F4/F5/F9）为 inline 节点中间起选的记录项；block/行/路径正确，不计 anchor mismatch，也不放宽 E2-C1 阈值。
- **source pane**：9/9 `sourceSelectionSupported=false`；当前设计不支持 source pane 选区生成 citation，如实记录为 unsupported。
- **mode/credential**：源 citation JSON 未显式携带 B4 mode/credential；envelope 记 `mode=real`（Electron CDP citation capture）但 `credential.gpuWebgl=null`/来源缺失，不把 B3 结果当作 B4 真机凭证。

## 约束

- **append-only**：本目录写入后不修改；修正走 `evidence/EXP-002/B4/amendments/` 或新增 B3 amendment，不覆盖本目录。
- 只写证据，不写规范/代码/AGENTS；不 commit。
- 正式 result 的 `evidenceRoot` 必须指向 `evidence/EXP-002/B3`；envelope 与 reviewer 文件必须绑定同一源 sha。
- 任何结论必须回链到 `envelope.json` / `reviewer-review.json` / 源 artifact sha。
- B4 verdict 在本引用时仍为 `blocked`（task-228 P3 probe 未重跑）；本目录不构成 B4 签字或 EXP accept。

## 文件索引

| 文件 | 用途 |
|---|---|
| `README.md` | 本索引/边界/约束 |
| `e2c1-2026-11-22T17-14-14-682Z.json` | 源 citation JSON 原样副本（33 samples/9 fixtures/stale/split） |
| `E2C1-REPORT.md` | 源任务报告副本（已按正式口径修正的说明见 reviewer-review） |
| `envelope.json` | 正式 envelope：evidenceRoot/mode/credential/env/build/HEAD/source artifact sha/summary |
| `reviewer-review.json` | dev-reviewer 独立复核：重算计数、修正窗口化措辞、sourceQuoteMisses/source pane 记录 |
| `reviewer-verdict.json` | B3 E2-C1 reviewer verdict（非 B4 签字） |

## 当前状态

- 2026-11-23：task-229 正式落证；B3 E2-C1 技术通过；B4 仍 blocked（task-228 P3 Home 重置问题待重跑）。
