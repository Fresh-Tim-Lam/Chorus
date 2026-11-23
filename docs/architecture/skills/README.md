# Chorus Skill 注册表与机制（docs/architecture/skills/）

> **用途**：定义 **Chorus 自有的可复用程序性知识（Skill）** 与 **实验（EXP）消费方式**：Skill 注册/版本/状态/证据/reviewer verdict，EXP 如何在预注册中声明使用 Skill；明确**不是 DSH `~/.agents/skills` 宿主技能**。首个 Skill：`cdp-real-machine-evaluation`（见 [`cdp-real-machine-evaluation.md`](cdp-real-machine-evaluation.md)）。
> **目标读者**：Lead、用户、dev-implementer、dev-reviewer、实验负责人、后续 runtime/skill loader 实现者。
> **关联文档**：[`../concepts/skill-tool-agent-capability.md`](../concepts/skill-tool-agent-capability.md)（Skill/Tool/Agent/Capability 定义）、[`cdp-real-machine-evaluation-bootstrap.md`](cdp-real-machine-evaluation-bootstrap.md)（首个 Skill bootstrap 证据链/verdict）、[`../../experiments/exp-002-memoria-preview-protocol.md`](../../experiments/exp-002-memoria-preview-protocol.md)（首个验证消费者）、[`../../experiments/experiment-log.md`](../../experiments/experiment-log.md)、[`../../research/memoria-cdp/report.md`](../../research/memoria-cdp/report.md)、[`../../conventions/review-protocol.md`](../../conventions/review-protocol.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §4/§7、[`../../design/0013-agent-skill-and-worklog.md`](../../design/0013-agent-skill-and-worklog.md)（团队 skill 提议）。
> **状态**：机制设计 v0.3（2026-11-23，product-architect，task-215/216/217/240）；**SK1–SK6 已拍板**（见 §10）；**只文档，未实现**；首个 skill `cdp-real-machine-evaluation` **已 bootstrap 为 `active`（仅 P0 文档/命令模板，无 runner/loader/自动注入）**，见 [`cdp-real-machine-evaluation-bootstrap.md`](cdp-real-machine-evaluation-bootstrap.md)；EXP-002 的 `uses_skills` 正式登记仍待 EXP 负责人补（当前未登记）。

## 1. 职责

- 维护 **Chorus-owned Skill 注册表**：skill id、版本、状态、owner、触发、输入/输出、证据、失效条件、reviewer verdict、被哪些实验/任务使用。
- 定义 **Skill 生命周期**：`candidate → draft → review → active → deprecated`；禁止未 active 的 skill 自动注入任务。
- 定义 **EXP 消费契约**：实验预注册可声明 `uses_skills: [...]`；Skill 提供方法/证据规范，**不替实验拍板**（accept/reject/stop/rollback 仍归实验 owner/Lead/user）。
- 维护首个 Skill 的规范与 EXP-002 绑定；后续 Skill 按同一格式登记。

## 2. 边界（最重要）

| 概念 | 是什么 | 不是什么 |
|---|---|---|
| **Chorus Skill（本目录）** | Chorus 仓库内、版本化、可被任务/实验显式引用的**程序性知识卡** | ❌ DSH 宿主 `~/.agents/skills` 技能；❌ Tool（不可执行）；❌ 记忆卡/事实；❌ Capability 承诺 |
| **DSH 宿主 Skill** | 宿主能力（如本会话可加载的 skill 目录）；不在 Chorus 仓库、不由 Chorus 版本管理 | 不是 Chorus 开发成果；不得把宿主 skill 当作 Chorus Skill 交付/审计对象 |
| **EXP（实验）** | 预注册的假设/臂/指标/阈值/停止/回滚/证据 | ❌ 不是 Skill；EXP 可以**使用** Skill，但 Skill 不产生 EXP 结论 |
| **Tool** | 运行时原子可调用接口（schema/权限/副作用） | Skill 只教“怎么做/怎么验证”，不直接执行 |
| **Capability** | 对外可观察、可验收的承诺 | Skill 是达成手段之一，不等于承诺本身 |

**边界规则**：
1. 本目录文档属于 **Chorus 项目资产**，可随仓库评审/版本化；DSH 宿主 skill 属宿主，不写入、不假装可审计。
2. 当前**没有运行时 skill loader / 自动注入**；Skill 只作为文档被任务卡/实验显式引用。未来 runtime 化另立切片，不得默认开启。
3. Skill 不得取代实验协议：EXP-002 的 B4 R1–R5/阈值/停止条件仍是实验自己的契约；Skill 给通用纪律，实验可**声明差异**（`skill_deltas`），不得静默改口径。
4. Skill 不得取代 reviewer verdict/实验结论：reviewer 只判“方法/证据是否符合 Skill”，EXP accept/reject 仍由实验 owner/Lead/user 决定。

## 3. 依赖

- [`concepts/skill-tool-agent-capability.md`](../concepts/skill-tool-agent-capability.md)：Skill 定义与 0013 生命周期提议（team/skills 规划）。
- [`experiments/exp-002-memoria-preview-protocol.md`](../../experiments/exp-002-memoria-preview-protocol.md)：B4 R1–R5、真机凭证、停止条件；首个消费者。
- [`research/memoria-cdp/report.md`](../../research/memoria-cdp/report.md)：CDP 经验来源（只读调研，不可照搬 Memoria 私有实现/数字）。
- [`conventions/review-protocol.md`](../../conventions/review-protocol.md)：reviewer verdict 格式。
- `AGENTS.md` §0.5 L2/L5、§4 L0–L6：实现者自报 ≠ 验收；mock/单测 ≠ 真机证据；L6 人验不可替代。

## 4. 设计取舍

1. **文档先行（SK1 已拍板）**：先在 `docs/architecture/skills/` 固化 Skill；runtime 另立切片，不默认注入。
2. **不复制 DSH（SK5 已拍板）**：不桥接/搬运 DSH 宿主 skill 目录/加载语义；Chorus Skill 是项目资产，需仓库评审、版本、证据。
3. **Skill 与 EXP 解耦（SK3 已拍板）**：Skill 是方法卡；EXP 是决策实验；CDP 真机实验**强制**声明 `uses_skills`；EXP 可加严但不得静默放宽。
4. **证据优先**：Skill 的输出是**可复核证据**，不是“已通过”结论；agent 自报 PASS 无效。
5. **存储/运行时路径（SK1 已拍板）**：当前只在 `docs/architecture/skills/`；未来 `team/skills/` 或运行时可发现目录另切片，不得现在声称已实现。
6. **P0 只文档/命令模板（SK6 已拍板）**：Skill 本体不含可执行 runner；runner 归实验/工具/后续切片。
7. **独立评审（SK4 已拍板）**：Skill reviewer 由 dev-reviewer 担任，作者不得自评。

## 5. 约束

- 只写 `docs/architecture/skills/` 与必要索引；不改 `src/`、`docs/design/`、`AGENTS.md`。
- Skill 文档必须含：id、version、status、owner、触发/非触发、输入、输出、步骤、证据、禁止项、reviewer verdict、失效/版本规则。
- Skill 状态 `draft` 不得被任务/EXP 当作“强制方法”；只能显式引用并标注 draft。
- 新 Skill 需非作者 reviewer；首个 Skill 的 EXP-002 验证不能由实现者自评。
- 证据路径必须可复核；不得引用 Memoria 的 `✅·K2`/截图/读数作为 Chorus 证据。
- 不 commit；变更记录逐条写。

## 6. 注册表（当前）

| skill id | version | status | owner | 触发 | 输出 | 使用方 |
|---|---|---|---|---|---|---|
| [`cdp-real-machine-evaluation`](cdp-real-machine-evaluation.md) | v0.2 | **active（bootstrap；P0 文档/命令模板）** | product-architect（author）；dev-reviewer 独立评审（SK4） | 需要 CDP 真机/浏览器验收证据的 UI/渲染/交互/实验 B4 | evidence JSON/截图/DOM/签名自证/sabotage/ready 自测/reviewer verdict；默认证据根 `evidence/<exp>/<phase>/` | **EXP-002（首个验证消费者；`uses_skills` 正式登记仍待补）** |

> bootstrap 证据/verdict：见 [`cdp-real-machine-evaluation-bootstrap.md`](cdp-real-machine-evaluation-bootstrap.md)（B4 v0.13 reviewer accept、EXP-002 accept D-108、失败模式复盘、缺口）。active 仅表示可被显式引用为 P0 方法；**不表示 runtime 已实现/EXP-002 已登记/用户已验收产品**。

> 注册表规则（已拍板）：SK1 先 docs、runtime 另切片；SK2 首个 Skill 晋升需 EXP-002 + dev-reviewer + 失败模式复盘；SK3 CDP 真机实验强制 `uses_skills`；SK4 reviewer=dev-reviewer；SK5 不桥接 DSH；SK6 P0 只文档/命令模板、不做 runner。

后续新增：在 README 注册表加行 + 独立 skill 文档；不得只加文档不登记。

## 7. Skill 记录字段与生命周期

```ts
interface ChorusSkillRecord {
  skillId: string;              // kebab-case，唯一
  version: string;              // semver-ish，如 v0.1
  status: 'candidate'|'draft'|'review'|'active'|'deprecated';
  owner: string;                // 作者/维护者
  triggers: string[];           // 何时用
  nonTriggers: string[];        // 何时不用
  inputs: string[];             // 必需/可选输入
  outputs: string[];            // 证据/工件
  steps: string[];              // R1–R5 或类似
  forbidden: string[];          // 红线
  evidence: string[];           // 证据要求/路径规范
  reviewerVerdict: 'approve'|'request-changes'|'block'|null;
  usedBy: string[];             // 任务/EXP id
  supersedes?: string;
  deprecatedReason?: string;
}
```

- 生命周期：`candidate`（≥1 次实践）→ `draft`（本文）→ `review`（非作者评审）→ `active`（可被任务/EXP 显式引用）→ `deprecated`（保留原因）。
- **晋升门槛（SK2 已拍板）**：正常仍 ≥2 成功 + ≥1 失败复盘 + 证据 + reviewer；**首个 Skill 例外**：必须 **EXP-002 B4 完成 + dev-reviewer verdict + 失败模式复盘** 才能 `active`；**2026-11-23 已按 bootstrap 证据升为 active（P0 文档/命令模板）**，见 bootstrap 文档；缺口/回退见其 §5/§8。
- **SK4 已拍板**：reviewer 由 dev-reviewer 独立评审，作者不得自评。
- **SK6 已拍板**：P0 Skill 只文档/命令模板，不做可执行 runner；runner 归实验/工具/后续切片。
- 版本：内容变更 `v0.x+1`；破坏性变更说明兼容/迁移；`active` 后旧版本保留，引用必须带 version。
- 引用：任务卡/EXP 记录 `skill_id@version`；draft 引用必须标注“实验性/非强制”。
- 失效：证据模式变化、工具/环境变化、reviewer 发现方法漏洞 → `deprecated` 或降级；不得静默修改 active skill。

## 8. EXP 如何消费 Skill（EXP 模板）

EXP 预注册可增加字段：

```yaml
uses_skills:
  - id: cdp-real-machine-evaluation
    version: v0.2
    mode: real             # 可选：real/headless；由实验定义
    evidence_root: evidence/EXP-002/B4   # 默认 evidence/<exp-id>/<phase>/；不得默认 artifacts/
skill_deltas: []           # 实验相对 skill 的加严/差异，必须显式
skill_evidence_refs: []    # 由实验执行后回填
```

规则：
- Skill 提供**方法/证据规范**；EXP 的假设、臂、指标、阈值、stop/rollback、accept/reject **仍由实验协议与 owner/Lead/user 决定**。
- EXP 可加严（如额外 fixture/断言）；放宽/跳过 Skill 红线必须显式 `skill_deltas` 并由 reviewer/Lead 批准，不得静默。
- Skill 与 EXP 冲突：**EXP 专用协议优先**（更具体），但冲突必须记录；Skill 不得反向覆盖实验阈值。
- EXP 的 reviewer verdict（实验复核）与 Skill 的 reviewer verdict（方法合规）分开；两者都不能替代 L6 用户验收。
- **SK3 已拍板**：CDP 真机实验**强制**在预注册声明 `uses_skills`；无记录不得声称使用/符合 skill。
- **SK5 已拍板**：**不桥接 DSH 宿主 skill**；Chorus Skill 项目资产独立，P1 再议导入也不得混同。
- **EXP-002 登记时机**：EXP-002 B4 已收口，但 `docs/experiments` 的 `uses_skills` 正式登记**仍待 EXP 负责人/Lead 补**（本任务只写 skills，不改实验目录；当前仅为**拟绑定**，不是已登记）。
- 首个验证消费者：**EXP-002 B4** 拟声明 `uses_skills: [cdp-real-machine-evaluation@v0.2]`；Skill 只覆盖 CDP/真机证据纪律，不改变 EXP-002 的 B/C 臂、E2 指标、停止条件。

## 9. 证据与状态规则

- Skill 使用必须落**可复核产物**：结果 JSON（含 `mode/credential/env/build`）、截图、DOM 断言、自证/sabotage、fixture sha；无条目级证据不升级为通过。
- 证据路径：**默认 `evidence/<exp-id>/<phase>/`**（正式证据根，append-only、可 commit；如 `evidence/EXP-002/B4/`）；EXP 可覆盖但必须是语义化 evidence 目录，**不得默认 `artifacts/`**。
- 状态晋升/降级需记录：谁评审、证据、使用的 EXP/任务、结论；不得只改 status 无证据。
- `active` 不等于“永远正确”：每次使用仍要按 Skill 的验证步骤；环境/版本变化需重验。

## 10. 已拍板（SK1–SK6，2026-11-22，用户）

| # | 决定 | 影响/状态 |
|---|---|---|
| **SK1** | 先 docs；runtime 另切片 | 当前只在 `docs/architecture/skills/`，不建 loader/自动注入 |
| **SK2** | 首个 Skill bootstrap 需 EXP-002 + dev-reviewer + 失败模式复盘 | **2026-11-23 已 bootstrap 为 active（P0 文档/命令模板）**；证据见 bootstrap 文档 |
| **SK3** | CDP 真机实验强制 `uses_skills` | EXP 协议必须登记；EXP-002 尚未正式登记（待 EXP 负责人补） |
| **SK4** | reviewer = dev-reviewer | 作者不得自评；verdict 见 skill 文档 §8 |
| **SK5** | 不桥接 DSH 宿主 skill | Chorus Skill 独立资产；不写/不依赖 `~/.agents/skills` |
| **SK6** | P0 只文档/命令模板，不做 runner | Skill 不执行；runner 归实验/工具/后续切片 |

> 状态总结：**机制已确认；首个 Skill 已于 2026-11-23 bootstrap 为 active（仅 P0 文档/命令模板）**；runtime/loader 仍未实现；EXP-002 的 `uses_skills` 正式登记仍待补；“active”不等于 EXP 已登记或用户验收。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-22 | v0 | 首版（task-215）：Chorus Skill 注册表/职责/边界/依赖/设计取舍/约束、记录字段与生命周期、EXP 消费模板、证据规则、待拍板；首个 skill 登记为 draft | product-architect |
| 2026-11-22 | v0.1 | task-216：SK1–SK6 全部标为 **[已拍板]**；skill 仍 draft 未 bootstrap；EXP-002 uses_skills 等 B4 收口后登记 | product-architect |
| 2026-11-22 | v0.2 | task-217：默认证据根改为 `evidence/<exp-id>/<phase>/`（CDP6）；EXP 消费模板/证据规则同步；skill 版本 v0.2；CDP3/CDP4 在 skill 内标“Lead 按解释记录，待用户复核” | slow-leader |
| 2026-11-23 | v0.3 | task-240：首个 Skill bootstrap 为 **active（P0 文档/命令模板）**；新增 `cdp-real-machine-evaluation-bootstrap.md`（证据链/SK2/R1–R5/失败模式/缺口/kill switch/reviewer/引用）；EXP-002 `uses_skills` 仍待登记 | product-architect |
