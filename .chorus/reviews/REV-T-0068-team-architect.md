# REV-T-0068 — v10 契约声明与模型覆盖复验（team-architect 独立评审）

> **评审对象**：T-0068 / D-271「Chorus 契约升级至 v10 与模型覆盖修复」
> **评审者**：team-architect（v10 新 generation，creation-time model = `deepseek-flash`，`modelSource=override`）
> **评审时间**：2026-11-29T23:02+08:00（Asia/Shanghai）
> **证据类型**：只读复核（`team_contract`、文件读、git 状态、`team/dispatch-log.jsonl` 计数）。未改任何非写域文件。
> **Verdict**：**approve**（5 条主结论全部成立，见 §4 的 5 项非阻塞观察）

---

## 1. 单一事实源清单（本次复核实际读到的文件）

| 文件 | 用途 | 结论 |
|---|---|---|
| `team/plugin-contract.json` | 项目声明 | `schema=team-plugin-contract/v1`，`contractVersion=10`，`reviewedChanges` **33 项** |
| `evidence/TEAM-PLUGIN-CONTRACT-001/plugin-contract-v10-upgrade.md` | 升级证据（before/after） | 含 v9→v10 前后快照，明确记录“未返回 notice”而非伪造 `notice.status=ok` |
| `todo/decisions.md` D-270 / D-271 | 决策追溯 | D-270（2026-11-28）v9 声明；D-271（2026-11-29）v10 升级 + `deepseek-flash` 覆盖 + 旧 inactive 成员需 retire/re-spawn |
| `docs/architecture/team/contract-owners.md` | C-16 / D-5 现行状态 | 已写“契约已升 v10（33 项）；registry 仍未配置（保持 v8 行为）” |
| `docs/architecture/team/operating-model.md` | §8.2 能力表 | 已写“契约 v10 已声明（33 项）；protocol registry 仍未配置” |
| `docs/architecture/team/team-organization-audit.md` | §1 / §6.3 | **历史快照保留**（2026-11-20 的“插件 v9、契约缺失、26 项未登记”）+ 追加补记行 |
| `docs/architecture/team/README.md` | 依赖段 | 已写“`team_contract` 当前 v10，项目已声明 33 项” |
| `team/model-overrides.json` | 模型覆盖 | 13 个条目全部 `deepseek-flash` / `reasoningEffort: off` |

---

## 2. 逐条核验

### 2.1 contractVersion=10；schema=team-plugin-contract/v1；reviewedChanges 恰好 33 项

```text
schema          = team-plugin-contract/v1     ✅ 与 v1 schema 名一致
contractVersion = 10                          ✅
reviewedChanges = 33                          ✅（脚本计数 = 33，无重复）
```

**机器交叉验证**：`team_contract` 返回 `contractVersion: 10`，`changelog[0].version = 10`，v10 的 `changes` 恰好 7 项，且 `declaration.reviewedChanges` 与磁盘 `team/plugin-contract.json` 的数组**逐项逐序完全相同**（`decl 计数 33 == expected 33`，`identical order & content = True`）。

### 2.2 26 项旧 id 完整保留 + 7 项新 id 恰好匹配规定集合

**方法**：从插件 v2–v10 累计 changelog 提取全部 `changes`，与磁盘声明做集合差。

```text
旧 id 期望（v2–v9 累计） = 26 项
实际缺失: （空）
预期外 / 多余: （空）
重复: （空）
新 id（v10 changelog）  = task-limit-removed, spawn-child-start-failure,
                          model-routing-preflight, child-model-audit,
                          model-selection-at-creation, wake-start-failure, wake-path-audit
新 id 命中: 7/7 ✅
```

**位置约束**：旧 26 项在前，新 7 项追加在后（`plugin-contract.json` 行 5–30 为旧、行 31–37 为新），与 Evidence 文档 §写入 描述一致。

**语义合理性**（不是只看字符串）：v10 changelog 的 7 项确实对应 Evidence §v10 语义影响 写到的三条外在行为——
- `spawn-child-start-failure` / `wake-start-failure` → 唤醒 inactive 成员失败返回 `TEAM_CHILD_START_FAILED`；
- `model-selection-at-creation` / `model-routing-preflight` → model 是创建时属性，`team_set_model` 只对下一次**新建** child Session 生效；
- `child-model-audit` / `wake-path-audit` → `TEAM_MODEL_PROVIDER_MISMATCH` + audit row 新字段。
→ **这正是实际事故**（hy4-flash 旧 generation 被唤醒失败、需要退役重 spawn）能成立的原因，契约不是抄字符串。

