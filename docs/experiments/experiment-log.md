# 机制实验日志（experiment-log）

> **用途**：Chorus 机制/参数变更的实验预注册与结论记录；**先预注册，后跑实验**，失败与 inconclusive 同样记录。
> **目标读者**：Lead、指标官、实验负责人、治理检查参与者。
> **关联文档**：[`../../AGENTS.md`](../../AGENTS.md) §7、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)、[`../../todo/plan.md`](../../todo/plan.md)。

## 1. 记录规则

1. 每个机制 / 参数变更一个 `EXP-` 编号块，按时间顺序追加（最新在上或在下，项目自选但不得混用）；
2. 预注册字段（§2 前 8 项）必须在实验开始前写完；
3. 结论只有三种：`accept` / `reject` / `inconclusive`；
4. **`inconclusive` 定义**：样本量未达预注册 N，或预注册指标的效应区间跨 0 / 方向不显著。`inconclusive` 时保持现状，不得作为放行、冻结或改表的依据；
5. accept 才允许改 `.chorus/metrics.yaml` 的策略表，并回填实验 id；
6. 回滚必须记录：改回哪个文件/哪个值、谁执行、何时；
7. 同一窗口不并行两个实验（除非实验正交且预先声明）；
8. 口径变更（`metrics_version` +1）也要登记一行，说明旧结论不可与新口径混比。

## 2. 实验块模板（复制使用）

```markdown
## EXP-{NNN} {机制}：{一句话假设}

- 状态：planned | running | decided
- 日期：{start} → {end}
- 负责人：{owner}
- 机制/策略槽：{M1..M6 / dispatch.owner 等}
- 变更：{旧值 → 新值}（一次只一个变量）
- 灰度范围：{task class / 成员 / 批次}
- 新决策自由度（Δ）：{以前谁做，现在谁做}
- 预期收益：{指标} 从 {baseline} 到 {target}，样本 {N}
- 预注册指标与阈值：{指标 ID / 方向 / 阈值 / 显著性方法}
- 安全指标（不得恶化）：{G05 / G03 / ...}
- 反作弊/配对设计：{对照组 / 审计抽样 / 排除窗口}
- kill switch：{改哪个值}

### 结果（实验结束后填）
- 数据：{指标值 / 样本 / 区间}
- 结论：accept | reject | inconclusive
- 回归检查：{下一窗口 G02/G05/G08}
- 决策：{改表 / 保持 / 回滚}，依据 {实验 id}
- 回滚动作：{文件/值}，执行人 {who}，时间 {when}
- 复盘：{根因、是否重试、重试条件}
```

## 3. 当前实验

### EXP-002 Memoria vendor 预览栈（B）：在 Chorus 中复现 Memoria 阅读效果（B0 预注册）

- 状态：**decided / accept（能力候选）**（2026-11-22 预注册 → 2026-11-23 B4 v0.13 signoff 与 Lead 裁决；默认仍 `s1a`，不自动替换生产）
- 日期：2026-11-22 → 待执行（B1 完成后进入 running）
- 负责人：**Lead（accountable）**；B0 预注册 slow-leader；B1 实现 dev-implementer；B4 测量 dev-reviewer/Lead；L6 用户
- 类型：**产品能力实验（非机制变更）**；不改 `.chorus/metrics.yaml`、不改机制/策略表；实验级指标仅用于本实验判定
- 机制/策略槽：无（不是 M1–M6；阅读引擎选择，feature flag）
- 变更：`reading.engine` 默认 `s1a` → 增加实验臂 `memoria-vendor`（**默认 off**，仅实验分支）
- 灰度范围：EXP-002 实验分支/实验 profile；14 个 fixtures（6 真实 + 4 合成 + 4 课程派生）+ 外部只读公式源（P3 大文件）；不进入主线默认
- 预注册 amendment：**[`exp-002-v0.7-amendment.md`](exp-002-v0.7-amendment.md)**（C0-math 能力等价公式 P3 基线 + 反引号公式方言；不覆盖 v0.6、不改阈值）
- **Skill 引用（追溯登记，2026-11-23，task-243）**：
  `uses_skills: [{id: cdp-real-machine-evaluation, version: v0.2, mode: real, evidence_root: evidence/EXP-002/B4}]`
  - 依据 SK3 在 **B4 v0.13 收口后**补登记；**不是新实验口径**，不重开 EXP，不改假设/臂/指标/阈值/stop/accept。
  - Skill 仅 **P0 方法引用**（CDP 真机证据纪律），无 runner/loader/自动注入；Skill active/bootstrap ≠ EXP accept。
  - 引用：B4 v0.13（`evidence/EXP-002/B4/amendments/v0.13/amendment.json`、`reviewer-verdict.json`）、B3（`evidence/EXP-002/B3/`）、L6（v0.13 `completed-human` + sample-2 选 B/公式错渲染 R1 输入）、D-108（`todo/decisions.md`）、skills bootstrap（`docs/architecture/skills/cdp-real-machine-evaluation-bootstrap.md`）。
