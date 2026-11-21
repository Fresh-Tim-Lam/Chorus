# Pre-Read 拍板数据包（Runtime Decision Request payloads）

> **用途**：把 Pre-Read 当前**全部待定项**一项一条转成现有 Runtime Decision Request 可创建的 payload（`kind=choose`），供 Lead/用户逐条在 Decisions 屏拍板；每项含 A/B/C 与推荐，不替用户拍板。机读文件：[`pre-read-decision-pack.json`](pre-read-decision-pack.json)。
> **目标读者**：Lead（主持/发起）、用户（拍板）、dev-implementer（实现前确认）、metrics owner（D5 登记）。
> **关联文档**：[`pre-read-options.md`](pre-read-options.md)（状态/决策记录）、[`pre-read-protocols.md`](pre-read-protocols.md)、[`pre-read-summary-lifecycle.md`](pre-read-summary-lifecycle.md)（摘要流程）、[`pre-read-disable-request.md`](pre-read-disable-request.md)（Disable 映射）、[`src/contracts/decision/protocol.ts`](../../../src/contracts/decision/protocol.ts)（Decision 协议）。
> **状态**：数据包 v0（2026-11-21，product-architect，task-174）；**未创建 Decision、未拍板**。

## 0. 使用方式

- 共 **22 条**：阻塞实现 **13** 条，可实验/后置 **9** 条。
- 每条 payload 用 `POST /api/decisions` 创建（body 即 JSON `items[i]`）；`idempotencyKey` 固定，重复提交幂等；**不要自动 resolve**；由用户逐条 `approve/choose/reject/request_changes`。
- `kind=choose`：用户 resolve 需带 `optionId`（A/B/C）；推荐仅为素材，不是已定。
- Decision 屏按 `[Pre-Read]` 前缀识别；创建后回填 Decision id 到本文件/任务卡（后续实现）。

## 1. 总览

| # | id | 类别 | 阻塞 | 推荐 | 标题 |
|---|---|---|---|---|---|
| 1 | P2 | P · 协议语义 | **是** | A | 协议权威与注册表 |
| 2 | P4 | P · 协议语义 | 否（可后置） | A | 网络/参与方声明归属 |
| 3 | P5 | P · 协议语义 | **是** | A | 触发条件表达力（MVP 子集） |
| 4 | P6 | P · 协议语义 | 否（可后置） | A | 频率↔预算映射与覆盖权 |
| 5 | P7 | P · 协议语义 | **是** | A | 协议版本失效规则 |
| 6 | P8 | P · 协议语义 | 否（可后置） | A | 协议触发证据粒度 |
| 7 | Q2 | Q · 内容/触发 | **是** | B | 内容分层（MVP 最小集合） |
| 8 | Q3 | Q · 内容/触发 | 否（可后置） | A | 触发时机与频率（MVP 起点） |
| 9 | Q5 | Q · 内容/触发 | **是** | B | 未配置 agent 的默认行为 |
| 10 | Q6 | Q · 内容/触发 | **是** | A | 投递模式 |
| 11 | Q7 | Q · 内容/触发 | **是** | A | MVP 源类型 |
| 12 | Q8 | Q · 内容/触发 | **是** | A | Agent 自设机制 |
| 13 | S1 | S · 摘要审批 | **是** | A | 摘要关键条款粒度/维护者 |
| 14 | S2 | S · 摘要审批 | **是** | A | 摘要审批边界：owner vs user |
| 15 | S3 | S · 摘要审批 | 否（可后置） | A | 摘要失效时是否回退全文 |
| 16 | S4 | S · 摘要审批 | **是** | A | 摘要存储与保留 |
| 17 | S5 | S · 摘要审批 | 否（可后置） | A | 摘要审批 UI/API 时机 |
| 18 | D1 | D · Disable 细节 | **是** | A | Disable 审批时 config revision 变化（stale） |
| 19 | D2 | D · Disable 细节 | 否（可后置） | A | 关闭后 re-enable 权限 |
| 20 | D3 | D · Disable 细节 | 否（可后置） | A | 是否支持局部关闭（source/network） |
| 21 | D4 | D · Disable 细节 | 否（可后置） | B | Decision 是否增加 category 字段 |
| 22 | D5 | D · Disable 细节 | **是** | A | Disable 相关 4 个 metrics kind 登记 |

