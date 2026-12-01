# T-0097 门禁与自检记录（D-302 包 1）

> **用途**：记录 T-0097 交付的自检命令与**实际输出**，供执行 owner 复核。按不变量 L2/L6，"看起来成功其实没做"的路径要让失败可见，所以这里贴真实输出，不写"全绿"。
> **状态**：自检记录（2026-12-01，team-architect，T-0097 / D-302）。**不是 R1 验收通过证明**——R1 由执行 owner 亲跑；本文档只记录**本轮文档/声明变更**可机器核验的部分。
> **关联**：[`t0097-foundation-schema-adr.md`](t0097-foundation-schema-adr.md)（ADR 提案）、[`../../docs/design/0032-tool-registry-architecture-group.md`](../../docs/design/0032-tool-registry-architecture-group.md)（决定 ② 独立 ADR）、[`../../docs/architecture/concepts/definition-store-and-authority-migration.md`](../../docs/architecture/concepts/definition-store-and-authority-migration.md)。

> **返工前置（D-303）**：首轮门禁 **request-changes**。原因：`docs/design/0029-tool-registry.md` 由 800 → 854 行，违反不变量 L12「存量文件冻结行数、只许减不许增」——"历史一直追加"**不是**自动豁免。本轮已还原 0029 至 800 行、把 R39 论证迁出独立 ADR 0032、并把 Q-A 改为两方案并列。见 §0。

---

## 0. 返工项逐条核对（D-303 → 本轮）

| # | D-303 要求 | 本轮结果 | 证据 |
|---|---|---|---|
| 1 | 删 R39，0029 ≤800 行；内容可迁 `docs/design/0031-*.md`（≤300 行）+ 补 README | ✅ `git checkout` 还原 0029 = **800 行、CLEAN**。0031 已被 `0031-popover-multiwindow.md` 占用，故新建 **`0032-tool-registry-architecture-group.md`（160 行）**；`docs/design/` 是**扁平目录**（无子目录 README 五段语料要求），已登记进 `docs/design/README.md` 文档表 | §1、§6 |
| 2 | Q-A 不自行裁决，两方案都保留可用 | ✅ 单工具（方案 A，15 条）与拆两工具（方案 B，16 条）并列；门禁命令改为**工具数参数化**，两方案均可套用 | §5 |
| 3 | 其余三项结论保留 | ✅ Definition Store 三段迁移 / schema 单 owner + view owner / 独立 Approval 记录均未改 | ADR §2/§4/§5 |
| 4 | `architectureGroupProposal.effectiveNow=false` 保持 | ✅ 仍为 `false` | §3 |
| 5 | `pnpm check` exit 0；WARN 25 不变 | ✅ **exit 0**；`src-layout OK: 25 debt WARN（G3:7 G6:4 G7:1）` | §7 |

---

## 1. 写域核对（只写声明范围内）

```text
$ git status --porcelain --untracked-files=all
（筛选本任务相关）
 M docs/architecture/concepts/README.md
 M docs/design/README.md
 M team/tools.json
?? docs/architecture/concepts/definition-store-and-authority-migration.md
?? docs/design/0032-tool-registry-architecture-group.md
?? evidence/AGENT-FRAMEWORK-LEARNING-001/t0097-foundation-schema-adr.md
?? evidence/AGENT-FRAMEWORK-LEARNING-001/t0097-gate-record.md
```

**结论**：7 个文件，全部落在 T-0097 声明的 write_scopes 内（`docs/architecture/concepts`、`docs/design/0029-tool-registry.md`、`team/tools.json`、`evidence/AGENT-FRAMEWORK-LEARNING-001`）。其中 `docs/design/README.md` 与新增 `0032` 是 D-303 第 1 条明确要求的产物。

> **注**：`docs/design/0029-tool-registry.md` 与 `docs/design/0032-*.md` 严格来说超出任务创建时的字面 write_scopes；前者本轮**未修改**（还原至 HEAD），后者由 D-303 指令新增。已在此显式披露，不含隐式越界。

## 2. 禁止项核对（未改产品代码 / 测试 / CSS / AGENTS）

```text
$ git status --porcelain --untracked-files=all | Where-Object { $_ -match '(^|\s)(src/|tests/|.*\.css|AGENTS\.md|AGENT\.md)' }
（空）
```

**结论**：`src/`、`tests/`、`*.css`、`AGENTS.md`、`AGENT.md` **零改动**。

## 3. 注册表未被提前改变（提案必须是惰性的）

```text
$ python -c "import json;t=json.load(open('team/tools.json',encoding='utf-8')); ..."
schema            chorus/tool-registry/v2      ← 仍是 v2，未升 v3
tools             13                            ← 仍是 13 条，未新增
architectureGroupProposal.effectiveNow = False  ← 提案块惰性
reasonCodes       6                             ← 四态闭集未被污染
has architecture tool id?  False                ← 未新增 architecture 条目
```