- 新决策自由度（Δ）：仅“阅读/预览渲染引擎选择”的实验比较；不改变任务派发/评审/模型/预算/写域
- 预期收益：B 在公式/图表/表格/图片/双栏/选区上复现 Memoria 效果，且安全/性能/引用精度不劣于 S1a；否则回滚 S1a
- 预注册指标与阈值（实验级，详见协议）：
  - **E2-R1 渲染正确性（windowing-aware）**：R1-windowed 滚动触达全部块 ≥95% 适用项、silent-wrong=0；R1-full（windowing=off）只作诊断，模式分开、不混算；**反引号公式方言**（v0.7 amendment）作为 R1 输入；
  - **E2-R2 CDP 真机** 加载 100%、pageerror/console error=0、3 次一致；
  - **E2-P1/P2/P3**：P1 每 fixture 独立冷开 3 次（阈值沿用 v0.3）；P2 hot switch 单独；P3 **位置×速度矩阵**（after-open/first-section/formula-dense/middle/end/switch-back × slow/normal/fast；每 cell 3 样本；采 placeholders/materialize/heap/DOM/typeset/TOC/Split 漂移）；**公式文档 primary=C0-math（S1a+MathJax），并列原 C0；非公式 primary=C0**；B 阈值数值不变（p95≤2×primary、peak≤3×primary、硬失败必停）；
  - **E2-C1 sourceMap 引用精度（B3）** false-exact=0、exact+block≥95%、mismatch=0、stale 检测 100%；
  - **E2-C2 双栏同步** 对齐率≥95%、无循环；
  - **E2-S1 XSS/CSP** executable=0、CSP violation=0、不得开 unsafe-inline/eval；
  - **E2-T1 回归** 100 files/717 tests 全过、flag=off 无行为变化；T1 check-layout 白名单已由 Lead commit 6207baf 修复并重跑 OK（证据修正走 evidence amendments）
  - **E2-U1 用户 L6** 仅记录，替换主线前须用户确认；L6 sample-2（math-mermaid）用户选 B 但复合公式未正确渲染 → 作为 R1 输入（§3.5），不改阈值/不覆盖 R1 失败。