## 2. 条目明细

### 1. P2 协议权威与注册表

- **为什么**：当前 team/protocols.json 缺失，pre-read 引用协议没有统一权威/版本登记，易漂移。
- **阻塞实现**：是
- **选项**：
  - **A** Lead 维护 team/protocols.json，文档为 authority — 协议元数据（id/版本/owner/检查）登记在 registry；文档仍为语义权威。 代价：需 Lead 维护；协议注册与文档双处需一致性检查。
  - **B** 协议文档 front-matter 自声明 — 每个协议文档头部声明 id/version/owner，运行时读取。 代价：无统一清单；跨文档查找/审计难。
  - **C** 暂不做注册表，config 内联协议元数据 — 每个 agent 配置里写 protocol_id/version/hash/ref。 代价：重复登记、漂移风险最高；MVP 快但长期不可审计。
- **推荐**：A — 最小可审计：registry 提供单一清单，文档保持语义权威；MVP 可由 Lead 手工维护。
- **风险/影响**：high；决定协议引用/版本/漂移检查的基础；错误会导致读到错协议。；可逆：是；registry 可先最小字段，后续扩展。
- **证据**：options P2（`docs/architecture/agent/pre-read-options.md`）

### 2. P4 网络/参与方声明归属

- **为什么**：多个 agent 的通信/事件网络由谁声明（team-architect 组织模型 vs agent 自设），影响网络触发与 Reading Set。
- **阻塞实现**：否（可实验/后置）
- **选项**：
  - **A** team-architect 定义网络拓扑，product-architect 定 schema — 组织语义归团队，pre-read 只管读取/证据。 代价：跨角色协作成本；MVP 可能无多 agent 网络。
  - **B** agent 自设网络 — 每个 agent 自己声明参与哪些网络。 代价：与组织模型不一致；冲突/越权风险。
  - **C** 混合：团队默认 + agent 局部覆盖 — 团队声明默认网络，agent 可在允许范围内覆盖。 代价：规则复杂；需要明确优先级。
- **推荐**：A — 网络是组织事实，应由 team-architect 拥有；MVP 单 agent 可暂不启用网络。
- **风险/影响**：medium；P1 多 agent 网络的前置；MVP 可后置。；可逆：是；可实验后置。
- **证据**：options P4（`docs/architecture/agent/pre-read-options.md`）

### 3. P5 触发条件表达力（MVP 子集）

- **为什么**：配置需要声明“何时读哪些协议”；谓词过强不可校验，过弱覆盖不了网络/阶段条件。
- **阻塞实现**：是
- **选项**：
  - **A** MVP：event + direction + phase + role + network — 覆盖通信/事件/生命周期与网络成员；条件标签可扩展。 代价：task class/risk 需后续加；表达力有限。
  - **B** A + task class / risk — 增加任务类与风险级条件。 代价：配置/校验复杂度上升。
  - **C** 任意谓词/脚本 — 最大表达力。 代价：不可静态校验、安全/审计风险高。
- **推荐**：A — MVP 最小可校验集合；task class/risk 可 P1 加，不必一开始做任意谓词。
- **风险/影响**：high；决定 schema 与 gate 判定；直接影响强制范围。；可逆：是；可向后兼容扩展字段。
- **证据**：options P5（`docs/architecture/agent/pre-read-options.md`）

### 4. P6 频率↔预算映射与覆盖权

- **为什么**：“频率宽松可更长内容”需要把频率档映射到 bytes 预算；谁选择/覆盖影响体验与成本。
- **阻塞实现**：否（可实验/后置）
- **选项**：
  - **A** 表驱动 profile + hard cap — tight/standard/loose/extended 四档，协议声明频率提示，agent/团队选 profile。 代价：需要维护映射表；跨任务不灵活。
  - **B** 公式换算 — 按频率自动计算预算。 代价：难解释/难审计；边界情况多。
  - **C** 只由 agent 自设 bytes — 不映射频率，agent 自己决定。 代价：易超预算/不一致；无法体现“低频可长”。
