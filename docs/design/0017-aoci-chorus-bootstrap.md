# 0017：AOCI 给 Chorus 配独立实例（bootstrap 前置条件与验收）

> **状态**：提议（proposed，2026-11-19），用户已授权“AOCI 可以给 chorus 配”；**本次只规划，不执行 init / 不写索引**。实际接入另立任务（D43–D44）。
> **用途**：为 Chorus 仓库建立**独立** AOCI 实例（`--repo D:\AAA_Project\Chorus`），在 DSH 注册独立 MCP server，限定 scope/基线/owner/写入边界；确保不覆盖或污染现有 Memoria / Covenant 实例，也不把 Memoria 的索引冒充 Chorus。
> **目标读者**：用户、Lead、AOCI Indexer（owner）、架构/索引负责人、后续接入执行者。
> **关联**：[`0015-module-ownership-and-index.md`](0015-module-ownership-and-index.md)（AOCI 现状与索引边界）、[`../conventions/directory-organization.md`](../conventions/directory-organization.md)、[`../../team/module-owners.md`](../../team/module-owners.md)、[`../../AGENTS.md`](../../AGENTS.md) §1/§4/§6、[`../../todo/plan.md`](../../todo/plan.md) D37/D43–D44、[`../../todo/requests.md`](../../todo/requests.md) 2026-11-19。

## 1. 背景与事实（2026-11-19 核对）

用户原话（2026-11-19）：

> AOCI可以给chorus配

| 事实 | 证据 |
|---|---|
| AOCI 可执行文件：`C:\aoci\bin\aoci.exe`，版本 `0.1.0-rc20`（commit `45990a1dcfc4415efdc6fbfa13bc159a415f127c`，2026-10-09 构建） | `aoci --version` |
| 现有两个实例：`aoci` → `--repo D:/AAA_Jupyter/Memoria mcp`；`aoci-covenant` → `--repo D:/AAA_Project/Covenant mcp` | DSH MCP 注册（本会话工具列表：`mcp__aoci__*` 与 `mcp__aoci-covenant__*`） |
| Chorus **尚未接入**：仓库无 `.aoci/`、无 `aoci.txt`；`aoci` 工具当前只服务 Memoria | `Test-Path .aoci` = False；`docs/design/0015` §1 |
| AOCI 内容生成不强制 AI endpoint：语义由 Host Agent（模型）按 `aoci_maintain` 批次创作，机器只维护哈希（AOCI 合同）；现有 Covenant 实例 `ai.enabled=false`，本次接入同样**不配置** AI endpoint/密钥 | `aoci --help` / `index --help`；AOCI 运行合同；Covenant `.aoci/config.json`（只读核对） |
| `aoci init` 会生成 index skeleton、governance 配置，**并处理 AGENTS.md** | `aoci init --help` |
| Chorus 仓库含大目录/二进制：`artifacts/`≈1.9GB、`node_modules`≈1.8GB、`.pnpm-store`≈789MB、`.refs`≈147MB、`research/archive/se-intro/软件工程概论.pdf`≈89.7MB | 目录体积核对 |

结论：Chorus 需要一个**新实例 + 新 MCP server 名 + 独立 `.aoci/` + 独立 baseline**；现有实例不受影响。当前状态必须如实写“Chorus 未接入 AOCI”。

## 2. 目标与非目标

**目标**

1. 建立 `aoci-chorus` 独立实例（repo = Chorus 仓库根），与 Memoria/Covenant 实例并存、互不影响；
2. 建立 Chorus 的 FRAS 认知索引与 baseline（模块/文件夹级优先，对齐 0015 的“文件夹=索引锚点”），供 Agent 开工/交接读取；
3. 明确 scope/排除、owner、写入独占、维护节奏、验收与回滚；
4. 把“Covenant（图示契约） vs AOCI（认知索引） vs README（人读语义锚点） vs 任务板（执行事实）”的分工写进文档，避免互相冒充。

**非目标**

- 本次**不执行** `aoci init`/`scan`/`maintain`/索引写入（只规划）；
- 不配置 AI endpoint/API key（不需要；如未来要自动草拟，另立任务并遵守密钥纪律）；
- 不创建 database scope（Chorus 当前无数据库）；不索引 `artifacts/`、运行时日志、`node_modules`；
- 不停止/改动现有 `aoci`（Memoria）与 `aoci-covenant` 实例；不把 Memoria 索引当 Chorus；
- 不替代 `README`/文件夹五段语料与 `team/module-owners.md`（AOCI 是补充，不是 owner 责任的替代）。