### 2.3 `team_contract` 已接受声明：无 notice / 无 missingChanges；**未虚报 notice.status=ok**

实测 `team_contract` 返回体字段仅：`contractVersion`, `changelog`, `declaration`。

```text
result.notice              = 不存在（键缺失）
result.missingChanges      = 不存在（键缺失）
result.declaration.contractVersion = 10
result.declaration.reviewedChanges = 33 项
```

Evidence 文档 §复验 的原文是：

> `notice = 未返回` / `missingChanges = 未返回`
> “按实际返回记录：v10 声明已被插件接受，不再有 outdated/missing 声明债务。**没有把“未返回 notice”虚报成字面量 `notice.status=ok`**。”

→ **成立且表述正确**。这是本评审最关心的“看起来成功其实没做”（不变量 L6）风险点：Evidence 选择“按实际返回记录”而不是反推一个不存在的 `ok` 值。**不要求 Lead 补写 `notice.status=ok`**——那样反而会制造伪证据。认可现状写法。

### 2.4 未创建 `team/protocols.json`，符合用户边界

```text
Test-Path team\protocols.json = False ✅
```

`contract-owners.md` C-16/D-5、`operating-model.md` §8.2、`team-organization-audit.md` §1 三处都写成“registry 仍未配置 / 保持 v8 行为”，**没有把 protocol registry 写成已启用**。与契约中 `protocol-registry` 被登记为 reviewedChange 并不矛盾：reviewedChange 指“该变更的语义已被项目审阅并接受”，不等于“已配置 registry 入口”。

### 2.5 审计历史快照保留；现行状态已更新；`deepseek-flash` 由 D-271 记录

**历史快照**（保留，未回填/未删除）：

| 位置 | 原文 | 判定 |
|---|---|---|
| `team-organization-audit.md` §1 行 17 | `历史快照：插件 v9，项目未声明（team/plugin-contract.json 缺失，26 项 change 未登记）；2026-11-28 补记 v9 声明通过；2026-11-29 补记：插件 v10，契约已升 v10（33 项 reviewedChanges）并再次通过 team_contract 复验` | ✅ 历史保留 + 补记追加 |
| `team-organization-audit.md` §6.3 行 100 | `历史快照：...缺失（team_contract notice=missing...）；2026-11-28 补记...；registry 仍缺失并保持 v8 行为` | ✅ 历史保留 + 补记追加 |

**现行状态**（已更新，不把提案写成现状）：

| 位置 | 现行表述 | 判定 |
|---|---|---|
| `contract-owners.md` C-16 | `契约已升 v10（33 项 reviewedChanges，team_contract 接受）；registry 仍未配置（保持 v8 行为）` | ✅ |
| `contract-owners.md` D-5 | `当前：契约 v10 已声明并通过 team_contract 复验，registry 仍 configured=false` | ✅ |
| `operating-model.md` §8.2 | `契约 v10 已声明（33 项）；protocol registry 仍未配置，保持 v8 行为` | ✅ |
| `README.md` 依赖 | `team_contract，当前 v10，项目已声明 33 项 reviewedChanges` | ✅ |

**模型覆盖的决策留痕**：D-271（`decisions.md` 行 265）逐条记录 ①v10 契约 ②`team/model-overrides.json` hy4-flash→deepseek-flash ③v10 model-at-creation 语义要求旧 inactive 成员 retire/re-spawn ④不动插件源码/不删备份。**决策条目可指到现行条款**（不变量 L10 满足）。

**运行时一致性**：`team/model-overrides.json` 13 条全部 `deepseek-flash`；`list_agents` 中本 generation 的 `team-architect` 显示 `model=deepseek-flash, modelProvider=deepseek-official, modelSource=override`；`dispatch-log` spawn 行带 `provider=deepseek-official / model=deepseek-flash / model_source=override / provider_source=deployment-default / path=spawn / child_session_id / parent_session_id` —— **v10 的 `wake-path-audit` 新字段已实际落盘生效**（这是 v10 真生效的活证据，不是文档自述）。

### 2.6 未改插件源码、产品代码、模型配置

```text
git status --porcelain | 匹配 src/ tests/ *.css 插件目录: 无命中 ✅
近期改动只落在: .chorus/、team/、todo/、docs/、evidence/、artifacts/ ✅
team/model-overrides.json 属 D-271 显式授权的 Chorus 配置（不是插件源码/产品代码）✅
DSH 备份目录未被删除（D-271 ④）✅
本评审仅写 .chorus/reviews/REV-T-0068-team-architect.md（本角色写域）✅
```