- **推荐**：A — 可解释、可审计、可 P1 调整；MVP 不自动换算，避免黑箱。
- **风险/影响**：medium；影响上下文成本与内容长度；不阻塞核心 gate。；可逆：是；可实验后置。
- **证据**：protocols §4.7（`docs/architecture/agent/pre-read-protocols.md`）

### 5. P7 协议版本失效规则

- **为什么**：协议/摘要变化后旧 evidence 是否还能用，决定 stale/重读与兼容策略。
- **阻塞实现**：是
- **选项**：
  - **A** major 不兼容阻断；minor 记录但可读 — 沿用概念目录版本规则；stale 以 protocol_hash 为主。 代价：minor 语义变化可能被低估。
  - **B** 任意版本变化都强制重读 — 最安全。 代价：高频变更导致重复注入/成本。
  - **C** 仅记录，不阻断 — 最宽松。 代价：可能用旧协议交互；审计风险。
- **推荐**：A — 与现有 Protocol/Contract 版本规则一致；MVP 用 hash 兜底，避免每次 minor 都重投。
- **风险/影响**：high；决定 evidence stale 与兼容；影响正确性。；可逆：是；major 阻断不可退让。
- **证据**：protocols §6 P7（`docs/architecture/agent/pre-read-protocols.md`）

### 6. P8 协议触发证据粒度

- **为什么**：高频消息/事件若每触发一条 evidence，存储/噪声大；聚合又损失完整性。
- **阻塞实现**：否（可实验/后置）
- **选项**：
  - **A** 每次 gate attempt 一条 evidence — 完整、可逐条审计；与现有 evidence 模型一致。 代价：高频触发存储/噪声高。
  - **B** 按 session 聚合 — 降噪。 代价：单次触发不可追溯；与现有 append-only 模型冲突。
  - **C** 采样 — 折中。 代价：审计不完整；无法证明“每次必读”。
- **推荐**：A — MVP 保持逐次可证；高频成本用预算/频率策略控制，不用牺牲证据完整性。
- **风险/影响**：medium；影响存储与审计完整性；不阻塞核心语义。；可逆：是；可实验后置。
- **证据**：options P8（`docs/architecture/agent/pre-read-options.md`）

### 7. Q2 内容分层（MVP 最小集合）

- **为什么**：Q2 仍未定“五层哪些进、MVP 读什么”；直接决定 Reading Set 内容设计。
- **阻塞实现**：是
- **选项**：
  - **A** 五层全进（索引/记忆/Protocol/任务上下文/skill） — 最完整。 代价：MVP 复杂、成本高；skill 已决定不拆层。
  - **B** MVP 只 Protocol（含摘要）+ 任务上下文；索引/记忆 P1 — 与 task-171/172 结论一致，最小可用。 代价：导航/经验支持弱。
  - **C** 索引 + Protocol（两跳） — 先索引再按需读协议。 代价：两跳损耗；索引过期风险。
- **推荐**：B — MVP 最小且与已定 Protocol/摘要/skill 结论一致；索引/记忆作为 P1 增强。
- **风险/影响**：high；决定 MVP 读什么；直接影响实现范围。；可逆：是；可加层，不宜先做全。
- **证据**：protocols §4.1（`docs/architecture/agent/pre-read-protocols.md`）

### 8. Q3 触发时机与频率（MVP 起点）

- **为什么**：Q3 尚未收敛；MVP 可用机械门点起步，其他触发作为实验/后续。
- **阻塞实现**：否（可实验/后置）
- **选项**：
  - **A** MVP：claim/run_start/complete + 源/config 失效 — 运行时可控边界，最稳。 代价：消息/事件触发覆盖不足。
  - **B** A + CP/EP 门点（通信/事件前） — 覆盖协议交互。 代价：当前无消息/事件总线，MVP 无法真正拦截。
  - **C** 频率实验（每消息/每 run/混合） — 用实验决定。 代价：需预注册/样本；短期不可作为门禁。
- **推荐**：A — MVP 只承诺可执行的机械门点；CP/EP 与频率实验后置，避免无法兑现的强制。
- **风险/影响**：medium；影响 MVP 强制边界；不阻塞语义设计。；可逆：是；可实验后置。
- **证据**：gate §5（`docs/architecture/agent/pre-read-gate.md`）

