# Intent Contract 待拍板业务问题

> **用途**：把用户尚未拍板的业务问题集中登记，给出**方案选项 + 推荐 + 影响**，供用户一次拍板；未拍板前按“推荐默认 + 不阻塞当前交付”执行。**本文件不替用户拍板。**
> **目标读者**：用户（拍板）、Lead（门禁/升级）、product-architect（维护）、design-lead（UI 选项影响）、dev-implementer（实现前确认）。
> **关联文档**：[`README.md`](README.md)、[`domain-model.md`](domain-model.md)、[`event-schema-and-state-machine.md`](event-schema-and-state-machine.md)、[`permissions-audit-storage.md`](permissions-audit-storage.md)；上游 v1.3 §10.2（同 7 问）、v1.3 §10.1（已拍板 13 项）。
> **状态**：待用户拍板（2026-11-20，product-architect，task-142；**task-143 更新：Q8 已拍板**，其余 Q1–Q7、Q9–Q13 仍待拍板）；标记 `[待拍板]` 的项在用户回答前不得作为已定规则写进实现验收。

## 0. 使用方式

- `[已拍板]`：用户已决定（来自 v1.3 §10.1 / 会话 / 本文件 Q8，2026-11-20），实现必须遵守，不得重开。
- `[待拍板]`：本文件 Q1–Q7 为用户此前留下的 7 个业务问题；Q9–Q13 是本次业务建模新发现、需要用户确认或否决；**Q8 已拍板（2026-11-20）**。
- 每项包含：**选项**（A/B/C…）、**推荐**（product-architect 的推荐，不是拍板）、**影响**（谁受影响、可逆性）。
- 未拍板时：按推荐默认实现或保持现状；不因为未拍板而停止 DSH 过渡期的会话确认流程。
- 拍板后：product-architect 更新本文件并把结论写进对应规范文件；Lead 在 `todo/decisions.md` 登记 D-xxx。

## 1. 已拍板约束（不得重开）

来自 v1.3 §10.1（用户已决定，继续有效；只列与业务语义相关项）：

| # | 决定 |
|---|---|
| P1 | 门禁范围：UI/交互/状态/空间/验收相关必须有 confirmed Intent Contract；纯文案/样式微调轻量记录、不阻断 |
| P2 | 多状态/空间/分屏/响应式/时序设计必须有可点击 HTML prototype |
| P3 | 确认形式：DSH 过渡=会话确认+版本/hash+原话；Chorus 目标=专门前端 Intent Confirm UI |
| P4 | MVP 用户动作只有“确认”“评论”两个顶栏按钮；不做逐项勾选 |
| P5 | **仅用户本人可确认**；Agent 只能 draft/评论，不能代签 |
| P6 | append-only + 版本/hash；整版原子确认；语义变更→回 draft+新版本+重确认 |
| P7 | 入口在最左 Activity 栏；打开不覆盖主区（抽屉/浮层） |
| P8 | 用户可“完全拒绝”；拒绝是评论 composer 内显式选项，不新增第三个顶栏按钮 |
| P9 | 契约回 draft 必须由 append-only **用户交互事件**驱动；不得经 Agent/Lead 手改状态 |
| P10 | **append-only 事件日志是事实源**；状态/评论可见性/badge 由 projection 派生；不靠 Lead/成员记忆/聊天记录 |
| P11 | 评论治理分层：审计历史不可改/不硬删；resolved/retracted 用新事件；UI 默认隐藏 resolved、retracted 占位 |

> 注：v1.3 还有“Owner=design-lead（UI/状态契约）”等决定；其中“UI/状态契约 owner=design-lead”与本次角色纠正冲突——**UI 呈现仍归 design-lead，业务语义归 product-architect**，用户本次已明确纠正。

### 1.1 本次业务域新增已拍板（task-143）

