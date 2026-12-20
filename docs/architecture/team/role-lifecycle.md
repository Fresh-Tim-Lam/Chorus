# 角色生命周期与自适应招募（流程草案）

> **用途**：规定开发团队出现能力缺口时如何记录、提案、四路审查、由用户拍板、试用、转正或退役/合并；保证「新建 Agent」只发生在用户明确同意之后。
> **目标读者**：用户、Lead、team-architect、领域 owner、dev-reviewer、todo-curator、全体成员。
> **关联**：[`README.md`](README.md)、[`operating-model.md`](operating-model.md)、[`contract-owners.md`](contract-owners.md)、[`../../conventions/review-protocol.md`](../../conventions/review-protocol.md)、[`../../../team/roles/README.md`](../../../team/roles/README.md)、[`../../../team/module-owners.md`](../../../team/module-owners.md)、[`../../../AGENTS.md`](../../../AGENTS.md)（不变量 L1/L3/L5/L9/L10）、[`../../../todo/plan.md`](../../../todo/plan.md)。
> **状态**：流程草案 v0（2026-12-21，team-architect）——待用户/执行 owner 裁决；不建 Agent、不改 roster、不改代码。

## 0. 草案核验到的现状（硬约束）

- 团队是固定 12 人 roster（`team/roles/manifest.json`、`docs/migration/chorus-dev-2026-11-24/roster.json`，D-182/D-183 生效）；没有试用、退役、合并状态机。
- 新建 Agent 不可逆，平台无删除/停用 API；已退役的 `frontend-tester` 仍留下 [`team/memory/frontend-tester.md`](../../../team/memory/frontend-tester.md)。宿主当前只有 Team Lead 能调 `spawn_teammate`：team-architect 提需求、Lead 代 spawn 是过渡。
- `team/roles/manifest.json` 只有 `roles` 映射，没有 `status` 字段；`scripts/check-role-contracts.mjs` 硬编码 12 个角色名，新增/删除角色目前不会自动全量校验。
- `todo/cognition-gaps.md` 在起草时**不存在**；todo 地图（先后顺序图）也尚未落盘（用户要求见 `todo/requests.md` 2026-12-11，由 todo agent 维护）。本流程把它们列为**待建载体**；建成前缺口先记 `todo/plan.md` 的 Backlog/开放问题，并由 todo-curator 标注「待迁移台账」。
- `.chorus/workspace.json` 的 `developmentTeam` 目前仍为 8 人，`taskTeams.chorus-dev.members` 为 12 人；role 变更必须写明改哪一处，避免继续漂移。

## 1. 触发条件

缺口先有证据再提案。满足任一条即登记为候选缺口：

| 编号 | 触发 | 可判定信号（同一能力族、证据可指到任务板/派发日志） |
|---|---|---|
| G1 | 连续多次没有角色能接 | 30 天内 ≥2 次同类任务：无 owner 认领、被现有 owner 拒接，或只能由临时外借/执行 owner 兜底 |
| G2 | 某角色长期过载 | 连续 2 个审计窗口（每窗口 10 个任务）同时满足：在飞任务持续 ≥ 上限、等待队列 ≥3、期间无空档 |
| G3 | 角色冲突 | 30 天内 ≥2 次写域/契约 owner 并发冲突，或出现必须「自己实现自己评审」而无法独立分离 |
| G4 | 一次性专项反复出现 | 60 天内同一类专项 ≥2 次以临时任务/借调完成，且有证据表明还会再来（≥3 次） |

**先排除非编制解**（排除不了才进入提案）：现有角色 borrow/借调、拆小任务、补模板或检查项、调整任务路由、暂缓该能力。单次专项不触发招募。

## 2. 提案模板

提案落任务板 + 一份提案记录（任务卡或 `team/dispatch-log.jsonl` 的 `owner-verdict`；台账建成后链到台账 id）。必填字段：

```text
提案人 / 日期 / 关联缺口 id（G1–G4 与证据路径）
1. 缺什么能力：一句话（动词 + 对象 + 交付物）
2. 为什么现有角色不行：逐个列相关角色/片区及拒绝理由；已尝试的借调/拆任务/补规范结论
3. 和谁重叠：角色、职责、写域、契约 owner 的交集；能否改为合并进现有角色
4. 写域怎么切：新增/切分/借用的路径前缀；对应 module-owners 片区与文件夹 README 责任
5. 接口和交付物：输入/输出、产物路径、验收命令、上下游 owner
6. 预计工作量：任务数/窗口数、占团队任务比例、单任务上下文规模（不写日历工期）
7. 试用期：1 个里程碑或 2 周，以先到者为准；基线证据
8. 成功标准：2–3 条可判定标准（命令/产物/证据路径）；失败条件
9. 退出或合并条件：不达标时停止派活、标退役，或并回哪个角色；残余交接清单
10. 决策请求：选项 A/B/C + 推荐 + 影响；是否涉及新增 Agent/编制/写域永久变更
```

