# EXP-002 B4 limitations correction（v0.14）

> **状态**：correction only；不改变 B4 正式 verdict。  
> **权威来源**：`evidence/EXP-002/B4/amendments/v0.13/amendment.json`（sha256 `3fc8851fd20838b0e1c1659a78867905742727f9346358f64e99ebbeb971c2f5`）与 `evidence/EXP-002/B4/reviewer-verdict.json`（sha256 `69eaa4586fda13280d8f215466ac2e8c3322a29d1151d72a380d0a075cd34b28`）。  
> **被取代**：`evidence/EXP-002/B4/limitations.md`（旧稿，sha256 `224e3f39ee6d5b5948d2bbb398f0e07f14a70b60886279c82fd566b01e2111df`）。旧稿保留、不覆盖、不再作为 B4 当前限制清单使用。  
> **不改变**：v0.13 `verdict=accept`、`b4Signoff=true`、`canEnterExpAdjudication=true`、`expAccept=false`；本文件不是 EXP accept，也不改任何正式 verdict。

## 1. 旧稿冲突项修正

| 旧 limitations 说法 | v0.13 后的正确状态 |
|---|---|
| P1 每条臂只启动一次，只有首个 fixture 是冷启动，其余 warm process，P1 严格判定不成立 | 已被 task-232 同 build 补跑取代：9 fixture C0/C1，P1 cold×3、P2 hot×3；当前记录 head=`998bab6a`（app source tree 与 `ae41a13` 相同） |
| P3 有 >2×C0 项，严格阈值 FAIL | 已被 task-232 取代：6 fixture×14 cells×3 臂×3 runs=54 runs/756 samples，全部 B pass；C1 visible/unrendered=0 |
| R1 仅首屏/近屏，80% 是量具低估，需 windowing-aware 复核 | 已被 R1 v0.7 取代：R1-full 22 cases failed=0/silent=0；R1-windowed 97/97、positive 60/60、negative fence 6/6 |
| E2-C1 仅 B3 initial/partial，samples=1，stale=not-measured | 已由 B3 正式证据取代：B3 E2-C1 `approve`（citation only）；见 `evidence/EXP-002/B3/` |
| E2-T1 因 `evidence` 未在 check-layout 白名单，`pnpm check` 失败 | 当前 T1：100 files / 721 tests；typecheck/build/**check OK** |
| L6 pending-user，无用户/design-lead 盲评记录 | **L6 completed-human**：`evidence/EXP-002/B4/amendments/v0.6/l6-user.json`；用户 sample-2 选 B |
| B4 report 不等于 EXP accept | 仍然成立：B4 v0.13 仅技术签字；**EXP accept 由 Lead 裁决，expAccept=false** |

## 2. 当前有效限制清单

1. **L6 completed-human**  
   - 用户已点检并给出 sample-2 偏好 B；不是 pending。  
   - 用户侧仍有公式错渲染等输入，作为 R1/后续修复依据，不回头否定 L6 的人验记录。

2. **P1/P2 最终同 build 补跑**  
   - task-232 在 app build identity `998bab6a` 补跑 P1/P2；9 fixture、C0/C1、cold×3、hot×3，全部阈值内。  
   - 不再引用 v0.5 “warm process / P1 不成立”的旧结论。

3. **T1：100 files / 721 tests + check OK**  
   - `pnpm test` 100/721；`typecheck`/`build`/`check` 均通过。  
   - 该数字是本次记录，不替代 AGENTS 验收阶梯的未来基线更新。

4. **R2/R3/S1：v0.5 historical-pass，环境变化需重验**  
   - v0.5 的 ready-self-test / signature+sabotage / security 结果仅作为历史通过记录。  
   - 若运行环境、构建链、安全策略或依赖发生实质变化，必须重新验证；不得把 v0.5 historical-pass 写成当前环境无条件通过。

5. **B3 仅 citation，无 GPU 凭证**  
   - B3 E2-C1 approve 只覆盖 citation 证据；B3 源 JSON 没有 GPU credential 字段，envelope 明确 `credential.gpuWebgl=null/not-recorded`。  
   - 不得把 B3 当作 B4 真机 GPU 凭证；B4 的真机 credential 仍以 v0.5/env 记录为准。

6. **CDP3 / CDP4 待用户复核**  
   - **CDP3**：真机失败时**不允许**用无头结果替代真机验收；无头只能记 `inconclusive` / 开发 smoke，不能记 pass 或用于判 accept。  
   - **CDP4**：`script-src` 禁止 `unsafe-inline`/`unsafe-eval`；`style-src 'unsafe-inline'` 暂留但不视为安全通过；CSP 阻止时记 `blocked`，不放宽安全策略。  
   - 上述为 Lead 按解释记录，**仍待用户复核**；用户复核前不得写成“用户已拍板”。

7. **B4 accept ≠ EXP accept**  
   - v0.13 的 B4 verdict=accept / b4Signoff=true / canEnterExpAdjudication=true 只表示 B4 技术门禁通过。  
   - EXP accept 仍由 Lead 裁决；`expAccept=false` 是刻意保守，不是遗漏。

## 3. 使用规则

- 需要 B4 当前限制时，**只引用本文件 + v0.13 reviewer-verdict/amendment**；不得再引用旧 `limitations.md` 中已被取代的 FAIL / pending 说法。  
- 旧 `limitations.md` 保留作历史快照；本文件不覆盖它，也不覆盖 v0.13 的正式 verdict。  
- 本文件不修改 src / 设计 / AGENTS，不 commit。