| # | 决定 | 结论/落地 |
|---|---|---|
| P12 | **用户身份信任模型** | **P0 = A**：daemon 只监听 loopback，`actor=user` 为协议约定；**明确标注“非安全权限”**，不阻塞 MVP。**P1 = B**：Electron 主进程 IPC/一次性 token，daemon 只接受用户通道的 `actor=user` 写请求；token 不落日志/不进导出；负例验收见 [`permissions-audit-storage.md`](permissions-audit-storage.md) §1.1。P2 才做 OS 账户/多用户隔离。 |

> 该决定只改变“user 声明是否受信”，不改变业务权限矩阵：P0/P1 都只有用户能 confirm/reject，Agent/owner 只能 submit/comment。

## 2. 待用户拍板（7 项，来自 v1.3 §10.2）

### Q1 [待拍板] “完全拒绝”的入口形态

- **问题**：用户拒绝时，拒绝动作放在哪里、如何与普通评论区分？
- **选项**：
  - A. 评论 composer 内显式 checkbox/segmented：“完全拒绝（退回 draft）”；提交时带理由 → 产生 `review.rejected`（**v1.3 推荐**）
  - B. 评论输入特定标记（如以“拒绝：”开头）→ 产生 `review.rejected`（易误触、难校验）
  - C. 独立二级操作（面板内“更多 → 拒绝”），顶栏仍只有确认/评论
- **推荐**：**A**。顶栏不新增按钮，符合 P4；显式勾选避免“评论被误当拒绝”；拒绝理由必填。
- **影响**：UI 需要 composer 状态；业务上拒绝=终局该版本，影响 owner 返工路径。可逆：UI 调整成本低，但若选 B 会引入文本解析歧义。

### Q2 [待拍板] resolve / retract 权限

- **问题**：谁可以把评论标记“已解决”、谁可以撤回评论？
- **选项**：
  - A. **user 可 resolve/retract 任意；Agent 只能 retract 自己的；owner 只能 resolve、不能删他人**（v1.3 推荐）
  - B. 只有作者能 resolve/retract 自己的；user 除外可处理所有
  - C. 只有 user 能治理，Agent 完全不能 resolve/retract
- **推荐**：**A**。既让 owner 清理讨论噪音，又避免 owner 删除他人异议。
- **影响**：评论可见层与审计（retract 不删审计）；若选 C，owner 无法标记已答复，评论流转慢。可逆：规则调整需迁移（历史事件不重写，按新规则投影）。

### Q3 [待拍板] 可见性默认

- **问题**：resolved/retracted 评论默认隐藏、折叠还是置灰？是否提供“显示已解决/已撤回”审计视图？审计视图对谁开放？
- **选项**：
  - A. open 默认显示；resolved 默认隐藏可筛选；retracted 显示“已撤回”占位；审计视图可看全部，**权限：user+owner**（v1.3 推荐）
  - B. resolved 默认折叠（可展开）、retracted 占位；审计视图对任意 agent 开放
  - C. resolved/retracted 都完全隐藏，审计视图仅 user
- **推荐**：**A**。既不污染当前讨论，也保留可追溯；审计视图不向普通 agent 开放，避免已撤回内容重新进入上下文。
- **影响**：UI 筛选/权限；信息可见性直接影响 Agent 上下文污染风险。可逆：投影重算即可，事件不变。

### Q4 [待拍板] 硬删除 / 合规

- **问题**：是否永远不物理删除评论/事件？若隐私或合规要求删除，接受什么方案？
- **选项**：
  - A. **不物理删除**；合规场景用 `comment.redacted` tombstone（保留 reason + content_hash，正文替换为 `[redacted]`）（v1.3 推荐）
  - B. 允许 user 触发真正擦除（物理删除事件行）→ 审计链断裂、hash/重放失效
  - C. P2 采用每条评论独立密钥的加密擦除（crypto-erasure）：销毁密钥，hash/审计保留，正文不可恢复