## 3. 审查分工（四路，结论齐了才进决策）

| 审查方 | 审什么 | 产出 | 不能做什么 |
|---|---|---|---|
| 领域 owner（相关片区/契约 owner） | 技术必要性：能力是否真缺；现有人能否通过 borrow/拆任务/补规范解决 | 必要性 verdict + 替代方案评估 | 不定编制、不改写域 |
| team-architect（架构师） | 边界与写域：是否与现有角色/片区重叠、写域怎么切、是否触发 L12/权威文件变更、是否可合并 | 边界意见 + 写域切分 + 需改文件清单 | 不替领域 owner 判技术必要性 |
| dev-reviewer（评审官） | 重复角色：与现有角色职责/写域/交付物重复度；审查独立性（不能由提案人自评） | 重复度 verdict，落 `.chorus/reviews/` | 不设计新角色 |
| todo-curator（需求管理员） | 记录：把缺口与提案记入 todo 地图（依赖/先后关系）和认知差台账，链到用户原话与决策 | 台账 id + todo 地图条目 | 不做必要性裁决 |

- 审查可并行；任一方 `block` 则不进入用户决策，退回提案或改走「不新增角色」方案。
- 意见不一致：提案人回应一轮；仍不一致时，执行 owner 在给用户的决策包里并列正反意见，不擅自裁决新增 Agent。
- 审查结论与用户裁决由 todo-curator 记入 `todo/decisions.md`（D 编号）；无落盘 = 未发生（L10）。

## 4. 决策边界

| 事项 | 谁能定 | 记录 |
|---|---|---|
| 登记缺口、起草提案、四路审查 | 任何成员 / 提案人 + 上述审查方 | 任务卡 + 台账 |
| 不新增角色的处置：借调 borrow、拆任务、补模板/检查、任务路由调整、既有写域内临时专项 | 团队技术决策（执行 owner 建任务并声明 `write_scopes`） | 任务卡 + 派发日志 |
| 试用期内派活、取证、停止派活 | 执行 owner（停止派活是安全动作，可先执行后报备） | 派发日志 `owner-verdict` |
| **新建 Agent / 新角色 / 增加编制** | **用户明确同意**；未同意不得 spawn、不得在 roster 加角色 | 用户授权 + `todo/decisions.md` + 派发 `spawn`/`owner-spawn`（宿主限定由 Lead 代 spawn） |
| 角色合并、永久退役并改 roster | 用户拍板（停止派活可先由执行 owner 做） | 同上 + 退役记录 |
| 写域永久重划 / module-owners carve-out / 改 `AGENTS.md` | 用户拍板；`AGENTS.md` 仅人能写 | 决策索引 + 文件 diff |
| 平台/schema/版本等不可逆或人为权限项 | 用户（L4/L5） | 决策索引 + 回滚方案 |

执行 owner 不得替用户拍板，只能给选项、推荐与影响；「还没拍板」一律按「不招」处理。

## 5. 试用与退出

**试用启动**（用户同意后）：登记角色规范/写域/首任务卡；首任务只做 bounded slice、不并行；写域以提案批准的范围为限。

**试用期**：1 个里程碑或 2 周（先到者为准）。每个任务按正常门禁取证；执行 owner 在试用结束做一次 verdict。

**转正**：成功标准有证据达成 + 无写域冲突 + 领域 owner 确认 → 执行 owner 在派发日志写 `owner-verdict` 并在 roster 标 `active`，同轮报备用户；不重复索要同意（扩大写域/编制除外）。

**不达标/退出**：执行 owner 立即停止派活；标 `retired`（或合并回现有角色，合并需用户批）；写退役记录并给出残余影响清单。由于**没有删除功能**，退役必须写清：