### 9. Q5 未配置 agent 的默认行为

- **为什么**：P3 决定“默认必读”后，未配置 agent（无 sources）应开/关仍需明确，否则启动行为不确定。
- **阻塞实现**：是
- **选项**：
  - **A** 未配置=不启用；首次配置后默认 enabled=true — 避免无源时阻断；P3 对已配置 agent 生效。 代价：可能被解读为“默认可绕过”。
  - **B** 默认启用，由 bootstrap 注入角色默认源 — 真正“默认必读”。 代价：需角色默认源/初始化；MVP 依赖配置生成。
  - **C** 默认启用但空源 no-op — 形式上开，实际不读。 代价：名不副实；审计误导。
- **推荐**：B — 与 P3“默认必读”一致；MVP 由 bootstrap 生成最小源，避免空转。
- **风险/影响**：high；决定新 agent 是否被强制；影响启动可靠性。；可逆：是；需明确 bootstrap 默认源。
- **证据**：options D7（`docs/architecture/agent/pre-read-options.md`）

### 10. Q6 投递模式

- **为什么**：证据权威性取决于投递由运行时还是 agent 自报。
- **阻塞实现**：是
- **选项**：
  - **A** runtime_injection 权威 — 运行时投递+写证据；agent 无法伪造。 代价：需要运行时接线；agent 自主性低。
  - **B** agent_tool_read 自报 — agent 自己读并上报。 代价：弱证据、可伪造；不适合强制必读。
  - **C** 并存（运行时优先） — 按场景选择。 代价：证据语义复杂；MVP 两套成本。
- **推荐**：A — “强制必读”必须有可验证证据；自报只能 P1 作弱证据。
- **风险/影响**：high；决定 Read Evidence 可信度；核心安全语义。；可逆：是；MVP 只做 A。
- **证据**：gate §7（`docs/architecture/agent/pre-read-gate.md`）

### 11. Q7 MVP 源类型

- **为什么**：哪些 source 类型可进 Reading Set，决定 schema 与解析器。
- **阻塞实现**：是
- **选项**：
  - **A** file + intent + protocol（含摘要） — 覆盖 MVP 三类内容。 代价：需要协议摘要解析。
  - **B** A + memory（提示） — 增加记忆提示。 代价：记忆非事实，易误用；已验证不拆层。
  - **C** A + URL — 外部源。 代价：不可控/离线/安全；不建议 MVP。
- **推荐**：A — 与已定 Protocol/摘要、Intent、文件源一致；memory/URL 后置。
- **风险/影响**：high；决定 schema/解析/安全边界。；可逆：是；MVP 最小三型。
- **证据**：schema §2（`docs/architecture/agent/pre-read-schema.md`）

### 12. Q8 Agent 自设机制

- **为什么**：MVP 无人类 UI，agent 如何创建/修改配置需要定。
- **阻塞实现**：是
- **选项**：
  - **A** bootstrap/runtime API（MVP） — 运行时注入初始配置/受控 API。 代价：agent 自主性有限；需要运行时接线。
  - **B** agent 工具/API（P1） — agent 可调用工具改配置。 代价：P1 才做；需权限/审计。
  - **C** 直接写文件 — 最简单。 代价：绕过事件/锁/审计；不推荐。
- **推荐**：A — MVP 最可控、可审计；工具/API 与文件写入后置或禁用。
- **风险/影响**：high；决定配置入口与审计完整性。；可逆：是；直接写文件禁止。
- **证据**：options Q8（`docs/architecture/agent/pre-read-options.md`）

### 13. S1 摘要关键条款粒度/维护者

- **为什么**：摘要选哪些关键条款、谁维护映射，决定摘要质量与可审计性。
- **阻塞实现**：是
- **选项**：
  - **A** owner 选关键条款 + clause_refs，设数量/bytes 上限 — owner 负责语义；clause_refs 可核对。 代价：依赖 owner 判断；上限需调参。
  - **B** 自动按标题/章节生成 — 省人力。 代价：可能漏关键条款/选错；无 owner 语义。
  - **C** 自由摘要，不要求 clause_refs — 最灵活。 代价：不可核对、不可 stale 定位。
