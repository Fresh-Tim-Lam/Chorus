---
reviewer: "dev-reviewer"
task: "seminar-minutes-fairness"
review_task: "审计共享盘 seminar/minutes.md 的公平性与事实一致性：对照 papers/ 下 c-conditional.md、c-seam.md、b-minority.md、facts-exp2.md、facts-dsh.md，检查材料使用、三席立场、同源异议、B 少数派、20 项事实修正、基线差异、隐性推荐与遗漏/新增断言。只审纪要，不重开路线辩论。"
verdict: "公平但有 issue"
issues:
  - id: F1
    severity: high
    title: "A 席（架构席代述最强反方）被扩写成完整立场，多处内容不在 A 程序陈述中且未标归纳"
  - id: F2
    severity: high
    title: "把 C 对 B 的争议性批评（fork 单向门撞 L13）写成三席共识与 B 路线自身成本"
  - id: F3
    severity: medium
    title: "共识事实层把 B 席清单（schedule/permission 等）当作三席共识/事实表确认"
  - id: F4
    severity: medium
    title: "事实修正第 18/13 项超出 facts-dsh 依据（C7 UI 硬边界、活 agent 编辑/GUI、全局 run 注册表）"
  - id: F5
    severity: medium
    title: "C 条件席“未读两席原文”前提未保留；§4.2 省略其对 B 的整节反驳，§4 呈现不对称"
  - id: F6
    severity: low
    title: "路线表把各席互相质疑写成路线自身成本/退出条件，未标“他席质疑/未承认”"
  - id: F7
    severity: low
    title: "事实修正第 4 项把 traces/unstable 的 5 次 timeout 并入 runs.jsonl 观察值"
---

# REV-seminar-minutes-fairness — 研讨会纪要公平性审计

> 审计对象：`/trae/shared/agv2_620fda9f69b65b9c32a074022ab4792c5107edc0/seminar/minutes.md`
> 对照材料：同目录 `papers/` 五份。只审纪要是否准确、公平地使用材料；不重开路线辩论，不评价哪条路线更优。
> 结论：**公平但有 issue**。纪要在结构上中立、B 少数派完整保留、C 同源异议双方核心均保留、基线与证据缺口标得清楚、没有显式推荐或替用户拍板；但存在若干立场归属/共识污染与事实修正越界问题，需修正后才算完全公平。

## 1. 做对的部分（先确认）

- **五份材料齐全且基本被使用**：c-conditional、c-seam、b-minority、facts-exp2、facts-dsh 均在 §1.1 登记；§4 保留 C 席两份同源异议；§5 完整保留 B 少数派；§6 有 20 项事实修正；§1.2/§9 标出 5ef202a、afa7602、DSH 两个笔记 commit 与安装版 0.2.2-rc.4 的口径差异。
- **B 少数派完整保留**：§5 与 `b-minority.md` 五节内容逐段对应（最强论证、对 C 条件席 4 点、对 C 切面席 4 点、六项议程 6 点、改变立场 4 条），未见压缩或改写主张。
- **同源异议核心保留**：§4.1/§4.2 分别保留 C 切面席与 C 条件席的核心论证、对对方的核心反驳、改变立场证据；§4.3 指出“切面席称扩展点不含中途打断”需按 facts-dsh 收窄，方向正确。
- **基线差异标清**：§1.2 明确 c-conditional 用 afa7602 checkout、c-seam/facts-exp2 用 5ef202a 快照，并保留“5ef202a 快照实际存在、条件席称不可取”的前提冲突；DSH 三个版本口径（39163dd、9fb030ad、0.2.2-rc.4）均列出。
- **未显式推荐/未替用户拍板**：§7 表头、§附记明确不构成推荐；§8 只列待用户拍板问题，未给倾向性结论。

## 2. 问题与修正建议