- **推荐**：**A 为 MVP；C 作为 P2 合规升级方向**。B 破坏“append-only 是唯一事实源”，不推荐。
- **影响**：A 低成本、审计完整；若未来有法定删除义务，C 需设计密钥生命周期与迁移。可逆：A→C 可增量（旧评论不迁移）。

### Q5 [待拍板] 事件存储 / 保留 / 导出

- **问题**：append-only 事件存哪、保留多久、P0/P1 如何分层、是否要导出/重放工具？
- **选项**：
  - A. **P0 本地 `.chorus/intent/events.jsonl` + 内容 blob + projection 可重放；保留永久；P1 加导出/manifest 与重放校验；不自动过期**（product-architect 推荐，与现有 `.chorus` 机制一致）
  - B. P0 就进任务板/Design Lab 存储（依赖未建能力，MVP 阻塞）
  - C. P0 引入数据库/服务（过度设计，跨工作区/迁移成本高）
- **推荐**：**A**。与 `decisions.jsonl`/`board.jsonl` 同构；零新依赖；导出=JSONL+manifest；重放作为验收工具。
- **影响**：A 体量小可永久保留；若用户要求“可分享/可迁移”则 P1 导出必须做。可逆：存储后端可替换，事件语义不变。

### Q6 [待拍板] badge / 状态细节

- **问题**：拒绝/确认后 badge 何时消失？多契约时 badge 显示计数还是点？
- **选项**：
  - A. **确认/拒绝后当前版本 badge 消失，直到 owner 提交新 revision；多契约显示计数**（v1.3 推荐）
  - B. badge 一直显示直到契约 superseded（会让已确认契约长期占 badge）
  - C. 多契约只显示一个点，不显示计数（看不到待办量）
- **推荐**：**A**。badge=待用户确认契约数（projection 计数，不落库）；点开列表可定位。
- **影响**：badge 是 projection 字段，UI 归 design-lead；若选 B 会造成“确认后仍有红点”的困惑。可逆：投影字段变化，事件不变。

### Q7 [待拍板] MVP → 目标形态升级阈值

- **问题**：什么时候加 diff 展开、逐项 review、blocked、提醒、历史版本等能力？
- **选项**：
  - A. **先验证“确认/评论/拒绝/治理”闭环；出现真实需求再加，不提前堆控件**（v1.3 推荐）；建议门槛：≥10 个真实契约或连续 2 周 ≥5 次确认后才评估
  - B. MVP 直接做 diff/逐项/blocked（范围膨胀，延迟上线）
  - C. 永不扩展（会限制产品演进）
- **推荐**：**A**，并给出可观测触发条件：① 用户要求逐项确认 ≥3 次；② 因“整版确认”导致返工 ≥2 次；③ confirm 平均等待 > SLA（如 24h）；④ 真实契约数 ≥10。满足任一→评估对应能力。
- **影响**：影响排期与 UI 复杂度；过早扩展会分散“确认闭环”验证。可逆：能力增量开发。

## 3. 本次业务建模新发现（Q8 已拍板；Q9–Q13 待用户确认或否决）

### Q8 [已拍板 2026-11-20] 用户身份的信任模型（重要）

- **问题**：“仅用户可确认”在 P0 只是协议约定（loopback 无认证，本机任意进程可声称 user）。要不要在 MVP 就绑定用户通道？
- **选项（保留供审计）**：
  - A. 沿用 D-069 现状：loopback + actor 协议约定；对外如实标注“非安全权限”（**最快，MVP 可用**）
  - B. **Chorus UI 专用通道**：daemon 只接受来自 Electron 主进程 IPC/一次性 token 的 `actor=user` 写请求；agent/API 调用只能发 agent 事件
  - C. OS 账户/多用户隔离（P2，重）