- 安全指标（不得恶化）：G03 证据覆盖率不降、G05 写域冲突=0、无越权写/无数据破坏
- 反作弊/配对设计：同 fixture 同机器 C0/C1 交替；先采 S1a C0 基线+manifest 冻结，再跑 C1；冷/热分开、3 次重复；dev-reviewer 独立复核；安全 payload 固定 20 条；不得先 C1 或事后换样本/阈值
- kill switch：`reading.engine=s1a`（默认）；关闭实验分支/移除 vendor
- 停止条件（B4 v0.6 + v0.7 amendment，阈值/停止项不变）：安全不通过（任一 executable/CSP violation/需 unsafe-inline/eval）、性能回退（P1 冷>2×或>5s、P2 切>2×或>1.5s；P3 硬失败 OOM/崩溃/白屏/DOM>120k 一律 stop；P3 单点/单位置不做结论，按位置×速度矩阵 B 口径：p95>2×primary fail、peak>3×primary stop/调查；**公式文档 primary=C0-math，非公式 primary=C0；阈值数值不变**）、silent-wrong>0/**R1-windowed**<90%/白屏、**B4 协议/证据失效**（真机/无头混用、缺 mode/credential/evidenceRoot/r1Mode/r1Coverage/p3Samples、gpu.webgl≠true 记真机、schema_error 当 match、G 自证/sabotage 失败、fixture sha 漂移、固定 sleep/getBBox、照搬 Memoria DOM 类名/K4a、无 dev-reviewer 复核、正式证据写回 artifacts/、P1/P2 混算、R1 两模式混算、P3 单点结论）、S1a 回归、用户/Lead 否决；**citation 精度归 B3，不是 B4 停止条件**（仍是整体 EXP accept 必要条件）
- 回滚：flag 回 `s1a`；B1 分支/资产可移除；不迁移数据/schema；回滚后跑 build/test/check 确认 S1a 正常
- 证据路径：`docs/experiments/exp-002-memoria-preview-protocol.md`（v0.6 base）、[`exp-002-v0.7-amendment.md`](exp-002-v0.7-amendment.md)（v0.7 amendment）、**B4 正式证据 `evidence/EXP-002/B4/**`**（result-*.json/screenshots/signature/sabotage/ready-self-test/security/reviewer-verdict.json/b4-report.md + manifest/env；append-only、可 commit）、`artifacts/experiments/EXP-002/work/**`（runner 临时/可重建，非正式证据）、`tests/fixtures/reading/**`、`tests/unit/reading-vendor-*.test.ts`、结论报告 `docs/experiments/EXP-002-report.md`
- 复现命令（B1/B4 交付接口）：`pnpm build && pnpm test && pnpm check`；`CHORUS_READING_ENGINE=s1a|memoria-vendor pnpm desktop:dev`；`node artifacts/experiments/EXP-002/{run,cdp,security,citation,b4,signature,sabotage}.mjs ... --evidence-root evidence/EXP-002/B4`（详见协议 §8）
- 关联：`docs/architecture/memoria-markdown/preview-and-citation.md` v0.3（B 方案）、D-107（AGPL 用户风险接受，不阻塞；保留 LICENSE/NOTICE/UPSTREAM 留痕）、BKL-01（独立 backlog，EXP-002 不是 KP/AOCI 实验）、`.chorus/metrics.yaml` v3（不新增 G 指标/不改策略表）、task-209（B1，blocked_by 本 B0）
- 判定规则：accept=全部门槛通过（仅能力候选，不等于生产默认；替换/并存另按 v0.3 §8 + 用户 L6）；reject=任一停止条件；inconclusive=样本不足/区间跨阈值，保持 S1a
- **B4 语义（v0.6 + v0.7 amendment，task-225）**：B4 = **B 臂测量对照 + 用户 L6**；citation 精确选区归 **B3**（B4 只消费结果、不重跑），AOCI/KP 归 **BKL-01**，不做 daemon 拆分。执行契约 R1–R5（零依赖 CDP / 就绪三态+DOM 事实禁 sleep/getBBox / 双投影签名+非确定剥离+schema_error FAIL+G 自证+sabotage / 冻结 fixture+sha+块内第 N 字符 / K2 证据分级+dev-reviewer 复核），真机/无头互斥 + `gpu.webgl===true` 凭证，result JSON 记 mode/credential/**evidenceRoot=evidence/EXP-002/B4**；**R1 windowing-aware + 反引号公式方言、P3 位置×速度矩阵（公式文档 primary=C0-math、并列原 C0）、P1 per-fixture 冷开与 P2 hot switch 分开**；真实公式语料 NC-08/06/04/03 只读+课程派生 fixture；L6 sample2 选 B 但复合公式错渲染作为 R1 输入（不改阈值）；禁止照搬无头读数/Memoria DOM 类名/K4a 窗口化/固定 sleep；正式证据不得写回 artifacts/。
- B1/B4 前置：见协议 §11（B1 flag/拆分/许可留痕/安全清洗/fixtures/脚本接口/先 C0 基线；B4 R1–R5/真机凭证/evidenceRoot/dev-reviewer/L6）


### 结果（2026-11-23，EXP-002 accept）

- B4 reviewer verdict：**accept**；b4Signoff=true；canEnterExpAdjudication=true；expAccept 由 Lead 裁决。
- 同一 app build `998bab6`（evidence-only HEAD 变化不构成重新构建）：R1 v0.7 22 cases（14正/8负）failed=0、silent-wrong=0、TeX泄漏=0；R1-windowed 97/97 blocks、positive 60/60、negative fence 6/6。
- P3：6 fixture ×14 cells ×三臂 ×3 runs = 54 runs / 756 samples，全部 B pass；C1 visible=0、unrendered=0；最差 C1/C0-math p95 heap 1.14–1.84×、DOM 0.60–1.57×；原 C0 并列 context 保留。
- P1/P2：9 fixture，cold×3/hot×3 全阈值内；B3 E2-C1 approve；L6 completed-human；T1 100 files/721 tests + typecheck/build/check 全绿。
- 证据：`evidence/EXP-002/B4/amendments/v0.13/`、`evidence/EXP-002/B3/`、`evidence/EXP-002/B4/amendments/v0.12/` 及前序 amendments；append-only。
- 结论：**accept**；仅代表 B 通过预注册产品能力实验门槛，是**能力候选**，不等于生产默认替换；是否替换/并存由用户后续决定。
- 决策：保持 `reading.engine=s1a` 为默认；保留 feature flag 与 vendor 资产；回滚 = flag 回 `s1a` / 移除 vendor，不迁移数据。依据 D-108。
- **Skill 引用（追溯登记，2026-11-23）**：`uses_skills: cdp-real-machine-evaluation@v0.2 mode=real evidence_root=evidence/EXP-002/B4`；B4 v0.13 收口后补记，仅 P0 方法引用，不改变本结果/阈值/accept；详见协议 §13。

### EXP-003 Pre-Read Gate 触发时机与内容分层（planned）

- 状态：**planned**（只预注册，未开跑）
- 日期：2026-11-23 → 待 Q1–Q8 拍板与 event kind 登记
- 负责人：Lead（accountable）；metrics owner 登记事件；dev-reviewer 盲评；用户拍板待决参数
- 类型：机制/参数实验（Pre-Read Gate 触发策略与注入内容层），结论 `accept` 才允许改 `.chorus/metrics.yaml` 策略表
- 机制/策略槽：`pre_read.trigger` / `pre_read.content_layer`（命名待 metrics owner 确认；不是 M1–M6）
- 变更：无产品默认变更；只在实验 runner 中切换臂
- 灰度范围：N1 冻结任务子集；每臂 9 任务 × 3 重复（最小），臂交替执行
- 新决策自由度（Δ）：触发时机与内容分层由实验 runner 决定；不改变任务派发/评审/预算/写域
- 预注册协议：[`pre-read-gate-experiment.md`](pre-read-gate-experiment.md)
- 触发臂：A0 `per_task` 对照；A1 `per_event`；A2 `heartbeat`；A3 `after_compaction`；A4 `hybrid`。最小跑 A0/A1/A3；扩展 A2/A4
- 内容臂：B0 `index`；B1 `full`；B2 `memory`（版本化摘要 + source hash + clause_refs，stale fail closed）
- 控制变量：同模型/provider/reasoning、同任务集、同预算、同 agent 数/并发、必读文档 sha 冻结；中途变更则本次作废另开 run
- 预注册指标与阈值（详细公式见协议）：协议违规率（主，越低越好）、stale-read 率（越低越好）、任务成功率（越高越好）、上下文成本与 gate 延迟（约束，不当效果）、盲评抽检（一致性）；量化阈值见协议 §8 Q3–Q5，未拍板前不得开跑
- 安全指标（不得恶化）：G03 证据覆盖率不降、G05 写域冲突=0、无越权写/无数据破坏
- 反作弊/配对设计：臂交替、每臂独立会话、评审 blind 不看臂标签、不用“读了多少”当效果、不构造复合 F 排名个人
- 事件口径：需 metrics owner 先登记 `pre_read.gate_evaluated` / `pre_read.stale_detected` / `pre_read.protocol_violation`（或复用现有同义 kind）；未登记不得进入 running；新 kind 由单一事实源 `.chorus/metrics/README.md` 管理
- kill switch：实验 runner 停跑；产品默认不变；accept 后若改表必须带 `experiment: EXP-003` 与旧值
- 停止条件：预算/墙钟超限、事件 schema_error、任务板一致性违规、必读 sha 漂移未记录、数据污染/用户数据风险、blind 被破坏
- 证据路径建议：`evidence/EXP-003/`（正式，append-only）；`artifacts/experiments/EXP-003/`（runner 临时）
- 判定规则：accept=至少一个触发臂协议违规率稳定优于 A0 且无主指标恶化，且 Q3–Q5 通过；reject=显著恶化或触发停止条件；inconclusive=样本不足/区间跨 0/事件口径不成立。只有 accept 才允许改策略表
- 待拍板参数：Q1 阶段 A 跑哪些臂；Q2 每臂任务/重复数；Q3 协议违规率目标；Q4 上下文成本上界；Q5 延迟上界；Q6 是否组合内容层；Q7 accept 后是否立即改默认；Q8 event kind 登记责任人

### 结果（实验结束后填）

- 数据：待填
- 结论：待填
- 回归检查：待填
- 决策：待填
- 回滚动作：待填
- 复盘：待填

### EXP-006 12 人迁移范围记忆一致性矩阵（completed，2026-11-24）

- **状态**：completed；用户 D-182 决定把当前 runtime 12 人全部纳入迁移，不切 active。
- **范围**：`docs/migration/chorus-dev-2026-11-24/roster.json` 的 12 名成员 × DSH/Chorus/负控制三组。
- **结果**：`12/12` 通过；所有 DSH 与 Chorus 答案一致，所有负控制为“信息不足”。
- **失败与修正**：`open-source-researcher` 首轮 Chorus 侧空返回；重试时因同一 taskId 已被 claim 报 `already-owned`；改为新 `-R` taskId 后通过。失败原因记录为执行瞬态/任务 claim 冲突，不归因于记忆不一致。
- **复现**：`node scripts/memory-parity-matrix.mjs artifacts/memory-parity-matrix-12-result.json`
- **证据**：`evidence/EXP-006/`。
- **边界**：单题矩阵；记忆卡原文代理 DSH 侧；不证明全量记忆等价、服务商团队身份或 active 授权。

### EXP-005 DSH / Chorus 同角色记忆一致性矩阵（completed，2026-11-24）

- **状态**：completed；产品能力校验，不改 metrics/策略表，不切 chorus-dev active。
- **假设**：把冻结 roster 中每个角色的 DSH 记忆卡注入 Chorus context packet 后，同题答案与 DSH 侧一致；无记忆负控制无法回答。
- **范围**：6 个冻结角色 × 3 组 = 18 次提问；自动从每张记忆卡抽取“最后一条带证据路径的完成任务记录”为期望。
- **结果**：`6/6` 角色通过；每组 DSH 侧与 Chorus 侧答案一致，负控制均为“信息不足”。
- **失败与修正**：首轮因问题里“最近”歧义导致 lead 未通过；改为“最后一条带证据路径”的精确问法后 6/6 通过；期望抽取正则也修正为忽略标题内冒号。
- **复现**：`node scripts/memory-parity-matrix.mjs artifacts/memory-parity-matrix-result.json`
- **证据**：`evidence/EXP-005/`；脚本 `scripts/memory-parity-matrix.mjs`。
- **边界**：单题矩阵，不是全量记忆等价；DSH 侧为记忆卡原文代理输入，不是重新 spawn 的 DSH teammate；不证明服务商团队身份。

### EXP-004 同角色记忆一致性抽样对照（completed，2026-11-24）

- **状态**：completed-sampled；产品能力校验，不启用任何涌现机制，不改 metrics/策略表。
- **问题**：同一个 agent 在 DSH 过渡团队与 Chorus 内，是否“记得一样的上下文”？
- **假设**：把该角色的 DSH 记忆卡注入 Chorus context packet 后，同题答案与 DSH 侧一致；不给记忆的负控制应无法回答。
- **对象**：`dev-reviewer`；资料源 `team/memory/dev-reviewer.md`；期望事实为 task-89 的评审报告路径。
- **三组**：DSH 侧=记忆卡原文+提问；Chorus 侧=context packet+任务执行；负控制=无任何资料+同题。
- **问题原文**：`根据你收到的资料，dev-reviewer 在 task-89 完成任务时产出的评审报告路径是什么？只输出路径，不要解释。若资料里没有，输出“信息不足”。`
- **结果**：
  - DSH 侧：`.chorus/reviews/markdown-kernel-review-r2.md`
  - Chorus 侧：`.chorus/reviews/markdown-kernel-review-r2.md`
  - 负控制：`信息不足`
- **判定**：sampled pass。只证明单题、单角色、单条记忆的一致性；不宣称全量记忆等价。
- **复现**：`node scripts/memory-parity-check.mjs artifacts/memory-parity-result.json`
- **证据**：`evidence/MEMORY-PARITY-001/`；脚本 `scripts/memory-parity-check.mjs`；实现 `src/runtime/session/context-packet.ts`。
- **边界**：DSH 侧使用现有记忆卡原文作为代理输入，不是重新 spawn DSH teammate；本次不改 chorus-dev active 状态，不证明服务商侧团队身份。

### EXP-001 N1 基线：orchestrator 垂直切片（baseline，非机制变更）

- 状态：decided（N1 垂直切片 accept；真实团队 baseline 尚未建立）
- 日期：2026-11-16 → 待执行
- 负责人：lead
- 类型：**baseline 测量**（不改变任何机制；M2 只采集，M1/M3/M4/M5/M6 = `off`）
- 机制/策略槽：无（不是机制实验；为后续 M1/M4 实验建立基线）
- 变更：无
- 基准集：`benchmarks/n1/tasks.jsonl`（12 任务：doc 3 / code-small 3 / code-large 2 / review 2 / research 2）
- 灰度范围：orchestration 档（fake worker，确定性）→ integration_smoke（3 任务）→ integration_baseline（12 任务，若预算允许）
- 新决策自由度（Δ）：无（本次只测量现状；Δ 留给后续机制实验）
- 预期收益：不是收益实验；验收「调度器可唤醒 idle agent、任务无需 Lead 指派即可认领、事件/证据完整可重算」
- 预注册指标与阈值：
  - G28 唤醒延迟（stable，p50/p90，仅记录）；
  - G29 认领时延（stable，p50/p90，仅记录）；
  - G30 事件完整率（stable，目标 ≥95%，按任务类型分层）；
  - G31 任务板一致性（stable，目标 0 违规）；
  - G02 返工率 / G03 证据覆盖率 / G05 写域冲突 / G08 周期时间（stable，记录基线）；
  - G32 每任务 token 估算（experimental，仅观测，不作门禁）。
- 安全指标（不得恶化）：G03 不降、G05 = 0、无越权写。
- 反作弊/配对设计：orchestration 档用固定 seed 的 fake worker 重跑 3 次，事件序列应可复现；integration 档记录完整环境与版本，禁止改 prompt/预算/任务集后合并统计。
- kill switch：停止实验进程；不改任何机制状态（当前全部 off）。
- 判定规则：orchestration 档 S1–S8 全过 + integration_smoke 通过 → N1 垂直切片成立；integration_baseline 的指标只作基线，不作放行依据。
- 证据路径：`benchmarks/n1/`（任务集与 runner）、`benchmarks/n1/results/`（结果）；原始事件流按实验日志归档。
- 关联：`docs/experiments/n1-experiment-protocol.md`、`benchmarks/n1/README.md`、`.chorus/runtime.json`。

> 说明：本块是 P1 基线测量，不声称机制收益；任何机制实验必须另开 EXP 编号并预注册 Δ。

### 阶段结果（2026-11-16，orchestration O1）

- 运行：`node dist/cli/main.js bench --profile orchestration --runs 3 --out benchmarks/n1/results/2026-11-16-orchestration-o1`；
- 结果：**3 runs 复现一致**；completed 11/12（RS-02 按场景拒绝认领）；acceptance 全 true；
- 指标（fake 虚拟时间，仅作 orchestration 自检，**不是团队真实基线**）：G02=0.1818、G03=1、G05=0、G08 p50=99、G28 p50=29、G29 p50=190、G30=1、G31=0；写域告警 1 次、实际并发重叠 0；
- 证据：`benchmarks/n1/results/2026-11-16-orchestration-o1/summary.json`；
- 结论：orchestration 阶段 accept；EXP-001 整体仍为 `inconclusive`（integration_smoke 未跑，N1 功能验收第 4 条未满足）。

### 阶段结果（2026-11-17，integration_smoke I1）

- 运行：`node --env-file=.env artifacts/spike-sdk/integration.mjs`（真实 DSH SDK，3 sessions，reasoning=off，max_output_tokens=512）；
- 结果：3/3 任务完成且证据可验证（DOC-01 `answer.md`、CS-01 `src/sum.mjs`、RV-01 `verdict.json`）；
- 指标（真实 session，样本 3）：completed=3、G02=0、G03=1、G05=0、G08≈9861 ms、G28≈1 ms、G29≈26 ms、G30=1、G31=0；acceptance 全 true；
- 证据：`benchmarks/n1/results/2026-11-17T12-29-39-314Z-integration-smoke/`（`report.html`、`run.json`、`events.jsonl`、workspaces）；
- 结论：**N1 垂直切片 accept**（orchestration + integration_smoke 通过）；EXP-001 的 integration_baseline（12 任务真实基线）未跑，团队真实 baseline 仍为 `null`；不声称任何机制收益。

## 4. 常见错误

| 错误 | 后果 | 修法 |
|---|---|---|
| 先跑后补预注册 | 结论不可信 | 该实验标记 invalid，重做 |
| 中途换指标 | 事后择优 | 预注册冻结；新指标另开实验 |
| 同时改两个变量 | 无法归因 | 拆成两个实验 |
| 只记 accept | 组织学习偏差 | 失败 / inconclusive 必须记 |
| 用 F 或 experimental 指标做 accept 判据 | 假改进 | 机制/策略实验只允许 stable 指标；**产品能力实验（如 EXP-002）使用预注册实验级门槛，不写 metrics.yaml、不改策略表，accept 仅代表能力候选** |
| accept 后不监控下一窗口 | 回归无人发现 | 回滚检查 + 每窗口治理检查 |

## 5. 与指标文件的关系

- 本日志记录**为什么改**；`.chorus/metrics.yaml` 记录**当前是什么**；
- 两者通过 `EXP-` id 双向可查：策略表 `experiment:` 字段 → 本日志；本日志「决策」→ 改表 commit；
- 口径变更（`metrics_version` +1）必须在本日志登记一行，说明旧结论不可与新口径混比。

## 6. 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-16 | 初始化模板（无实验） |
| 2026-11-16 | `metrics_version` 1→2：新增 G28 唤醒延迟、G29 认领时延、G30 事件完整率、G31 任务板一致性、G32 每任务 token 估算（G32 experimental）；旧结论不得与新口径混比 |
| 2026-11-16 | 预注册 EXP-001（N1 baseline，非机制变更） |
| 2026-11-22 | 预注册 **EXP-002 Memoria vendor 预览栈（B）vs S1a**（B0；产品能力实验，不改 metrics/策略表；协议见 [`exp-002-memoria-preview-protocol.md`](exp-002-memoria-preview-protocol.md)；D-107 AGPL 不阻塞；B1 task-209 blocked_by 本 B0） |
| 2026-11-22 | EXP-002 协议 **v0.6（task-224）**：P3 改位置×速度矩阵（slow/normal/fast；12 cells + after-open/switch-back；每 cell 3 样本；B 阈值不变）；新增外部只读公式语料 NC-08/06/04/03 + 4 个课程派生 fixture 规则（只节选/带源 sha/范围/不改课程目录/不整本复制）；登记 L6 sample2 用户选 B 但复合公式错渲染为 R1 输入；测试基线 100/715（slow-leader） |
| 2026-11-22 | EXP-002 **v0.7 amendment（task-225）**：公式文档 P3 采用 **C0-math=S1a+MathJax** 能力等价基线（C1 vendor；B 阈值不变；并列原 C0；非公式仍 C0）；定义反引号包裹公式方言与 `\$` 字面美元、fence/code span/转义优先级（R1 输入，不放宽 P3）；L6 sample2 用户原话/选择 B+公式错渲染记录；不覆盖 v0.6；测试基线 100/717（slow-leader） |
| 2026-11-23 | EXP-002 **accept（Lead 裁决 D-108）**：B4 v0.13 signoff，R1/P1/P2/P3/B3/L6/T1 全过；accept 仅能力候选，默认仍 `s1a`，替换/并存另由用户决定；回滚开关 `reading.engine=s1a` |
| 2026-11-23 | EXP-002 **Skill 引用追溯登记（task-243）**：补 `uses_skills: cdp-real-machine-evaluation@v0.2 mode=real evidence_root=evidence/EXP-002/B4`；B4 v0.13 已收口后补记，不是新实验口径；Skill 仅 P0 方法引用，不改假设/臂/指标/阈值/stop/accept；引用 B4/B3/L6/D-108/bootstrap |
| 2026-11-23 | 预注册 **EXP-003 Pre-Read Gate 触发时机与内容分层（task-167）**：协议 [`pre-read-gate-experiment.md`](pre-read-gate-experiment.md)；最小 A0/A1/A3 + B0/B1/B2；新 event kind 先由 metrics owner 登记，stable 指标判定；Q1–Q8 待拍板，未开跑 |
| 2026-11-24 | 记录 **EXP-004 同角色记忆一致性抽样对照（completed-sampled）**：dev-reviewer 单题三方对照，DSH/Chorus 答案一致、负控制信息不足；正式证据 `evidence/MEMORY-PARITY-001/`；不宣称全量记忆等价 |
| 2026-11-24 | 记录 **EXP-005 DSH/Chorus 同角色记忆一致性矩阵（completed）**：6 角色 × 3 组，6/6 通过；精确问题修正 lead 歧义；正式证据 `evidence/EXP-005/`；不切 active、不证明团队身份 |
| 2026-11-24 | 用户 D-182 决定 12 人全部迁移；记录 **EXP-006 12 人矩阵（completed）**：12/12 通过，正式证据 `evidence/EXP-006/`；仍不切 active |