### F1（High）A 席被扩写为完整立场，多处不是 c-seam §三 A 程序陈述的内容
- **位置**：§2“共识”把 A 列入“三席共同接受或未反对”；§3 议程 2/3/4/5/6 的 A 行；§7 A 路线行。
- **原文依据**：`c-seam.md` §三“A 程序陈述（最强反方）”只有：方案（生命壳唯一控制面，保留 5 状态/三态/幂等/AgentSpec+MessageBus，补 session/resume、工具管线、沙箱审批、并发与测试）、优点（loop 语义原生、无 seam 风险、不绑 pre-stable）、代价（重造 DSH 成熟底座、当前仅原型无测试、易成低配重写）。它**没有**给出 A 对六项议程的逐项立场，也没有 A 的退出条件。
- **纪要越界内容**：
  - 议程 2 A：“运行态与产品态同归生命壳，避免双权威”“无需外部运行时权威”——A 程序陈述未述，属推断。
  - 议程 3 A 前提：“exp2 原型可演进为生产底座；5ef202a 资产可复跑”——A 程序陈述反而说“当前仅原型无测试，易成低配重写”；“可复跑”来自 C 切面席改变立场证据，不是 A 的表述。
  - 议程 4 A：“rollback/迟到打断/超时占位/三态/改历史在生命壳内直接实现，不依赖 DSH 扩展点”——这是 C 切面席对 5ef202a 核心的描述，不是 A 程序陈述；A 只说“loop 语义原生、无 seam 风险”。
  - 议程 5 A：“需承担 loop 维护、原型工程化与安全/测试补齐”“长期自主可控优先于短期复用”——A 程序陈述未述；“安全债”是 B 对 A 的质疑，“loop 维护”是 C 条件席对 A 的质疑。
  - 议程 6 A 与 §7 A 退出条件：“5ef202a 无法复跑→A 资产减弱”“exp2 spike 成本不可接受→exp2 回退不成立，转 B/C 用 DSH”“DSH spike seam 不改 loop 即满足→A 前提减弱”——前两条来自 C 切面席/C 条件席的改变立场证据，第三条是据 C 条件席归纳；它们不是 A 的退出条件。尤其“exp2 回退不成立，转 B/C 用 DSH”是 C 条件席的退出条件，放到 A 的退出条件会误导。
  - §7 A 行“可复用：现有 Chorus 定义层与契约”“不可逆成本：底座锁定＋安全债；loop 长期维护”——前者不在 A 程序陈述，后者分别是 B/C 的批评；“前置：先明确可编辑 loop 是否产品（B 改变立场④）……按快照复跑 5ef202a”是 B/C 的条件，不是 A 自述。
- **影响**：把“程序陈述（最强反方）”扩写成完整路线立场，并把 B/C 对 A 的批评、C 的退出条件写成 A 自己的立场/条件；A 没有第一选择者、未提交完整立场书，这会让读者误以为 A 明确主张/接受了这些条件。虽然纪要标注“架构席代述 A 最强反方”，但没有逐项标“归纳/程序陈述未述”，公平性不足。
- **修正建议**：
  1. A 行只保留 c-seam §三 A 程序陈述明确写出的内容；其余内容加“归纳（A 程序陈述未述）”或移到“他席质疑/会议归纳”列。
  2. §2 共识中凡 A 程序陈述未涉及的程序性判断，不要写成“三席共同接受”，改为“B、C 同意；A 程序陈述未涉及（未反对）”。
  3. §7 A 行把“底座锁定＋安全债”“loop 长期维护”标为“B/C 质疑（A 未承认）”；把“exp2 回退不成立，转 B/C 用 DSH”从 A 退出条件移出（它是 C 的退出条件）。

### F2（High）把 C 对 B 的争议性批评写成“三席共识”和 B 路线自身成本
- **位置**：§2.1 第 5 条“B 的 fork 属单向门并与 L13 冲突”；§7 B 行“不可逆成本：……fork 单向门撞 L13”。
- **原文依据**：`b-minority.md` §四.5 只说“fork 是条件项……按 L13 不做兼容 shim；fork 只在 C10 证明必要后”，并**没有**承认 fork 与 L13 冲突或 fork 是单向门；`c-seam.md` §四.5 说“B单向门撞L13”，`c-conditional.md` §二.2 说“fork 是单向门（L13/L5）”。这是 C 对 B 的批评，不是三席共识，也不是 B 自述成本。
- **影响**：在“三席都同意”的共识中放入 C 对 B 的单方指控，并在路线表把“撞 L13”算进 B 自身成本，会让 B 在程序上被预先削弱；B 明确主张 fork 只在 C10 证明必要时才发生，是否违反 L13 是待裁定的争议点。
- **修正建议**：
  1. 从 §2.1 共识删除该句；如保留，放入 §3 议程 5 的“分歧焦点”并写“C 席质疑：fork 单向门撞 L13/L5；B 席主张仅 C10 证明必要时才 fork，按 L13 不做兼容 shim（未承认违反 L13）”。
  2. §7 B 行“不可逆成本”改为 B 自述成本（seam 适配＋上游 pre-stable 漂移＋锁 0.2.2-rc.4）＋“C 席质疑：fork 单向门撞 L13（B 未承认）”。

