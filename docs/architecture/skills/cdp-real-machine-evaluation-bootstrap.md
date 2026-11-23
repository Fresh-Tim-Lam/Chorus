# Bootstrap: `cdp-real-machine-evaluation` → active（P0 文档/命令模板）

> **用途**：记录首个 Chorus Skill 的 bootstrap 证据链、verdict、适用范围、触发方式、kill switch/回退、非作者 reviewer 要求与后续实验引用规则；作为 SK2 晋升依据。**只文档，不实现**。
> **目标读者**：Lead、用户、dev-implementer、dev-reviewer、实验负责人、后续 Skill 维护者。
> **关联**：[`README.md`](README.md)（Skill 注册表/EXP 消费）、[`cdp-real-machine-evaluation.md`](cdp-real-machine-evaluation.md)（Skill v0.2）、[`../../experiments/exp-002-memoria-preview-protocol.md`](../../experiments/exp-002-memoria-preview-protocol.md)、[`../../experiments/experiment-log.md`](../../experiments/experiment-log.md)（EXP-002 accept）、[`../../../evidence/EXP-002/B4/reviewer-verdict.json`](../../../evidence/EXP-002/B4/reviewer-verdict.json)（B4 v0.13 signoff）、[`../../../evidence/EXP-002/B4/amendments/v0.13/amendment.json`](../../../evidence/EXP-002/B4/amendments/v0.13/amendment.json)、[`../../../evidence/EXP-002/B3/reviewer-verdict.json`](../../../evidence/EXP-002/B3/reviewer-verdict.json)、[`../../../todo/decisions.md`](../../../todo/decisions.md)（D-107/D-108）、[`../../conventions/review-protocol.md`](../../conventions/review-protocol.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §4/§7。
> **状态**：bootstrap v1（2026-11-23，product-architect，task-240）；**verdict = active（bootstrap；仅 P0 文档/命令模板，无 runner/loader/自动注入）**；EXP-002 的 `uses_skills` 正式登记仍待 EXP 负责人补（本任务未改 `docs/experiments`）；存在 §5 的非阻塞缺口/条件。

## 0. Bootstrap verdict

| 项 | 结论 |
|---|---|
| SK2 三个条件 | **EXP-002 B4 v0.13 accept + dev-reviewer 独立签字 + 失败模式记录/复盘（§4）** 均满足（依据见 §2） |
| Skill 状态 | **`active`（bootstrap）**，仅限 **P0 文档/命令模板**；不是 runtime/自动注入；见 §6 |
| EXP-002 关系 | B4 已 signoff、EXP-002 Lead 裁决 **accept**（D-108）；Skill 不替代 EXP 决策；`uses_skills` 正式登记仍待补 |
| 适用边界 | 真机 Electron + GPU 的 CDP 评估；无头仅 `inconclusive`/smoke；不得跨模式比较 |
| 非作者 reviewer | **dev-reviewer**（B4 reviewer `independent:true`）；bootstrap 本身不由作者自评 |
| 已知缺口 | ① `limitations.md` 是旧稿（与 v0.13 结论冲突），见 §5；② R2/R3/S1 为 v0.5 historical-pass，未在 v0.13 重跑；③ B3 证据缺 GPU credential（B3 只用于 citation）；这些**不阻断方法 active**，但必须随用随注 |

> **一句话**：方法/证据链达到 active 门槛；**active 只表示“可被显式引用为 P0 方法”，不表示 runtime 已实现、不表示 EXP-002 已登记、不表示用户已验收产品**。

## 1. 证据链总览

| # | 证据 | 结论/用途 | 权威 |
|---|---|---|---|
| 1 | `evidence/EXP-002/B4/reviewer-verdict.json` | B4 v0.13 `accept`、`b4Signoff=true`、`canEnterExpAdjudication=true`、`expAccept=false`；reviewer=dev-reviewer、independent=true | 非作者 reviewer |
| 2 | `evidence/EXP-002/B4/amendments/v0.13/amendment.json` | v0.13 最终 amendment；R1/P1/P2/P3 pass；B3 approve；L6 completed-human；T1 pass；app build identity 998bab6a；`expAccept=false` 留给 Lead | reviewer |
| 3 | `evidence/EXP-002/B4/amendments/v0.13/reviewer-review.json` | 独立评审细节：same app build identity；R1 22/22 silent=0；P1/P2 9 fixtures；P3 756 samples；B3 approve；L6 completed；T1 100/721 | reviewer |
| 4 | `evidence/EXP-002/B4/b4-report.md` | B4 最终签字报告：R1–R5/P1/P2/P3/B3/L6/T1；stopConditions/blockers 空 | reviewer |
| 5 | `evidence/EXP-002/B4/amendments/v0.13/task232/TASK232-REPORT.md` | 同 build 重跑；P3 首轮 48/54，23 invalid attempts 记录，最终 54/54 | reviewer/runner |
| 6 | `evidence/EXP-002/B4/manifest-before.json` / `manifest-after.json` | fixture sha/bytes/lines 前后冻结；reviewer 确认无漂移 | evidence |
| 7 | `evidence/EXP-002/B4/ready-self-test/`、`signature/`、`sabotage/`、`security/` | 就绪自证、签名自证、sabotage、安全证据（v0.5 historical-pass，B4 复核） | evidence |
| 8 | `evidence/EXP-002/B3/reviewer-verdict.json` | B3 E2-C1 approval；`b4Signoff=false`，B4 只消费 B3 approve；B3 不是 B4 GPU 凭证 | reviewer |
| 9 | `docs/experiments/experiment-log.md` EXP-002 结果段 | EXP-002 **accept**（2026-11-23）；B4 v0.13；默认仍 `s1a`；回滚 flag | Lead 裁决/日志 |
| 10 | `todo/decisions.md` D-108 | EXP-002 accept 仅能力候选，不自动切默认；回滚 `reading.engine=s1a` | Lead 裁决 |
| 11 | `todo/decisions.md` D-107 | Memoria AGPL 风险用户已接受；不阻塞 B；本 Skill 不涉及许可判断 | 用户决定 |
| 12 | `todo/decisions.md` D-109 | 模型性价比复盘；与本 Skill bootstrap 无直接关系，**不作为证据** | 记录 |

> `expAccept=false` 在 B4 reviewer verdict 中是**故意的**：B4 只签技术门禁，EXP accept 由 Lead 裁决；D-108 已裁决 accept；Skill 不能把 B4 signoff 当作用户验收。

## 2. SK2 条件核对

| SK2 条件 | 证据 | 结论 |
|---|---|---|
| EXP-002 B4 完成/accept | B4 reviewer-verdict v0.13 accept + b4Signoff + amendment v0.13；EXP-002 log accept/D-108 | ✅ |
| dev-reviewer 非作者签字 | reviewer=`dev-reviewer`, independent=true；`expAccept=false` 保留 Lead 裁决；B3 reviewer 亦 dev-reviewer independent | ✅ |
| 失败模式复盘 | B4/task232/amendment/reviewer notes + §4 汇总；不伪造独立 artifact；见 §5 缺口 | ✅（综合证据；见 §5.1 文档漂移条件） |
| P0 只文档/命令模板（SK6） | Skill v0.2 无 runner/loader；本 bootstrap 亦只文档 | ✅ |
| 非作者 reviewer（SK4） | dev-reviewer；作者 product-architect 未自评 | ✅ |
| EXP 强制 uses_skills（SK3） | Skill 文档 §9；EXP-002 正式登记待补（不阻断 bootstrap；见 §7） | ✅ 规则；登记待补 |

## 3. R1–R5 合规矩阵（Skill v0.2 vs B4 v0.13）

| Skill 要求 | B4 证据 | 状态/限制 |
|---|---|---|
| R1 零依赖 CDP | reviewer checks R1 pass；result JSON mode/credential；b4-report | pass（当前 build 998bab6a） |
| R2 就绪三态 + 禁 sleep/getBBox | reviewer `R2: historical-pass (v0.5 ready-self-test)` | **historical-pass**，v0.13 未重跑；未来环境变化需重验 |
| R3 双投影签名 + schema_error + 自证/sabotage | reviewer `R3: historical-pass (v0.5 signature/sabotage)`；sabotage/schema_error 证据存在 | **historical-pass**，v0.13 未重跑；仍作为方法要求 |
| R4 冻结 fixture + sha 守卫 + 块内字符 | manifest before/after；reviewer R4 检查；task232 证据 | pass |
| R5 K2 证据分级 + 独立复核 | reviewer independent；evidenceRoot；每条结论→artifact；无 self-report | pass |
| 真机凭证 | `credential.gpuWebgl=true`（v0.13 b4-metrics/env；reviewer 确认 mode/credential） | pass；B3 的 `credential.gpuWebgl=null` 只说明 B3 不是 B4 GPU 证据 |
| 禁止项 | reviewer checks stopConditions 空；sabotage/self-test；B4 红线清单 | pass（历史项见限制） |

**B4 关键数字**：
- R1：22 cases（14正/8负），failed=0，silent-wrong=0，TeX=0；R1-windowed 97/97 blocks、positive 60/60、negative 6/6。
- P1/P2：9 fixtures，cold×3/hot×3 全阈值。
- P3：6 fixtures ×14 cells ×3 arms ×3 runs = 54 runs / 756 samples，全部 B pass；C1 visible=0/unrendered=0；最差 C1/C0-math p95 heap 1.14–1.84×、DOM 0.60–1.57×。
- B3 E2-C1 approve；L6 completed-human；T1 100 files/721 tests + typecheck/build/check pass。
- app build identity 998bab6a；当前 HEAD ae41a13 仅 evidence-only，source diff empty，不重跑。

## 4. 失败模式复盘（从证据整理，不新增事实）

| # | 失败模式/事件 | 证据 | 教训/控制 |
|---|---|---|---|
| FM1 | P3 首轮 48/54 valid：窗口化物化后布局变化，fraction target 不可精确到达；23 invalid attempts | task232 report；`p3-reproduction-final.json` | 记录 invalid attempts、不隐藏、不直接赋 `scrollTop`；最终 54/54 才可 pass |
| FM2 | `limitations.md` 是旧稿：仍写 L6 pending/P1 非严格/check 失败，而 v0.13 结论为 L6 completed/P1 pass/T1 pass | `evidence/EXP-002/B4/limitations.md` vs reviewer-verdict/amendment | 以 v0.13 reviewer/amendment 为当前权威；**文档漂移是已知缺口**（§5.1），下一次 B4 文档收口应修正/标注 |
| FM3 | evidence-only HEAD ae41a13 vs measurement 998bab6a | reviewer-review/amendment | 以 app build identity 判重跑；source diff empty 才可免跑 |
| FM4 | B3 `credential.gpuWebgl=null/not-recorded`，且 B3 `b4Signoff=false` | B3 reviewer-verdict | B3 只作 citation 证据，不能当 B4 GPU/真机验收证据 |
| FM5 | 旧假通过家族：schema_error 当 match、缺字段、异常吞掉、旧截图冒充 | B4/v0.5 sabotage + schema_error 规则 | Skill 红线保留；sabotage 必须 FAIL；缺字段=FAIL |
| FM6 | R2/R3/S1 为 v0.5 historical-pass，v0.13 未重跑 | reviewer checks | 环境/版本变化时重验；active 不豁免 |
| FM7 | 固定 `sleep`/`getBBox`/放宽 CSP/`unsafe-inline` 会制造假完成/安全让步 | EXP 停止条件；Skill §6 | 禁止；CSP 阻断记 blocked；CDP4 仍待用户复核 |
| FM8 | 作者自报 PASS/无 reviewer 会假验收 | reviewer independent；AGENTS L2/L5 | 非作者 reviewer；自报无效 |

> 这些失败模式来自 B4 过程证据/评审记录；本 bootstrap 做**汇总**，不替代原证据。若 SK2 要求独立签字的复盘文件，见 §5.1 缺口。

## 5. 缺口/条件（不伪造）

### 5.1 已知缺口（非阻塞 active，但必须记录）

1. **`limitations.md` 文档漂移**：旧稿与 v0.13 结论冲突（L6/P1/check 等）。当前权威是 v0.13 reviewer/amendment；建议 B4 owner 后续修正/追加 amendment；在此之前引用 limitations 必须标注“旧稿”。
2. **R2/R3/S1 historical-pass**：v0.13 未重跑；active 仅表示方法被 B4 接受，不表示这些项在新环境已重新验证。任何环境/build/依赖变化需重验。
3. **B3 provenance caveat**：B3 mode=real 但 credential.gpuWebgl 未记录；B3 只用于 citation，不用于 B4 真机凭证。
4. **EXP-002 `uses_skills` 未登记**：B4 已收口，但 `docs/experiments` 未由本任务修改；需 EXP 负责人/Lead 后续在 EXP-002 预注册中补 `uses_skills: cdp-real-machine-evaluation@v0.2`。
5. **CDP3/CDP4 仍为 Lead 按解释记录、待用户复核**：本 bootstrap 不将其写成用户已拍板；CDP4 的 `unsafe-inline` 红线仍按 Skill 文档执行（script-src 禁 unsafe-inline/eval）。

### 5.2 为什么这些不阻塞 active

- SK2 的三个门槛已有 B4 signoff/独立 reviewer/失败模式记录；缺口是**文档/历史证据范围**，不是方法门禁失败。
- active 限 **P0 文档/命令模板**（SK6），无 runtime 自动执行；用错代价受“显式引用 + reviewer + 证据”约束。
- 若后续用户/Lead 认为 §5.1 的漂移必须先清理，可随时把 status 回退 `draft`（§6），不丢证据。

## 6. 适用范围 / 触发 / 限制

### 6.1 适用
- 需要 **CDP 真机证据**的 UI/渲染/交互/性能/验收；EXP/任务显式引用 `cdp-real-machine-evaluation@v0.2`。
- 有合法 Electron/CDP target、允许 origin、真实 GPU；能落证据根。
- 用于 **P0 文档/命令模板**：指导执行/评审，不自动跑。

### 6.2 不适用
- 无头替代真机验收；无 GPU 仍想记真机通过；跨模式比较。
- 无合法 CDP/无授权 origin；要求放宽 CSP/`unsafe-inline`/安全策略。
- 纯单元/静态检查；不需要浏览器证据。
- 用 Skill 替代 EXP accept/user 验收/reviewer verdict。

### 6.3 触发方式
- EXP 预注册：`uses_skills: [{id: cdp-real-machine-evaluation, version: v0.2, mode: real, evidence_root: evidence/<exp>/<phase>/}]`（SK3 强制；EXP-002 待补登记）。
- 任务/验收：任务卡/Decision 引用 `skill_id@version`，并指定证据根/reviewer；**不自动注入**。
- Reviewer：dev-reviewer 按 Skill §8 检查清单；非作者。

## 7. 后续实验如何引用

```yaml
uses_skills:
  - id: cdp-real-machine-evaluation
    version: v0.2
    mode: real                 # 真机；无头仅 inconclusive/smoke
    evidence_root: evidence/<EXP-ID>/<phase>/
skill_deltas: []                # 实验可加严；放宽/跳过红线必须显式并经 reviewer/Lead 批准
```

- 必须 pin **v0.2**；Skill 内容变更需新版本，旧实验引用不自动跟随。
- EXP 仍保留自己的假设/臂/指标/阈值/stop/rollback/accept；Skill 不替实验拍板（SK3/SK5 边界）。
- 证据根必须语义化（`evidence/<exp>/<phase>/`），不得默认 `artifacts/`；result JSON 需 mode/credential/evidenceRoot/build。
- EXP-002 首个消费者：B4 v0.13 已用本方法；正式 `uses_skills` 条目待 EXP 负责人补（见 §5.1-4）。

## 8. Kill switch / 回退

| 触发 | 动作 |
|---|---|
| 方法缺陷/证据造假/reviewer 发现红线违规 | 立即把 registry status 回 `draft`（或 `deprecated`）；通知 Lead/dev-reviewer；停止新引用；保留证据，不删除 |
| 环境/依赖变化导致 historical 证据失效 | 降级 `draft`，要求重验 R2/R3/S1 或对应项；通过后再升 |
| EXP/任务误用 Skill 替代验收 | 撤销该结论、回滚相关 Decision/任务；reviewer 复核 |
| 用户/Lead 要求回退 | 改 `docs/architecture/skills/README.md` 注册表 + skill 文档状态；无 runtime 可关，无需数据迁移 |
| 重激活 | 新证据 + 非作者 reviewer verdict + 失败模式更新；重新 bootstrap，不静默恢复 |

- 无代码/无运行时开关；回退是文档状态 + 引用停止。
- 证据 append-only：不删除历史证据；修正走 amendment/supersedes。

## 9. 非作者 reviewer 要求

- bootstrap/active 必须由 **dev-reviewer**（或用户指定的非作者独立 reviewer）签字；作者 product-architect 不得自评。
- 至少核对：SK2 三条件、R1–R5、mode/credential、证据根、失败模式、禁止项、结论→artifact。
- B4 v0.13 reviewer verdict 已满足“非作者签字”；本 bootstrap 的综合/缺口由其可复核证据支撑。
- 后续 Skill 内容变更/重激活需新的非作者 verdict；不能复用本次签字覆盖新版本。

## 10. 后续动作

1. EXP 负责人/Lead：在 EXP-002 预注册补 `uses_skills: cdp-real-machine-evaluation@v0.2`（当前未登记）。
2. B4 owner：修正/标注 `limitations.md` 旧稿漂移（§5.1-1）。
3. 用户复核 CDP3/CDP4（Lead 解释记录）。
4. 下一实验引用时按 §7 模板；reviewer 按 §9 复核。
5. 若 §5.1 任一升级为方法失败，按 §8 回退 draft。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-23 | v1 | 首版（task-240）：CDP Skill bootstrap——证据链、SK2 核对、R1–R5 矩阵、失败模式复盘、缺口、active（P0 文档/命令模板）、kill switch/回退、reviewer、后续引用 | product-architect |