- **推荐**：A — owner 语义责任 + clause_refs 可审计；MVP 只需少量条款。
- **风险/影响**：high；摘要正确性/可追溯性；影响 gate 内容。；可逆：是；clause_refs 至少 1 条。
- **证据**：summary lifecycle（`docs/architecture/agent/pre-read-summary-lifecycle.md`）

### 14. S2 摘要审批边界：owner vs user

- **为什么**：全部 user 审批会成瓶颈；全 owner 审批可能放过用户可见/高风险变更。
- **阻塞实现**：是
- **选项**：
  - **A** owner 批普通摘要；用户可见/高风险需 user — 分层审批。 代价：需定义“高风险”判定。
  - **B** 所有摘要都需 user 审批 — 最强控制。 代价：瓶颈；用户负担大。
  - **C** owner 自批，无 user 门 — 最快。 代价：用户可见语义可能被单方改。
- **推荐**：A — 平衡：日常由 owner 负责，高风险/用户可见保留 user 拍板。
- **风险/影响**：high；审批权限/合规；影响摘要能否上线。；可逆：是；需明确高风险定义。
- **证据**：summary lifecycle §3（`docs/architecture/agent/pre-read-summary-lifecycle.md`）

### 15. S3 摘要失效时是否回退全文

- **为什么**：摘要缺失/未审批/stale 时，是 fail closed 还是投全文，影响可用性与安全。
- **阻塞实现**：否（可实验/后置）
- **选项**：
  - **A** 不回退，fail closed — 最安全、最简单。 代价：摘要没准备好时 agent 被阻塞。
  - **B** owner 显式允许且预算内时回退全文 — 可用性更好。 代价：需 owner 策略/证据；全文可能超预算。
  - **C** 总是回退全文 — 不阻塞。 代价：违背摘要策略；成本/泄漏风险。
- **推荐**：A — MVP 安全优先；摘要工件应先就绪；回退作为 P1 受控能力。
- **风险/影响**：medium；可用性 vs 安全；不阻塞摘要主流程。；可逆：是；可实验后置。
- **证据**：summary lifecycle §5（`docs/architecture/agent/pre-read-summary-lifecycle.md`）

### 16. S4 摘要存储与保留

- **为什么**：摘要工件放哪、是否可删/可重建，影响审计与 evidence 引用。
- **阻塞实现**：是
- **选项**：
  - **A** 内容寻址 .chorus/agents/pre-read/summaries/<id>/<version>.json，append-only — 不可变、可校验、与运行数据同域。 代价：需备份/保留策略；gitignored。
  - **B** 与协议文档同目录 — 人读方便。 代价：文档目录混运行数据；版本管理难。
  - **C** 数据库/对象存储 — 可扩展。 代价：MVP 过重；需额外依赖。
- **推荐**：A — MVP 无数据库、需内容寻址与不可变；引用版本不删即可审计。
- **风险/影响**：high；证据可追溯/保留；影响 schema/实现。；可逆：是；被引用版本不得删除。
- **证据**：summary lifecycle §6（`docs/architecture/agent/pre-read-summary-lifecycle.md`）

### 17. S5 摘要审批 UI/API 时机

- **为什么**：MVP 是否需要 UI/API，决定设计/实现范围。
- **阻塞实现**：否（可实验/后置）
- **选项**：
  - **A** P1 UI/API；MVP 用 CLI/受控文件 — MVP 最小；P1 再设计交互。 代价：MVP owner 体验一般。
  - **B** MVP 就做 UI/API — 体验好。 代价：增加前端/权限/审批实现，拖慢核心。
  - **C** 永不做 UI，仅 CLI — 最省。 代价：owner 规模扩大后不可用。
- **推荐**：A — 与 MVP 无人类 UI 一致；API/UI 契约先预留，P1 实现。
- **风险/影响**：medium；范围/排期；不阻塞核心 gate。；可逆：是；可实验后置。
- **证据**：summary lifecycle §8（`docs/architecture/agent/pre-read-summary-lifecycle.md`）