## 3. 方案：独立 Chorus 实例

### 3.1 实例身份

| 项 | 值（建议） |
|---|---|
| MCP server 名 | `aoci-chorus`（与 `aoci`、`aoci-covenant` 并列，避免歧义） |
| command | `C:\aoci\bin\aoci.exe` |
| args | `["--repo", "D:\\AAA_Project\\Chorus", "mcp"]` |
| 工作目录 | 仓库根（`D:\AAA_Project\Chorus`） |
| transport | MCP stdio（与现有实例一致） |
| 版本锁定 | `0.1.0-rc20`（记录到 `docs/design/0017` 与接入报告；升级需重跑 verify） |

DSH MCP 注册示例（形状；实际写入 DSH 设置，不在本仓库）：

```jsonc
{
  "mcpServers": {
    "aoci-chorus": {
      "command": "C:\\aoci\\bin\\aoci.exe",
      "args": ["--repo", "D:\\AAA_Project\\Chorus", "mcp"]
    }
  }
}
```

> 现有 `aoci` / `aoci-covenant` 保持不变；DSH 按 server 名隔离工具（如 `mcp__aoci-chorus__aoci_overview`），但**Agent 必须按任务选对实例**——任务 brief 要写明“Chorus 工作用 `aoci-chorus`”。

### 3.2 初始化步骤（执行时顺序；本提案不跑）

前置：工作区干净或已有快照；由 **Lead 指派的 AOCI Indexer 单人执行**（写独占）。

```powershell
# 0) 留档：记录当前 HEAD 与工作区状态（用于回滚）
git rev-parse HEAD
git status --porcelain

# 1) 探针（推荐）：在 artifacts/aoci-init-probe 跑一次 init，观察生成物与 AGENTS.md 行为
#    避免首次就在仓库根产生不可控改动
mkdir artifacts\aoci-init-probe
& C:\aoci\bin\aoci.exe --repo (Resolve-Path artifacts\aoci-init-probe) init --locale zh-CN
# 检查探针目录生成的文件（aoci.txt / .aoci/config.json / AGENTS.md 改动形态）

# 2) 正式初始化（在 Chorus 仓库根）
& C:\aoci\bin\aoci.exe --repo D:\AAA_Project\Chorus init --locale zh-CN --scope-profile production

# 3) 审查改动（重点：AGENTS.md 是否被改；`.aoci/` 与 aoci.txt 是否生成）
git status --porcelain
git diff -- AGENTS.md

# 4) 配置 scope/排除（目标集合见 §4；以 init 生成 config 的实际 key 为准）
& C:\aoci\bin\aoci.exe --repo D:\AAA_Project\Chorus config list

# 5) baseline：dry-run 先看纳入文件集，再正式 scan
& C:\aoci\bin\aoci.exe --repo D:\AAA_Project\Chorus scan --dry-run
& C:\aoci\bin\aoci.exe --repo D:\AAA_Project\Chorus scan

# 6) 状态核对
& C:\aoci\bin\aoci.exe --repo D:\AAA_Project\Chorus status --deep
```

**红线**：`scan` 不得对已有 baseline 使用 `--force`（首次之外）；`init` 若改动 `AGENTS.md`，该 hunk 必须由 Lead 逐行确认后保留或回滚——**AGENTS.md 是人写契约，工具不得擅自改写生效规则**。

### 3.3 版本控制边界

- **跟踪**：`aoci.txt`、`aoci.code.txt`/`aoci.meta.txt`（若生成）、`.aoci/config.json`、`.aoci/baseline.json`、`.aoci/curation.json`（按实际生成物）；与 Covenant 仓库的 `.aoci/.gitignore` 白名单一致；
- **忽略**：`.aoci/ledger.jsonl`、`.aoci/transactions/`、`.aoci/drafts/`、`.aoci/governance/`、`.aoci/verify_history/`、`.aoci/scope-change/` 等运行期产物；
- 首次 baseline 必须与 `git commit` 绑定（记 commit sha/日期）；后续 drift 走 `verify`/`maintain`，不手工编辑 `aoci.txt`/baseline。

## 4. Scope 与排除（目标集合）

> 具体 key 以 `aoci init` 生成的 `.aoci/config.json` 为准（可用 `aoci config` / `aoci scope` 调整）；下表是**目标集合**，执行时逐项核对。