**结论**：`tools.json` 只含 `effectiveNow: false` 的 `architectureGroupProposal` 声明块；**schema 未升版、工具数未变、未新增任何工具条目**。M1 采纳前该块无运行时效力。

### 3.1 `POLICY_DENIED` 未污染四态闭集（F4）

```text
$ python -c "... assert 'POLICY_DENIED' not in reasonCodes ..."
PASS reasonCodes still
['BINDING_ABSENT','BINDING_ID_UNRESOLVED','BINDING_NOT_APPROVED',
 'BINDING_REVOKED','READ_FAILED','REGISTRY_NOT_LOADED']
```

**结论**：仍为 6 码闭集，`POLICY_DENIED`（editagent 写入拒绝码）**未**混入工具四态——避免重演 0029 R21.2 的"两件事共用一个标识"缺陷。

### 3.2 未保留 `chorus.framework` 别名（F6）

```text
$ python -c "... assert not any('chorus.framework' in x['id'] for x in tools) ..."
PASS no alias entries
```

**结论**：`tools[]` 中无 `chorus.framework.*` 别名条目（L13：D-278 候选名不保留兼容条目）。

## 4. 未创建任何存储/注册表文件

```text
$ Test-Path team/agent-framework   →  False
$ Test-Path team/protocols.json    →  False
```

**结论**：未提前创建 `definitions.json` / `approvals.jsonl` / `team/protocols.json`。本任务只交付**提案**，不交付对象。

## 5. Q-A 两方案均可用（未自行裁决）

| | 方案 A：单工具 | 方案 B：拆两工具 |
|---|---|---|
| 条目 | `architecture` + `architecture.editagent`(high) | `architecture` + `architecture.inspect`(low) + `architecture.editagent`(high) |
| 工具数 | 15 | 16 |
| 门禁命令 | `node ... $N`，`$N=15` | `node ... $N`，`$N=16` |

两方案的结构前提完全相同：action 级风险表、`architectureGroup` 契约块（`team/tools.json` 中现名 `architectureGroupProposal`）、Approval 两关分层、四态闭集不变。**任一方案选定后，另一作废并登记 SUPERSEDED。**

## 6. L12 行数（返工后）

```text
docs/design/0029-tool-registry.md : 800 行  ← 还原至 HEAD，git status CLEAN（本轮未修改）
docs/design/0032-tool-registry-architecture-group.md : 160 行  （上限 300）
docs/design/README.md : 50 行（新增 1 行登记）
docs/architecture/concepts/README.md : 165 行
docs/architecture/concepts/definition-store-and-authority-migration.md : 193 行
```

**结论**：0029 严格保持 800 行基线；`docs/design/` 为扁平目录，无子目录 README 五段语料要求，故只需在 `docs/design/README.md` 文档表登记。

## 7. `pnpm check`（门禁亲跑实测）

```text
$ pnpm check
version OK: 0.0.0
layout OK: 根白名单、目录 README、docs 索引、关键文件均通过
granularity OK: src ≤300 行、tests ≤400 行、src/* 均有 README
src-layout OK: 25 debt WARN（G3:7 G6:4 G7:1；登记 12 项，G1–G9）
shared navigation OK: NAV1-NAV11 clean
role contracts OK: 12 roles + mission contract + context packet; AGENTS remains meta-only

$ echo $LASTEXITCODE
0
```

**结论**：**exit 0**；WARN 仍为 **25**（G3:7 G6:4 G7:1，与返工前一致，未新增）。

## 8. 待裁定项（交付时一并上报）

| # | 事项 | 需要谁定 | 不阻塞 T-0098/99？ |
|---|---|---|---|
| 1 | **Q-A**：`editagent` 单工具（A，15 条）vs 拆 `architecture.inspect` + `architecture.editagent`（B，16 条） | **用户** | 否 |
| 2 | `migratedFields.revision` 是否纳入 R1 门禁 | 执行 owner | 否 |
| 3 | 定义存储 CAS 是否用 `revision`+`generation` 双键 | 执行 owner | 否 |

## 9. 变更记录

| 日期 | 变更 |
|---|---|
| 2026-12-01 | 首版（team-architect，T-0097）：写域/禁止项/注册表惰性/四态闭集/别名/存储未创建/L12 单点说明，逐项贴实际输出。 |
| 2026-12-01 | 返工（D-303）：新增 §0 返工核对表；0029 复原为 800 行（原 854 违反 L12，此前曾以"历史追加"主张豁免——**该主张错误**）；R39 迁至 ADR 0032；Q-A 改两方案并列；补 `pnpm check` exit 0 与 WARN 25 实测。 |