### 18. D1 Disable 审批时 config revision 变化（stale）

- **为什么**：申请后配置可能变化；审批时若直接关闭新配置会静默降级。
- **阻塞实现**：是
- **选项**：
  - **A** 保持开启 + 审计 stale，要求重新申请 — 安全；不静默关闭。 代价：agent 需再走一次审批。
  - **B** 仍按 approve 关闭当前配置 — 用户体验顺。 代价：可能关闭未经用户看到的配置；风险高。
  - **C** 自动拒绝并取消申请 — 简单。 代价：用户意图丢失；需重新创建。
- **推荐**：A — 审批必须对应当时的配置；变化后重新确认，避免静默降级。
- **风险/影响**：high；审批正确性/安全；Disable 核心边界。；可逆：是；MVP 保持开启+审计。
- **证据**：disable-request §5（`docs/architecture/agent/pre-read-disable-request.md`）

### 19. D2 关闭后 re-enable 权限

- **为什么**：approved disable 之后，谁可以恢复必读。
- **阻塞实现**：否（可实验/后置）
- **选项**：
  - **A** agent 可自行 re-enable（安全方向，审计） — 恢复强制性无需审批。 代价：agent 可反复开关（但关闭仍需审批）。
  - **B** 需用户再次 approve — 最严格。 代价：恢复也走审批，负担大。
  - **C** P1 仅人类可 re-enable — 最强控制。 代价：MVP 无 P1 能力。
- **推荐**：A — 开启是安全方向；关闭才需审批，避免把恢复也变成瓶颈。
- **风险/影响**：medium；自主权/审计；不阻塞关闭流程。；可逆：是；可实验后置。
- **证据**：disable-request §5（`docs/architecture/agent/pre-read-disable-request.md`）

### 20. D3 是否支持局部关闭（source/network）

- **为什么**：整 gate 关闭粒度粗；局部关闭可能更精细但复杂。
- **阻塞实现**：否（可实验/后置）
- **选项**：
  - **A** MVP 仅整 gate 关闭 — 简单、与当前 config/decision 一致。 代价：不能只关某协议。
  - **B** 按 source 关闭 — 更细。 代价：Decision 需 scope/字段；审批复杂。
  - **C** 按 network 关闭 — 适合多网络。 代价：网络模型 P1 未定。
- **推荐**：A — MVP 先做整 gate；局部关闭等网络/配置模型稳定后再做。
- **风险/影响**：medium；功能粒度；不阻塞 MVP。；可逆：是；可实验后置。
- **证据**：disable-request §5（`docs/architecture/agent/pre-read-disable-request.md`）

### 21. D4 Decision 是否增加 category 字段

- **为什么**：当前靠 title/idempotencyKey 前缀识别 pre-read 决策；是否改 Decision 协议加字段。
- **阻塞实现**：否（可实验/后置）
- **选项**：
  - **A** P1 给 Decision 增加 category 字段 — 最干净。 代价：改协议/迁移；MVP 不急。
  - **B** MVP 用 title 前缀 + idempotencyKey 约定 — 零改协议。 代价：识别依赖约定；查询过滤弱。
  - **C** 单独 pre-read endpoint — 隔离。 代价：重复 board/审批逻辑，与“复用 Decisions 屏”冲突。
- **推荐**：B — 不改现有 Decision 协议；约定足够 MVP；P1 再评估 category。
- **风险/影响**：medium；识别/查询；不阻塞审批。；可逆：是；可实验后置。
- **证据**：disable-request §3（`docs/architecture/agent/pre-read-disable-request.md`）

### 22. D5 Disable 相关 4 个 metrics kind 登记

- **为什么**：新事件 kind 必须先登记；否则实现无法合法上报申请/审批。
- **阻塞实现**：是
- **选项**：
  - **A** 登记 4 个 agent.pre_read.disable_* kind — requested/approved/rejected/re_enabled；审计细化。 代价：需 metrics owner/Lead 执行登记。
  - **B** 只复用 config_changed — 零新增。 代价：无法区分申请/审批结果；审计弱。
  - **C** 不记 metrics，仅 Decision/config journal — 最省。 代价：指标缺失；无法度量关闭流程。