### F3（Medium）共识事实层把 B 席清单当作三席共识/事实表确认
- **位置**：§2.2 第 3 条“DSH 有 session log、turn/step、tool pipeline、context/compaction、subagent、schedule、permission 等成熟组件”；§2.2 标题“事实层共识（含事实表确认）”。
- **原文依据**：`facts-dsh.md` 8 项中没有 `schedule`；`permission` 只在第 4 项以“仓库依据”出现（permission mode 有代码、approvalRequests 产品 runtime 未启用，不能等同审批链可用）；`c-conditional.md` §五只列“session/tools/skills/compaction”，未列 schedule/permission；A 程序陈述只说“DSH 成熟底座”泛称；`b-minority.md` §一列出 schedule/permission。
- **影响**：把 B 的组件清单升级为“三席共识＋事实表确认”，其中 schedule 无 facts-dsh 依据，permission 是仓库依据且审批未接；“成熟”也是 B/A 的评价词，不是事实表结论。
- **修正建议**：
  1. 共识只保留 facts-dsh 明确支持的项目（session log、subagent interrupt/step steer/guard timeout、permission mode 有仓库依据等），并写“schedule/其余组件见 B 席主张，待核”；
  2. permission 按 facts-dsh #4 写“permission mode 有仓库依据；approvalRequests 未接未验”，不要写成已可用的审批能力；
  3. 删去或标注“成熟”为评价性表述。

### F4（Medium）事实修正第 18/13 项超出 facts-dsh 依据
- **位置**：§6 第 18 项“B 席切面分档……C7 UI 为硬边界……不存在正式 FSM、preset 写回/GUI、活 agent 编辑”；§6 第 13 项。
- **原文依据**：`facts-dsh.md` #6 只确认“无正式 agent FSM、无 preset 写回、TeamSpec 仅视图”；#3 只确认子会话 interrupt、step 边界 steer、guard 超时策略有文档，turn 级硬取消/超时占位未见文档。facts-dsh **没有** C7 UI 硬边界、C3–C6/C8–C10 分档、waterfall 顺序、profile patch 覆盖、host 生命周期、活 agent 编辑、GUI 的核对项。C 切面席引 dsh-capability-notes 有“UI不可替root(:55-59)”，但不是 facts-dsh 的“C7 硬边界”判定；B 原文把 C7 与“不存在”分档列为自己的主张。
- **影响**：第 18 项把 B 的分档表述为“部分获支持、部分需降级”，却直接断言“C7 UI 为硬边界”，没有给 facts-dsh 依据；第 13 项只注意到“全局 run 注册表”未在 facts-dsh 单列，未同样标注 C 条件席/B 的“活 Agent 编辑/GUI”也未被 facts-dsh 覆盖。
- **修正建议**：
  1. 第 18 项改为“facts-dsh 仅确认：无正式 FSM、无 preset 写回、TeamSpec 仅视图；子会话 interrupt/step steer/guard 超时有文档；turn 级硬取消/超时占位未见文档。C7 UI、C3–C6/C8–C10 分档、waterfall/profile patch/host 生命周期、活 agent 编辑/GUI 未在 facts-dsh 核对，按 B/笔记自述标注待核，不写成事实表确认”。
  2. 第 13 项补“活 Agent 编辑/GUI/全局 run 注册表均未在 facts-dsh 单列，待核”。

### F5（Medium）C 条件席“未读两席原文”前提缺失；§4.2 省略其对 B 的整节反驳，§4 不对称
- **位置**：§1.1/§4.2（未保留 c-conditional 第 2 行“未读两席原文”）；§4.2 只有“对切面席核心反驳/对双权威质疑/对适配成本回应/改变立场证据”，没有 c-conditional §二“对 B 少数席的反驳”；§4.1 却包含 c-seam §二“对 B 少数席的反驳”；§4.1“六项议程中与条件席不同的要点”只列 3/4/5。
- **原文依据**：`c-conditional.md` 开头“未读两席原文”；§二有 3 点对 B 反驳（C 正是复用 DSH 作运行时、反对把产品事实源与门禁交给宿主；扩展点仅静态未验证、context 注入与 Read Evidence 不同层、B 写进宿主耦合 pre-stable、fork 单向门 L13/L5；省 loop 维护不等于省产品契约维护、Chorus Skill 须独立于宿主 skill 不能并入 loader）；`c-seam.md` §二有对 B 反驳；§四议程 1 含“团队所有权与证据”、议程 2 含“C 须证 DSH session log 与 run-state/evidence 无改写对账”。
- **影响**：C 条件席对他席的反驳是在“未读两席原文”前提下写的，纪要未保留该限制，读者会误以为它逐条回应了 B/C 切面席原文；§4.1 有 C 切面席对 B 的反驳而 §4.2 没有 C 条件席对 B 的反驳，呈现不对称压缩。
- **修正建议**：
  1. 在 §1.1 或 §4.2 明确“c-conditional 前提：未读两席原文；其对他席的反驳基于自述前提，不代表已核对两席原文”。
  2. §4.2 补 C 条件席对 B 的 3 点反驳要点（可压缩为 3 条，但保留“Chorus Skill 独立/不能并入 loader”“pre-stable 耦合/L13/L5”等关键点），或注明“对 B 反驳见 §3 议程 4/5 与 §7，未在 §4.2 重复”。
  3. §4.1 的“六项议程中与条件席不同的要点”改为“与条件席不同的议程要点（3/4/5）”，或补议程 1“团队所有权与证据”、议程 2“C 须证 session log 与 run-state/evidence 无改写对账”。