| 类型 | 路径/模式 | 动作 |
|---|---|---|
| 排除（大目录/运行期） | `node_modules/`、`.pnpm-store/`、`dist/`、`artifacts/`、`logs/`、`.refs/`、`.git/` | exclude |
| 排除（Chorus 运行数据） | `.chorus/runtime/`、`.chorus/daemon/`、`.chorus/tasks/`、`.chorus/metrics/`（events/metrics 运行产物）、`.chorus/command-results.jsonl`、`.chorus/commands.jsonl`、`.chorus/traces/` | exclude（保留 `.chorus/README.md`、`metrics.yaml`、`workspace.json` 等契约文件） |
| 排除（密钥/本机） | `.env`、`.env.*`、`config/` 本机真实配置、任何 `*.key`/token 文件 | **必须 exclude**（安全红线） |
| 排除（二进制/课程档案） | `research/archive/se-intro/**`（≈89.7MB PDF + 清单）；`*.pdf` 等二进制 | exclude（课程档案由 D38 维护，索引只引用文档） |
| 观察/不入 curation（vendored） | `tool/covenant/**`（上游 kit，含 150KB viewer HTML） | observe（或 exclude；不得当作 Chorus 自研条目） |
| 纳入 | `src/`、`tests/`、`scripts/`、`docs/`、`todo/`、`team/`（memory/trajectory 可 observe）、`arch/`、`benchmarks/`（README/任务集，结果目录 observe）、`research/`（sources/notes/README，不含 archive）、根级 `*.md`/配置 | include |

**粒度**：对齐 0015 —— 索引锚点优先**文件夹（模块）级条目**（一模块一条，F=模块职责；README 为权威语料）；文件级条目仅对根级契约/入口（`AGENTS.md`、`README.md`、`package.json`、`arch/*.cvn.yaml`、`.chorus/metrics.yaml` 等）建立。

## 5. 首次索引流程（执行时）

1. `scan` 建立 baseline（记录 commit/时间/文件数）；
2. Host Agent（Indexer）通过 `aoci-chorus` MCP 执行：
   - `aoci_overview --check_only` 取认知检查点；
   - `aoci_maintain` 领取机器签发批次（**模块级候选**，不逐文件）；
   - 逐项审查候选 + 源码/README 证据 → `aoci_update_entry` 提交**完整批次**（原样保留 `candidate_id`/`source_sha256`/批次身份）；
   - `repair_required` 只修命名候选并重提同一批次；`remaining` 非零继续 maintain；
   - 证据不足用 `aoci_report`，不猜写；
3. `verify` 必须 exit 0（aligned）；记录 `index_sha256`、entry 数、baseline commit；
4. 首次索引规模预期：Chorus 文本资产约数百文件；模块级条目预计几十条（以实际 inventory 为准），单次批次不宜过大，分批完成。

## 6. Owner、写入边界与维护节奏

| 项 | 约定 |
|---|---|
| owner / Indexer | Lead 指派 **1 人**（建议 architecture/index owner；在 `team/module-owners.md` 登记）；对 `aoci.txt`/`.aoci/`/baseline 有**独占写权** |
| 其他成员 | 只读：通过 `aoci-chorus` MCP 查询（overview/search/get_entries）；不得并行 `maintain`/`update_entry` |
| 维护时机 | 只在受管对象达到**稳定态**（不再改 frontmatter/正文）后；不逐文件维护；每个里程碑/合并批次后一次 |
| baseline 变更 | 只走 scan（首次）/governed pipeline；不用 `--force`；不手工编辑 baseline |
| 与任务板关系 | AOCI 不提供任务状态；任务状态以 board 为准，AOCI 只索引文档/代码语义 |
| 与 Covenant 关系 | Covenant 管图示契约（架构/组织），AOCI 管认知索引（模块/文件 FRAS）；互链：图元素 `links.kind=code` → 路径；AOCI 条目 `R` 可指图元素 id（未来） |
| 与 README 关系 | 文件夹 README 是人读语义锚点；AOCI 是机器可查询补充；AOCI 不替代 owner 维护 README（0015） |
| 节奏 | 接入后每次里程碑更新；每窗口 `verify` 一次；上下文压缩后按 AOCI 合同重新完整读取 |

## 7. 验收标准