- **拍板结论（用户，2026-11-20，task-143）**：**P0 采纳 A，P1 采纳 B**。即：MVP 先用 loopback + actor 协议，但必须**明确标注“非安全权限”**；P1 再升级 Electron IPC/一次性 token 绑定用户通道。C 留 P2。
- **落地要求**：
  1. P0 限制声明必须出现在规范/UI 帮助/交付报告：无认证、loopback 可被本机进程伪造、审计只能证明“事件 actor 字符串”不能证明真实人类点击、不得写成“已实现身份权限/安全确认”。
  2. P1 升级条件：Intent Confirm UI 接线（I3）之前或同时、首次对外宣称“仅用户确认”之前必须完成；机制/负例验收/回退见 [`permissions-audit-storage.md`](permissions-audit-storage.md) §1.1。
  3. 权限矩阵不因 A→B 改变：P0/P1 都只有 user 能 confirm/reject；Agent/owner 只能 submit/comment；UI 隐藏不算权限，API/reducer 必须拒绝。
- **影响**：P0 交付不被认证机制阻塞；B 需要 daemon 启动生成会话 token 且只注入渲染进程（不落日志/导出），否则“用户确认”可被本机任意进程伪造。可逆性：token 机制可后加，但**未完成 B 前对外宣称“仅用户确认”存在信誉风险**——P0 必须带限制声明。

### Q9 [待拍板] 未决歧义是否阻断确认

- **问题**：契约里仍有“歧义待拍板”时，用户能否确认整版？
- **选项**：
  - A. **不能确认；submit 前 owner 必须把歧义标为 decided（记录拍板来源）**（本目录当前采用）
  - B. 可以确认，确认时强制勾选“接受推荐默认”；投影记录 accepted_defaults
  - C. 完全不阻断（把未决问题留给实现阶段）——与 v1.1 “未决不能进 confirmed”冲突
- **推荐**：**A 为 MVP**；B 作为 P1 的“带着已知默认确认”增强（需 UI 增加逐项，与 P4 冲突，故不进 MVP）。
- **影响**：A 会让 owner 多一轮沟通，但避免“确认了但没定”的假确认；B 用户体验好但增加 UI/审计复杂度。可逆：A→B 可增量（新增事件字段）。

### Q10 [待拍板] 契约生命周期的“结束”语义

- **问题**：契约被替代/长期无进展/owner 离开时如何结束？是否需要 `superseded` 契约级状态、自动过期？
- **选项**：
  - A. **MVP 不做自动结束**；契约级 `superseded` 仅 P1 支持（由新契约声明替代，用户确认）；无自动过期
  - B. MVP 加 TTL 自动过期（system 事件），到期标记 superseded/expired
  - C. 永不结束（历史契约永久保留，状态停在最后）
- **推荐**：**A**。MVP 契约数量少，手动管理足够；自动过期会制造“未确认就消失”的风险，且需要用户拍板 SLA。
- **影响**：A 需要 Lead/owner 在任务收口时手动 supersede（P1）；B 需要新的 system 事件与用户提醒策略。可逆：A→B 增量。

### Q11 [待拍板] 评论线程 / 回复

- **问题**：评论是扁平流还是支持回复线程？
- **选项**：
  - A. **MVP 扁平流，保留 `reply_to` 字段（不实现 UI 嵌套）**（推荐）
  - B. MVP 就做两层线程
  - C. 永远扁平
- **推荐**：**A**。MVP 评论量小；线程 UI 归 design-lead，业务字段先预留，避免后续迁移事件 schema。
- **影响**：A 低成本；B 增加 UI/投影复杂度；`reply_to` 不影响审计。

### Q12 [待拍板] 多契约 / 多工作区的 badge 与排序

- **问题**：多个契约同时待确认时，badge/列表如何排序？多工作区是否合并？
- **选项**：
  - A. **单工作区、按最早提交时间排序；多工作区各自独立 badge，不合并**（推荐）
  - B. 跨工作区合并计数（需要聚合服务，P2）
  - C. 只显示最近一个（会漏待办）
