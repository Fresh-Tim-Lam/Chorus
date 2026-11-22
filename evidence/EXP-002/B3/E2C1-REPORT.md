# task-222 B3 E2-C1 汇总（临时 artifacts，正式 evidence 交 dev-reviewer）

## 结果

- 9 个非 XSS fixture：F1–F9（F1–F3 架构文档，F4–F6 se-intro 教材，F7–F9 合成 reading fixture）。
- 选区样本：**33 个**（F1–F6 各 4 个，F7–F9 各 3 个），全部为 preview 真实 materialized block。
- `false-exact = 0`
- `exact + block = 100%`（全部 precision=block）
- `anchor mismatch = 0`（token 路径/startLine/endLine/block 与 DOM `data-src-*` 一致）
- `fileSha256` 全部与 fixture 源码 sha 一致；token/path 格式 0 失败。
- 选区绑定：**selected block 33/33 attached + materialized**；其中**窗口化 24/24（F1–F6）**、**非窗口化 9/9（F7–F9）**；记录 windowTotal/materialized/range/scrollTop。不得写“窗口化 33/33”。
- stale：**9/9 = 100%**；修改派生 fixture 后 `__CHORUS_VALIDATE_CITATION__` 返回 stale，页面出现 `[data-testid=citation-stale]` 和 `data-citation-stale=true`，不静默。
- Split/Source 边界：9/9 split 模式记录 source pane 行数/高度/preview 高度；source pane 选区不生成 citation（按当前设计记录 `sourceSelectionSupported=false`），preview citation 仍可用。
- `sourceQuoteMisses=3`（F4/F5/F9 选区从 inline 文本节点中间开始，block 行/路径仍正确；作为记录项，不是 anchor mismatch）。

数据：`artifacts/experiments/EXP-002/citation/e2c1-2026-11-22T17-14-14-682Z.json`

## 实现

- `citation.js`：
  - `sha256Hex` 完整文件 SHA-256；`sha256Prefix` 兼容保留 16 hex。
  - citation record 增 `fileSha256`；`isCitationStale(record, currentSha)`。
  - `__CHORUS_LAST_CITATION__` 在插入 composer 前也设置（此前只 clipboard fallback 设置）。
  - citation history `__CHORUS_CITATION_HISTORY__` 追加。
- `b3/views.js`：
  - `mountB3ForFile` 计算完整 fileSha 并写 `element.dataset.fileSha256`。
  - 插入 citation 后 2s 轮询 `/api/workspace/file`，hash 变化则显示 `citation-stale` banner 并设 `data-citation-stale=true`。
  - 暴露 `__CHORUS_VALIDATE_CITATION__` 供测量/复核调用。
- 测试：`reading-vendor-b3.test.ts` 新增完整 sha / stale 检测用例；门禁 **721 tests**。

## 门禁

- `pnpm test`: 100 files / 721 tests passed
- `pnpm typecheck` / `pnpm build` / `pnpm check`: 0
- task-220 Electron E2E: `assertions=pass`
- `git diff --check -- src tests`: 0
- 未 commit；课程/正式 evidence/protocol 未改。

## reviewer 交接

- 请将上述临时 JSON 转为正式 B3 amendment；不要覆盖原 evidence。
- 选区使用 preview block 级（不声称 inline exact）；source pane 选区边界建议按“当前不支持”记录，不改协议。
- task-228（P3 probe 修复）在 task-222 完成后启动；citation 结果不受 P3 probe Home 缺陷影响。