1. `aoci-chorus` MCP 注册成功，`--repo` 指向 Chorus 仓库根；`aoci`（Memoria）与 `aoci-covenant` 仍在且未被改动；
2. Chorus 仓库生成 `aoci.txt` + `.aoci/config.json` + `.aoci/baseline.json`；baseline 与某 commit 绑定（记录 sha/日期）；
3. `aoci status --deep` / `verify` 对 Chorus 实例给出 aligned（或明确列出剩余治理债务及原因）；
4. `aoci_overview`（经 `aoci-chorus`）返回的 `runtime_repository_root` = `D:\AAA_Project\Chorus`，不是 Memoria/Covenant；
5. scope 排除生效：`.env`/artifacts/node_modules/.refs/PDF 不在索引；`.env` 类文件**未被读取**（安全核对）；
6. `AGENTS.md` 若有改动：逐行 review + Lead 批准，或已回滚；
7. 文档更新：`docs/design/0015` §1/§4 的状态由 Lead 更新；`AGENTS.md`/`team/module-owners.md` 登记 owner；`docs/README` 索引补链接；
8. 回滚演练：删除 `.aoci/`+`aoci.txt` 或从备份恢复即可回到接入前（有 git 记录）。

## 8. 风险与缓解

| 风险 | 表现 | 缓解 |
|---|---|---|
| 误改 AGENTS.md | `init` 自动写入/修改 AGENTS.md | 先跑 `artifacts/aoci-init-probe` 探针；正式 init 后逐行 review；不接受的 hunk 回滚 |
| 实例混淆 | Agent 对 Chorus 工作却调了 `aoci`（Memoria）或反之 | MCP server 命名区分；任务 brief 写明 `aoci-chorus`；任务卡/文档固定示例 |
| 索引污染/超大 | 把 artifacts/node_modules/PDF 纳入 | §4 排除清单 + scan `--dry-run` 先核对 + `verify` 检查 |
| 密钥泄露 | `.env` 被索引 | 显式 exclude + 接入后抽查（`aoci_search` 搜敏感片段/路径）；不打印/不提交 key |
| 多写者冲突 | 两人同时 maintain | Indexer 独占写；其他成员只读；维护窗口 Lead 排期 |
| baseline 误覆盖 | `scan --force` 抹掉 drift | 严禁首次后 `--force`；drift 走 verify/maintain；回滚用 git |
| 认知状态夸大 | Agent 声称“完整掌握 Chorus” | 按 AOCI 合同如实报告 cognition_state（uncertain/stale 不说完整） |
| 升级不兼容 | aoci 版本升级改变索引格式 | 锁定版本；升级前在 artifacts 探针验证；升级后重跑 verify |

## 9. 待用户/Lead 裁决

| # | 问题 | 本提案建议 |
|---|---|---|
| Q1 | 实例命名与注册：`aoci-chorus`（新增）是否可接受？ | 是；现有两个实例不动 |
| Q2 | 仓库内首次 `init` 是否按 §3.2 先探针、由 Lead 指定单人执行？ | 是；避免 AGENTS.md 意外改动 |
| Q3 | Scope 排除边界（尤其 `research/archive`、`tool/covenant`、`.chorus` 运行数据）是否按 §4？ | 是；执行时以 `scan --dry-run` 结果复核 |
| Q4 | AOCI owner/Indexer 人选（Lead 指派 1 人，独占写）？ | 建议架构/索引 owner；登记 `team/module-owners.md` |
| Q5 | 首次索引粒度：模块级条目优先，文件级只对根级契约？ | 是（对齐 0015） |
| Q6 | `AGENTS.md` 若被 init 修改：保留（Lead 批准的等价规则）还是回滚？ | 默认回滚，由 Lead 决定是否手工补等价条款 |
| Q7 | 是否把 `aoci-chorus` 的 verify/status 纳入后续 gate（如里程碑验收）？ | 是，里程碑人工执行；不阻塞每次提交 |

## 10. 后续任务映射（plan D 编号）

| 计划项 | 内容 | 优先级 | 依赖 |
|---|---|---|---|
| D43 | AOCI 独立 Chorus 实例：探针 → `init` → scope/排除 → `scan` baseline → `.aoci` git 边界 → owner/回滚预案（人工执行） | P1 | 用户授权（已有）；Lead 指派 owner；本提案 Q1–Q4 |
| D44 | `aoci-chorus` MCP 注册 + 首次索引（overview/maintain/update 批次 + verify） + 文档分工与索引链接 | P1 | D43；现有实例保持不动 |

> 父项：D37（AOCI 接入 Chorus）保留为总项；D43–D44 是其**可执行前置/细化**，D37 在两者完成后再标记完成。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初始化提案：现状事实、独立实例方案、初始化步骤、scope/排除、首次索引、owner/维护、验收、风险与 Q1–Q7（todo-curator，task-45）。 |