### F6（Low）路线表把互相质疑写成路线自身成本/退出条件
- **位置**：§7 A 行（“底座锁定＋安全债”“loop 长期维护”“exp2 回退不成立，转 B/C 用 DSH”）、B 行（“fork 单向门撞 L13”）、C 行（“控制面若持 run-state 易与 session log 双权威”）。
- **原文依据**：B 称 A“底座锁定+安全债”；C 条件席称 A 有 loop 维护成本；C 条件席的退出条件是“exp2 回退不成立，转 B/C 用 DSH”，不是 A 的退出条件；C 对 B 的 fork/L13 质疑见 F2；B 对 C 的“持 run-state 即双权威”质疑见 b-minority §二.1，而 C 条件席明确反驳“单一写入者加引用即可对账”。
- **影响**：路线表“不可逆成本/退出条件”列混入他席质疑与另一路线的条件，未逐项标“自述/他席质疑/未承认”，容易让读者误读各席立场。
- **修正建议**：把每格拆为“自述成本/条件”与“他席质疑（对方未承认）”；尤其把“exp2 回退不成立，转 B/C 用 DSH”移回 C 行，把“控制面若持 run-state 易双权威”标为“B 质疑（C 反驳：分层引用不构成双写）”。

### F7（Low）事实修正第 4 项来源合并
- **位置**：§6 第 4 项“C 条件席所引 runs.jsonl happy 2 轮、unstable 4-6 轮、5 次 timeout 后放弃属观察值”。
- **原文依据**：`c-conditional.md` §五：“runs.jsonl：happy 2 轮、unstable 4-6 轮；traces/unstable.jsonl：5 次 timeout 后放弃给数。”5 次 timeout 出自 traces/unstable.jsonl，不是 runs.jsonl。
- **修正建议**：分开写“runs.jsonl：happy 2 轮、unstable 4-6 轮；traces/unstable.jsonl：5 次 timeout 后放弃”。

## 3. 基线、推荐与遗漏检查

- **基线差异**：§1.2 已标清 5ef202a 快照 / afa7602 checkout / DSH 39163dd / DSH 9fb030ad / 安装版 0.2.2-rc.4；§9.4 保留 c-conditional 前提冲突；此项无问题。
- **隐性推荐**：没有显式推荐或替用户拍板；但 F1（A 行扩写/批评归 A）、F2（把 C 对 B 的批评放进共识与 B 成本）、F6（互相质疑写成路线成本）会形成对 A/B 的程序性不利倾斜，修正后即恢复中立。不是“偷偷推荐某路线”，而是“共识/成本归属失真”。
- **遗漏的关键分歧**：C 条件席“未读两席原文”前提（F5）；C 条件席对 B 的反驳（F5）；C 切面席议程 1“团队所有权与证据”（F5）；其余核心分歧（loop/FSM 归属、run-state 权威、session log 审计源、单→多接缝、fork/C10、成本/退出）均已在 §3/§4/§7/§8 出现。
- **新增无依据断言**：F1（A 的议程 2–6 与退出条件）、F2（fork 撞 L13 作为共识/B 成本）、F3（schedule/permission 作为共识成熟组件）、F4（C7 UI 硬边界等）、F6（路线成本归属）需按上述降级/标注；其余 20 项修正中第 1–3、5–12、14–17、19–20 项与 facts-exp2/facts-dsh 对应，依据成立。

## 4. 最终 verdict

**公平但有 issue**。

纪要不偏袒某一路线的整体结构成立：B 少数派完整、C 同源异议核心保留、基线标清、无显式推荐；但 F1/F2 是较重的立场归属/共识污染问题，F3/F4/F5 是事实修正与材料使用越界/遗漏，建议修正后再作为正式纪要定稿。
