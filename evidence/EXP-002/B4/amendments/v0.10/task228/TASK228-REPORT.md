# task-228 P3 probe 退回重跑报告（临时 artifacts，不写正式 evidence）

## 1. 范围与结果

- 重跑范围：4 course fixture（08/06/04/03）× `first-section × normal/fast` × C0/C0math/C1 × 3 次 = **72 cells / 36 probe runs**。
- 有效 run：**36/36**；invalid：**0**；重试：**0**。
- 重算后 4 fixture ×14 cells 仍 **全部 B pass**；`visiblePlaceholdersMax=0`、`unrenderedMathMax=0`（C1）。
- 阈值未改（p95 ≤2×primary，peak ≤3×primary，DOM>120k 硬停）。
- 新 p95/peak（C1 vs C0-math）：08 heap 1.46×/DOM 0.67×；06 1.55×/0.60×；04 1.18×/1.60×；03 1.36×/1.44×。原 C0 context 仍并列（heap 2.79–3.16×，DOM 2.61–9.12×）。

数据：
- `artifacts/experiments/EXP-002/work/task228/first-section/reproduction.json`
- `artifacts/experiments/EXP-002/work/task228/p3-summary-task228.json`
- 每次 run 原始 JSON：`artifacts/experiments/EXP-002/work/task228/first-section/<fixture>/<arm>/r<run>/`

## 2. Probe 修复

文件：`artifacts/experiments/EXP-002/work/task221/positional-probe.mjs`（仅 artifacts；不改 src）。

1. `focusAndHome()`：
   - 不再固定 120ms；Home 后轮询 `scrollTop` 最多 24×50ms。
   - 要求 `|scrollTop| <= 0.5`，否则最多重试 4 次（viewport / 左安全点交替）；仍失败抛 `HOME_NOT_ZERO`，不再静默继续。
   - 所有输入仍为 CDP `Input.*`，未直接赋 `scrollTop`。
2. `wheelTo()`：
   - `target > 0` 时若 `wheelEvents===0` 或 `|actual-target| > 4px`，返回 invalid，调用方抛 `INVALID_CELL` 并以非 0 退出。
   - 重跑 wrapper `run-first-section.mjs` 对每个 run 最多重试 3 次；本轮 0 invalid。
3. `materializeLatencyMs`：
   - 页面 `MutationObserver` 记录 windowing 属性变化（visible placeholders / materialized / range）；从首个 wheel 前到可见 placeholder 清零或 materialized set 最后一次变化计真实耗时。
   - 不再用 `settleMs`。`materializeStatus` 显式 `measured/inconclusive/unsupported`。
   - 本轮 72 个重跑 cell：C1 24 个 measured（约 37–95ms）；C0/C0math 无窗口化属性变化 48 个 inconclusive（不伪造 0）。
4. `tocAnchorDrift`：
   - 按 TOC link 与 heading 实际 rect 计算；无 TOC/无目标写 `unsupported/inconclusive`。
   - 本轮 measured 66 / unsupported 6（06 无 TOC）。
5. `splitAnchorDrift`：
   - split 时记录 source/preview scrollTop、syncSource/syncLine、sourceTopLine、anchored、deltaLines。
   - 本轮 first-section 子集不进入 split，72 个 `unsupported`；完整 quick 验证 `field-proof/c1-quick-08` 有 measured（`deltaLines=1`, `anchored=1`）。
6. invalid 断言自证：
   - 完整慢速 run 在 end slow 得到 `target=9659 actual=9587 events=160`，probe 退出 `INVALID_CELL ... reason=target-deviation`，证明失败可见（日志 `field-proof/c1-full-08/positional-memoria-vendor.log`）。

## 3. 未改动

- 不改 `evidence/` 正式证据、协议阈值、src/设计/AGENTS；不 commit。
- task221 旧数据未覆盖；本报告只写 task228 目录。