---

## 3. 与 D-271 逐条对账

| D-271 决定 | 实际落地 | 判定 |
|---|---|---|
| ① `plugin-contract.json` 升 v10，保 26 追加 7 | 33 项，顺序正确，与插件 changelog 逐项一致 | ✅ |
| ② `model-overrides.json` 活跃成员 hy4-flash→deepseek-flash | 13 条全 `deepseek-flash` | ✅ |
| ③ v10 model-at-creation ⇒ 旧 inactive 成员 retire/re-spawn | 本 generation 即该路径的产物（`dispatch-log` retire→spawn 成对，`child_session_id` 新） | ✅ |
| ④ 不删 DSH 备份、不动插件源码 | `git status` 无插件/产品改动 | ✅ |

---

## 4. 非阻塞观察（不改变 approve，供 Lead 决定是否另开任务）

1. **`dispatch-log.jsonl` 仍缺必填字段（存量，非本次引入）**：脚本统计 1231 行中 **821 行**缺少 `ts/actor/phase/target/desc` 之一，例如行 `{"ts":"2026-11-29T15:01:33.849Z","actor":"lead","phase":"retire","target":"design-lead","source":...}` 无 `desc`；最新 `team-architect` spawn 行同样无 `desc`。这是 AGENTS §3「宿主插件写入行可能不捕获字段」的**已知缺口**，A1–A3 机器检查仍会 FAIL。建议 Lead 另建任务：补齐写入规范化 + 断言，或明确该缺口挂起到 Chorus audit 实现。**不阻塞 T-0068**。
2. **`spawn` 行 `desc` 出现 mojibake**（如 `å¢Ÿé˜Ÿå...` = UTF-8 被当 Latin-1 解码）。属宿主写入编码问题，同样非本任务引入。建议同第 1 条一起处理。
3. **同一次 retire 产生两行**（`outcome:"force"` 带 `desc` 的富行 + 紧跟的裸行）。多源写入导致重复，建议补去重或说明这两行的分工。
4. **Evidence 文档 §用户给出的 v10 状态 记录了 `pluginVersion = 10`**，但本次 `team_contract` 返回体**没有 `pluginVersion` 顶层字段**（该事实来自用户告知的安装状态，本机复验未直接观测）。当前表述已标注为“用户给出的 v10 状态”，不算虚报，但建议后续把“本机可观测 = contractVersion/changelog”与“用户告知 = pluginVersion”显式分行，避免未来读者误以为是本机复验结论。
5. **本角色 `README.md` / 各文档的“变更记录”尚未追加 2026-11-29 的 v10 复核行**；`contract-owners.md`、`operating-model.md` 的变更记录表也停于 2026-11-20。属文档卫生（非契约事实错误），可在下一个文档任务里补。

---

## 5. 结论

**Verdict: approve**

- 契约**声明层**（schema / version / 33 项 id 集合与顺序）与插件 v10 changelog **逐项一一对应，零缺失、零多余、零重复**；
- 声明已被 `team_contract` **实际接受**（`contractVersion:10` 回显、`notice`/`missingChanges` 双双不存在），且 Evidence **诚实记录“未返回”而非伪造 `ok`**，符合不变量 L6；
- 用户边界（不创建 `team/protocols.json`、不改插件源码/产品代码、不删备份）**全部遵守**；
- 历史审计快照**保留**、现行状态**已更新到 v10**、模型覆盖由 D-271 **可追溯**；
- v10 最有风险的 `model-selection-at-creation` 语义已被**运行时活证据**印证（本 generation 即 retire→re-spawn 的正确路径产物，dispatch 行带全套 v10 字段）。

§4 的 5 项属**存量排水与文档卫生**，不构成本任务返工理由。

---

## 6. 提交建议（给 Lead，本角色不 commit）

```text
Decision: 接受 T-0068/D-271 的 v10 契约声明与模型覆盖修复；team-architect 独立评审 verdict=approve
Why: 33 项 reviewedChanges 与插件 v10 changelog 逐项一致（26 旧全保留 + 7 新全命中，无重复），
     team_contract 回显 contractVersion=10 且无 notice/missingChanges 债务，Evidence 诚实记录
     “未返回 notice”而未伪造 notice.status=ok；team/protocols.json 未创建、插件源码与产品代码
     未改，符合用户边界；审计历史快照保留且现行状态已更新，deepseek-flash 覆盖由 D-271 留痕
     并由本 generation 的 retire→re-spawn 路径与 dispatch 行 v10 字段实测印证。
```