- **推荐**：A — 申请/审批是重要流程，需独立指标；登记由 metrics owner 执行，不擅自写 .chorus。
- **风险/影响**：high；实现前置（未登记不能发）；影响可观测性。；可逆：是；实现前必须登记。
- **证据**：disable-request §3.6（`docs/architecture/agent/pre-read-disable-request.md`）

## 3. 阻塞 vs 可后置

**阻塞实现（必须先拍板）**：

- **P2** 协议权威与注册表
- **P5** 触发条件表达力（MVP 子集）
- **P7** 协议版本失效规则
- **Q2** 内容分层（MVP 最小集合）
- **Q5** 未配置 agent 的默认行为
- **Q6** 投递模式
- **Q7** MVP 源类型
- **Q8** Agent 自设机制
- **S1** 摘要关键条款粒度/维护者
- **S2** 摘要审批边界：owner vs user
- **S4** 摘要存储与保留
- **D1** Disable 审批时 config revision 变化（stale）
- **D5** Disable 相关 4 个 metrics kind 登记

**可实验/后置（不阻塞 MVP）**：

- **P4** 网络/参与方声明归属
- **P6** 频率↔预算映射与覆盖权
- **P8** 协议触发证据粒度
- **Q3** 触发时机与频率（MVP 起点）
- **S3** 摘要失效时是否回退全文
- **S5** 摘要审批 UI/API 时机
- **D2** 关闭后 re-enable 权限
- **D3** 是否支持局部关闭（source/network）
- **D4** Decision 是否增加 category 字段

## 4. 工作区筛选/跨区拍板（用户 task-181/182/185 批注）

用户指出拍板左栏应多一栏表示不同工作区；task-182 明确横向列出所有名字；**task-185 纠正：不是只读名单，要能看所有工作区 decisions 并在线拍板**。契约独立于本数据包 22 条 Decision，设计见 [`decision-workspace-scope.md`](decision-workspace-scope.md)。

- **P0（已定方向）**：控制面/Electron main 枚举所有已注册 workspace root，读取各自 `.chorus/decisions.jsonl`，按 `(workspaceId,id)` 包装合并给 renderer；工作区条显示所有名字 + 真实计数 + 两轴筛选；**在线 daemon 可 resolve，离线可看不可拍、提交禁用并提示**。
- **不改 DecisionRecord schema、不重写 journal、历史 22 条无需字段**：workspaceId 由控制面读取时包装（来自 `workspace.json`，缺失则目录名+inferred）；旧记录惰性归属当前 root。
- **resolve 路由**：renderer → 控制面 IPC → 所属 workspace 的 daemon `/api/decisions/:id/resolve`（user-only）；离线/未运行不写文件、不伪造成功；409/410 按原 API 透传。
- **禁止**：renderer 直接写 `.chorus/decisions.jsonl`；服务端跨 root `all` 聚合；重复 workspaceId 静默合并。
- 跨区 ID 用 `(workspaceId,id)` 限定；离线/不可读计数 `—`/degraded，不冒充 0；横向滚动不换行；“瀑布”若指 masonry 待确认。
- **仍待确认**：W5 unreadable/缓存细节、W6 样式/瀑布、QW10 P0 根列表来源、QW11 离线是否 P1 支持启动重试、QW12 可见性/权限。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0 | 首版（task-174）：22 条 Decision payload + 人读明细；13 阻塞/9 可后置 | product-architect |
| 2026-11-21 | v0.1 | task-181：新增 §4 工作区筛选契约，链接 `decision-workspace-scope.md`；数据包条目不变 | product-architect |
| 2026-11-21 | v0.2 | task-182：§4 按用户拍板修订——列出所有已注册/可见工作区名字、横向滚动不换行、不显示“当前”单项；“瀑布”待确认；P0 需最小名单 | product-architect |
| 2026-11-21 | v0.3 | task-185：§4 纠正“只读名单”——控制面枚举所有 root、读各自 decisions.jsonl、按 (workspaceId,id) 包装合并；P0 看所有工作区 + 在线拍、离线仅看；不改 schema/不重写 journal/renderer 不写 JSONL | product-architect |