- **推荐**：**A**。与 `.chorus` 工作区作用域一致；跨工作区聚合属 P2。
- **影响**：A 实现简单；若用户日常多工作区切换，可能漏看其他工作区待确认（P1 可加托盘提示）。

### Q13 [待拍板] 契约内容载体（结构化 JSON vs Markdown）

- **问题**：Chorus 内用户确认的契约正文，是 Markdown 文件还是结构化字段？
- **选项**：
  - A. **结构化 JSON 为规范内容（hash 覆盖语义字段），Markdown 为渲染视图/导出**（本目录推荐；便于 UI 分区展示与机器校验）
  - B. Markdown 为规范内容（人写方便，但 UI 需解析、字段校验脆弱）
  - C. 两套并存各自为准（双事实源，禁止）
- **推荐**：**A**；DSH 过渡期 Markdown 契约由 owner 转写导入（P1 importer），保证一个契约一个 hash。
- **影响**：A 让 UI/门禁/校验更稳，但 owner 需要用结构化模板起草；B 迁移成本低但长期脆弱。可逆性：A 一旦实现，改回 B 成本高（事件 hash 已固化），**建议尽早拍板**。

## 4. product-architect 已采用的内部默认（用户可随时否决）

以下不阻塞交付、无需用户逐项拍板；列出以便审计与否决：

| # | 默认 | 理由 |
|---|---|---|
| D1 | 两层模型（Contract 容器 + Revision 版本）；确认/拒绝绑定 revision_id+hash | 历史确认不可被新版本抹掉 |
| D2 | `blocked` 不是状态，是“存在 pending 歧义”的投影标记 | v1.3 事件表已无 blocked 事件 |
| D3 | `superseded`（revision 级）由“更新版本 confirmed”派生，不设手工 supersede 事件 | 用户拍板 P9：状态不得经 Agent 手改 |
| D4 | 新增 `revision.withdrawn` 事件（owner 在审核中撤回） | 闭合状态机；不新增用户按钮 |
| D5 | 拒绝理由必填；`client_nonce` 对用户决策事件必填 | 可执行反馈 + 双击/重试幂等 |
| D6 | 评论扁平流、正文不可编辑、MVP 不硬删 | v1.3 + 审计完整性 |
| D7 | 用户可见契约状态只有 4 个；rejected/withdrawn 是内部终局标记 | 词汇唯一，避免 UI 多状态 |
| D8 | P0 存储本地 `.chorus/intent/`；事件永久保留；不自动过期 | 与现有机制同构、审计优先 |

## 5. 拍板后的落地

1. product-architect 在本文件标注 `[已拍板]` 并写结论；
2. 同步更新 [`event-schema-and-state-machine.md`](event-schema-and-state-machine.md) / [`permissions-audit-storage.md`](permissions-audit-storage.md) 对应规则；
3. Lead 在 `todo/decisions.md` 登记 D-xxx（含用户原话指针到 chronicle）；
4. 实现任务以更新后的规范为验收依据；未拍板项不得写成“已实现”。

> 已执行：**Q8（task-143）** 已按第 1–2 步落地（本文件 Q8 + [`permissions-audit-storage.md`](permissions-audit-storage.md) §1.1/§2/§9/§10）；`D-xxx` 决策登记与 chronicle 用户原话由 Lead/todo-curator 完成（本业务域不写 `todo/`）。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-20 | v0 | 首版（task-142）：登记 v1.3 §10.2 的 7 个待拍板项 + 6 个业务建模新发现；明确已拍板 13 项约束与 8 条内部默认 | product-architect |
| 2026-11-20 | v0.1 | task-143：Q8 用户身份信任模型拍板（P0=A loopback+actor 协议/非安全权限；P1=B Electron IPC/一次性 token；C 留 P2）；新增 P12 已拍板表、落地要求与限制声明；其余项状态不变 | product-architect |
