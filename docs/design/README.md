# docs/design/ — 设计文档与决策记录（ADR）

> **用途**：存放设计决策记录（ADR）与重构方案；一个决策一篇，状态显式（提议 / 采纳 / 废弃）。
> **目标读者**：架构负责人、模块 owner、需要理解决策背景的 Agent。
> **关联文档**：[`../README.md`](../README.md)（docs 总索引）、[`../../todo/decisions.md`](../../todo/decisions.md)（决策索引，ADR 的轻量登记处）。

## 文档

| 文档 | 用途 | 状态 |
|---|---|---|
| [`0001-positioning-and-modules.md`](0001-positioning-and-modules.md) | 项目定位、单包模块划分、L0/L1 分层与默认机制状态 | 提议（待架构评审） |
| [`0002-output-form-spike-first.md`](0002-output-form-spike-first.md) | 产出形态：先做能力 spike（D），自用优先；A/B/C 待证据 | 采纳（2026-11-16） |
| [`0003-capability-spike.md`](0003-capability-spike.md) | 能力 spike 方案：must-have 清单、测试矩阵、判定规则 | 已被 0004/0005 取代（插件对照保留） |
| [`0004-cluster-native-orchestrator.md`](0004-cluster-native-orchestrator.md) | ADR：集群原生 orchestrator + DSH SDK 作为个体 agent runtime（C'） | 采纳（2026-11-16），N0 通过 |
| [`0005-sdk-worker-spike.md`](0005-sdk-worker-spike.md) | N0 spike：验证 DSH SDK 多 session worker 是否成立 | 已完成（2026-11-16 通过） |
| [`0006-bootstrap-development.md`](0006-bootstrap-development.md) | ADR：自举开发与元团队（B0 种子 → B1 狗粮 → B2 自迭代 → B3 产品化） | 采纳（2026-11-17，DSH 过渡团队执行 B0） |
| [`0007-leader-capabilities.md`](0007-leader-capabilities.md) | Leader 组织能力矩阵与 DSH→Chorus 搬家检查表 | 检查用（待确认） |
| [`0008-covenant-development-loop.md`](0008-covenant-development-loop.md) | Covenant 驱动开发：架构/组织/流程契约与变更门禁 | 提议（待确认） |
| [`0009-collective-judgment-and-memory-hygiene.md`](0009-collective-judgment-and-memory-hygiene.md) | 集体判断（防多声音淹没少数）与记忆卫生（白熊效应/彻底删除/trash janitor） | 提议（待确认） |
| [`0010-mvp-shell-and-resident-workspace.md`](0010-mvp-shell-and-resident-workspace.md) | MVP 桌面壳路线、常驻工作区、团队迁移与 Chorus 品牌替换 | 提议（待确认） |
| [`0011-icon-concepts.md`](0011-icon-concepts.md) | Chorus 图标 4 版概念、色彩、生图提示词与选择建议 | **撤回（Lead 临时草图；正式由 `brand/` 设计小组产出）** |
| [`0012-self-iteration-and-daemon-lifetime.md`](0012-self-iteration-and-daemon-lifetime.md) | 自举迭代时壳/daemon/Agent 生命周期：UI 可死、团队不死，drain/resume/双实例 | 提议（S3-3b 实现） |
| [`0013-agent-skill-and-worklog.md`](0013-agent-skill-and-worklog.md) | 单 agent skill 沉淀（生命周期/晋升/TTL）与逐任务/日/周日志机制；服务派单与经验积累 | 提议（待确认，P0–P3） |
| [`0014-software-engineering-knowledge-team.md`](0014-software-engineering-knowledge-team.md) | 软件工程知识团队：真实事例分析、方法研讨、案例库/编码手册，服务基准/实验/指标基础设施 | 提议（待确认，P0–P3） |
| [`0015-module-ownership-and-index.md`](0015-module-ownership-and-index.md) | 模块 owner、文件粒度守卫与索引边界；AOCI 未绑定 Chorus 的事实与接入前置条件 | 生效（2026-11-19） |
| [`0016-architecture-visualization-in-chorus.md`](0016-architecture-visualization-in-chorus.md) | 团队架构可视化：组织/角色/写域/任务归属投影；Covenant L0/L1/L2 魔改边界与生成数据管道 | 提议（待确认，P0–P2） |
| [`0017-aoci-chorus-bootstrap.md`](0017-aoci-chorus-bootstrap.md) | AOCI 给 Chorus 配独立实例：`aoci-chorus` MCP、scope/baseline/首索引、owner 与不污染现有实例 | 提议（待确认，D43–D44） |
| [`0018-fast-slow-leadership-and-requirement-triage.md`](0018-fast-slow-leadership-and-requirement-triage.md) | 快/慢 leader、抄录/留痕通道、需求分析与场景分类：单 Lead 瓶颈拆解、消息通道与防失真、场景决策表、文档体系与实现路径 | 提议（待确认，Q1–Q8；P0 文档/手动流程） |
| [`0019-human-facing-communication-skill.md`](0019-human-facing-communication-skill.md) | 快 leader 的人-agent 沟通规范与“人话翻译”skill：唯一人面通道、R1–R10 规则、skill 卡、5 组 before/after、与 0018/chronicle/overview 接口 | 提议（待确认，P0 人工模板） |
| [`0020-layered-memory-and-slow-leader-guidance.md`](0020-layered-memory-and-slow-leader-guidance.md) | 多层记忆兜底（L1–L4）+ 快 leader 指针记忆 + 慢 leader 只给指引协议；回答“是否冗余/是否多跳” | 提议（待确认，P0 人工） |
| [`0021-dialectical-review-and-feedback.md`](0021-dialectical-review-and-feedback.md) | 辩证兜底（上游—下游—用户三层挑战）：正题—反题—合题、下游直连快 leader、升级/直面用户边界、手工参与语义、用户反馈 5 句格式；4 个真实案例 | 提议（待确认，P0 人工+案例） |
| [`0022-tasks-panel-design-review.md`](0022-tasks-panel-design-review.md) | Tasks 面板设计评审门禁：未过 design-lead / visual-designer 不得重新暴露 tab | 待评审（入口已撤回） |
| [`0023-agent-runtime-status.md`](0023-agent-runtime-status.md) | Agent 状态点显示真实 runtime 状态；数据源、降级与视觉语义 | 用户需求已登记，待设计审阅 |
| [`0024-agent-session-detail.md`](0024-agent-session-detail.md) | Agent Session 一屏一命令、历史归档与可证过程展示 | 用户需求已登记，待设计审阅 |
| [`0025-agent-result-layer.md`](0025-agent-result-layer.md) | D-210 结果消息上提到内容窗格层 | 设计草案已产出，待实现 |
| [`0026-agent-workflow-tab.md`](0026-agent-workflow-tab.md) | D-211 Agent 工作流/状态机页签与 Covenant 只读交互原型 | 设计草案已产出，待拍板 |
| [`0027-agent-tools-display.md`](0027-agent-tools-display.md) | D-213 Agent tools 优先展示、协议架构后置 | 设计草案已产出，待拍板 |
| [`0028-agent-detail-edges-semantics.md`](0028-agent-detail-edges-semantics.md) | D-212 入边/出边当前是声明式示意数据的澄清 | 设计澄清已产出，待拍板 |
| [`0029-tool-registry.md`](0029-tool-registry.md) | D-221/D-222 独立工具注册表与角色工具绑定 | 提议，待用户拍板 |
| [`0030-popover-covenant-style.md`](0030-popover-covenant-style.md) | D-239/D-241/D-242/D-245 悬浮窗视觉、交互与口径修订 | 现行设计 |
| [`0031-popover-multiwindow.md`](0031-popover-multiwindow.md) | D-247 最多 10 个悬浮窗管理器设计 | 设计草案，待评审 |
| [`0032-tool-registry-architecture-group.md`](0032-tool-registry-architecture-group.md) | `architecture` 粗组与 `editagent`：注册表升 `chorus/tool-registry/v3`（非 v2 内增补）、action 级风险、R1 门禁；单工具 vs 拆两工具待用户拍板 | 提案，待用户拍板（Q-A） |
| [`brand/README.md`](brand/README.md) | 品牌与视觉设计小组：职责、边界、产出与验收 | 生效（设计小组） |

## ADR 规则

- 编号 `NNNN-kebab-title.md`，一位数补零；
- 必含：状态 / 日期 / 背景 / 决策 / 后果（正负）/ 替代方案 / 开放问题 / 关联；
- 采纳后不可改写内容，只能新增 ADR 取代；被取代的 ADR 更新状态并链接新 ADR；
- 与 `todo/decisions.md` 的关系：ADR 是详细论证，决策索引是一行登记；两者互链，不重复事实。