```text
退役记录（必填）
- 角色 id / 日期 / 裁决依据（成功标准哪条未达） / 用户是否已知悉
- 运行态残留：会话仍在 list_agents，无法删除；禁止再作为派发 target；若宿主仍投递消息，按 former member 忽略并回报
- 任务：名下 open 任务同轮关闭或改派，无幽灵 owner（L3）
- 写域与契约：交接给谁；未交接项列为残留并指定兜底人
- 记忆与规范：team/memory/<member>.md 标 `状态：retired（日期）` 并归档；team/roles/<member>.md 与 manifest 条目保留并标 retired（删除会让现有检查失败，待平台支持）
- 接收方更新：module-owners、contract-owners、todo 地图、认知差台账、pending 消息归档
- 回滚/重启：重新启用该角色需用户重新拍板
```

## 6. 记录与审计

| 载体 | 写谁 | 何时同步 | 现在能否做 |
|---|---|---|---|
| `team/dispatch-log.jsonl`（`owner-spawn` / `owner-verdict` / `retire`，desc 写试用/转正/退役） | team-architect（执行 owner） | 每个生命周期事件当轮 | 现在可做；新增专门 phase 需平台支持 |
| `todo/decisions.md`（用户拍板/拒绝） | todo-curator | 裁决后 1 轮内 | 现在可做 |
| roster：`team/roles/manifest.json`、`team/roles/README.md`、`team/roles/<id>.md`、`team/module-owners.md`、`AGENTS.md` 头部/§2、`.chorus/workspace.json`（写明 `developmentTeam` / `taskTeams`） | 按写权限分工；`AGENTS.md` 仅人改 | 用户裁决后同轮 | 现在可人工同步；`manifest` 无 status 字段需平台补 |
| `docs/migration/chorus-dev-2026-11-24/roster.json` | 历史迁移快照，默认不改写；差异在决策索引注明 | 变更时说明 | 需执行 owner 明确口径 |
| 团队知识：`team/memory/<member>.md` + archive、契约登记 `docs/architecture/team/contract-owners.md` | 成员本人 / team-architect / 接任者 | 转正、退役、交接当轮 | 现在可做 |
| todo 地图（依赖/先后顺序） | todo-curator | 提案登记与退出时 | **待建**；建成前记 `todo/plan.md` 并标待迁移 |
| 认知差台账（建议路径 `todo/cognition-gaps.md`） | todo-curator | 缺口登记、试用开始、关闭/退役时 | **文件不存在，待建** |
| 审计 | team-architect 例行审计；todo-curator 查台账完整；用户终裁 | 每 10 任务窗口 / 阶段检查 | 现在人工审计；机器检查待补 |

**认知差台账最小字段**（台账建成后使用）：`id`、`date`、`gap`（一句话）、`trigger`（G1–G4）、`evidence`（任务/派发/日志路径）、`status`（`open | proposal | trial | converted | closed | retired`）、`decision`（D 编号）、`owner`。

**审计检查项（人工执行，机器化待平台）**：

1. roster 多源一致：manifest / roles README / module-owners / AGENTS / workspace 对同一角色的 status、写域、片区无矛盾；
2. 无幽灵 owner：退役/合并角色名下无 open 任务、无未交接写域（对齐 L3/A7）；
3. 试用超期未 verdict、已退役角色仍被派活或出现在新任务 write_scopes；
4. 台账与 todo 地图每条缺口都有状态和证据，没有「提了没下文」的条目。

## 7. 现在就能做 vs 需要平台支持

| 能力 | 现在（人工 + 文件规则） | 需要平台支持 |
|---|---|---|
| 缺口发现与触发 | 人工从任务板/派发日志统计，按 §1 阈值登记 | 自动统计连续无 owner、过载、冲突、重复专项 |
| 提案与四路审查 | 提案模板 + 人工审查 + `.chorus/reviews/` verdict | 审查流程状态机与门禁 |
| 自适应招募 | 只能「提案 → 用户拍板 → 宿主允许的人/Lead 代 spawn」；Agent 不能自招 | 受控招募审批流、试用角色/临时编制、Team Lead 之外的授权 spawn |
| 退役/合并 | 人工停派活 + 改文件 + 标 retired；session 删不掉 | 停用/删除 API、runtime 强制拒绝派单、manifest `status` 字段与校验 |
| 机器检查 | `check-role-contracts.mjs` 硬编码 12 角色；A7 查幽灵 owner | 角色列表从 manifest 读取、新增/退役检查、生命周期审计规则（A9+） |
| 记录载体 | 上述表格中可做项 | 认知差台账与 todo 地图落盘/自动同步 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-12-21 | 首版流程草案（team-architect）：触发条件、提案模板、四路审查、决策边界、试用/退役与残留影响、同步审计、现状 vs 平台支持；未创建 Agent、未改 roster 与代码。 |
