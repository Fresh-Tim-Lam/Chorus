# T-0049：悬浮详情声明字段已落地（D-248）

> **用途**：记录 T-0049 把用户批注「显示信息不够详细，补充工具作用以及 agent 怎么使用」落到 `team/tools.json` 声明字段的设计结果，并固定悬浮详情的渲染契约。
> **裁决**：[`../../todo/decisions.md`](../../todo/decisions.md) D-248（来源拍板 = `team/tools.json` 声明字段）；用户原话留痕 [`multiwindow-and-tool-details-d247-d248.md`](multiwindow-and-tool-details-d247-d248.md)。
> **任务**：T-0049（mode=standard；派发见 `team/dispatch-log.jsonl` 的 `lead-spawn` T-0049 行：`Design tools.json detail fields per D-248`）。本证据**不**关闭 T-0049、**不**改变任何任务状态。
> **状态**：注册表 / ADR 设计证据（created 2026-11-27）；**非实现证据、非验收证据**。L5 真实 GUI / L6 用户点检未做；不替代评审或 R1 门禁。

## 1. 变更文件（本轮白名单，仅三处）

| 文件 | 变更 |
|---|---|
| `team/tools.json` | 新增顶层 `declaredDetailFields` 契约块；为 13 条 `tools[]` 各新增 `usage: { text, basis, verification }` |
| `docs/design/0029-tool-registry.md` | 追加头部 T-0049 标记 + 「五次修订（D-248，T-0049）」R27–R29 + 变更记录行；历史正文保留 |
| `evidence/AGENT-UI-ANNOTATIONS-001/t0049-tool-detail-fields.md` | 本文件（新建） |

未改：`src/**`、`tests/**`、任何 CSS、`todo/**`（含 `decisions.md` 与任务状态）、`.chorus/tasks/board.jsonl`、`team/agent-bindings.json`、`team/roles/manifest.json`、既有证据文件、任何索引（含 `docs/design/README.md`、`evidence/AGENT-UI-ANNOTATIONS-001/README.md`）、AOCI 索引。

> 工作区中同时存在的其它改动属其他成员在飞任务，本轮未触碰、未 staged、未提交。

## 2. 字段设计与权威

| 展示项 | 注册表字段 | 权威 | 缺失 |
|---|---|---|---|
| 工具作用 | `tools[].description` | `declared` | `未记录` |
| 能力类别 | `tools[].tags.capability` | `declared` | `未记录` |
| agent 用法（声明） | `tools[].usage.text`（支撑 `usage.basis` / `usage.verification`） | `declared` | `未记录` |
| 风险含义 | `riskModel.levels[tools[].riskLevel]`（支撑 `tools[].tags.risk`） | `declared` | `未记录` |
| 证据/出处 | `tools[].evidenceRef`（支撑 `source` / `verification`） | `declared` | `未记录` |

- 四项（作用/能力/风险/出处）复用既有声明字段，不新增同义字段，避免双语义（不变量 L13）；唯一新增 per-tool 字段是 `usage`。
- `usage.text` 一律「声明用法：」起首、「非运行调用事实。」收尾；`basis` 逐项列出派生所据的既有声明字段；`verification` 固定 `declared`。内容仅由 `description` / `tags.capability`（粗组另加 `expandsTo`，高风险另加 `riskLevel` / `escalation` / `autoAuthorize` / `riskModel.approvalModel`）派生，**不编造 runtime 使用事实**。
- 来源排除：`team/agent-bindings.json`、运行调用事件、源码 import 列表、MCP server 列表。绑定批准状态、agent 实例、实际调用次数不进入详情。
- 渲染契约：`readOnly=true`、`noExecutionClaim=true`、`noAgentBindingsSource=true`、`missingValue=未记录`、schema 未声明亦显示 `未记录` 且不生成占位；沿用 `cvn-kv` 键值对结构；`evidenceRef` 走 `redactEvidencePath` 去主机化。本轮只定契约，不改 `markup.js` 与 CSS。

## 3. R1 边界

- **字段语义变更 ⇒ R1**：新增 `tools[].usage` 与顶层 `declaredDetailFields` 属 schema 语义变更，按 D-248 与不变量 L10/L13 显式登记，**Lead 亲跑门禁**；执行者自报不算验收（不变量 L2、验收 L0–L6）。
- **不升版本号**：按 T-0028 先例，additive、非破坏性、无双语义，旧 reader 忽略未知字段不产生现行双义，故 schema 仍 `chorus/tool-registry/v2`；不升版不等于豁免 R1。
- **不变项（逐字段比对，mismatch=0）**：13 条 `id` / `granularity` / `riskLevel` / `escalation` / `autoAuthorize` / `tags.capability` 与基线一致；13 条 `verification` 全为 `declared`；批准语义（绑定时提审、调用时按已批准绑定放行）未变；`tools[]` 本体因新增 `usage` 而变化属预期。
- **禁止**：不得把任何条目提升为 `runtime-verified`；不得声称「显示了 agent 实际调用过的 tools」；不得把 agent-bindings 当本轮来源；不得实现拦截/审批流。

## 4. 机器核验（本轮亲跑，PASS）

### 4.1 结构 / 计数 / 契约（Python 3.12.4，UTF-8 显式读取）

在仓库根执行（heredoc 经 stdin 传入，避免 shell 引号与编码歧义）：

```powershell
$code = @'
import json, io
d = json.load(io.open("team/tools.json", encoding="utf-8"))
t = d["tools"]; c = d["declaredDetailFields"]
p = "\u58f0\u660e\u7528\u6cd5\uff1a"; s = "\u975e\u8fd0\u884c\u8c03\u7528\u4e8b\u5b9e\u3002"; m = "\u672a\u8bb0\u5f55"
print("parse=PASS schema=%s tools=%d declared=%d usage=%d" % (d["schema"], len(t), sum(x["verification"]=="declared" for x in t), sum(bool(x.get("usage",{}).get("text")) for x in t)))
print("usage_prefix_ok=%d suffix_ok=%d verify_ok=%d basis_ok=%d" % (sum(x["usage"]["text"].startswith(p) for x in t), sum(x["usage"]["text"].endswith(s) for x in t), sum(x["usage"]["verification"]=="declared" for x in t), sum(len(x["usage"]["basis"])>0 for x in t)))
fc = c["fieldContract"]
print("contract=%d authority_ok=%d no_exec_ok=%d missing_ok=%d" % (len(fc), sum(f["authority"]=="declared" for f in fc), sum(f["executionClaim"] is False for f in fc), sum(f["missing"]==m for f in fc)))
r = c["renderingContract"]
print("readonly=%s no_exec=%s no_bindings=%s missing_ok=%s r1=%s bump=%s" % (r["readOnly"], r["noExecutionClaim"], r["noAgentBindingsSource"], r["missingValue"]==m, c["schemaChange"]["classification"], c["schemaChange"]["schemaVersion"]))
'@
$code | python -
```

实测输出：

```text
parse=PASS schema=chorus/tool-registry/v2 tools=13 declared=13 usage=13
usage_prefix_ok=13 suffix_ok=13 verify_ok=13 basis_ok=13
contract=5 authority_ok=5 no_exec_ok=5 missing_ok=5
readonly=True no_exec=True no_bindings=True missing_ok=True r1=R1 bump=chorus/tool-registry/v2 (no bump)
```

### 4.2 不可变六元组比对

```powershell
$raw = [System.IO.File]::ReadAllText('team/tools.json', [System.Text.Encoding]::UTF8)
$j = ConvertFrom-Json -InputObject $raw
$base = @(
'primitive.read|atomic|low|||filesystem.read',
'primitive.write|atomic|medium|||filesystem.write',
'primitive.edit|atomic|medium|||filesystem.edit',
'primitive.grep|atomic|low|||text.search',
'chorus.evidence|group|medium|||evidence.read,evidence.append',
'chorus.evidence.read|operation|low|||evidence.read',
'chorus.evidence.append|operation|medium|||evidence.append',
'chorus.decision|group|high|||decision.create,decision.wait',
'chorus.decision.create|operation|high|user-approval-at-binding-time|False|decision.create',
'chorus.decision.wait|operation|medium|||decision.wait',
'chorus.task|group|high|||task.create,task.claim',
'chorus.task.create|operation|high|user-approval-at-binding-time|False|task.create',
'chorus.task.claim|operation|high|user-approval-at-binding-time|False|task.claim')
$now = @($j.tools | ForEach-Object { "{0}|{1}|{2}|{3}|{4}|{5}" -f $_.id, $_.granularity, $_.riskLevel, $_.escalation, $_.autoAuthorize, ($_.tags.capability -join ',') })
Write-Output "IMMUTABLE_MISMATCH=$(@(Compare-Object $base $now).Count)"
git diff --check -- team/tools.json docs/design/0029-tool-registry.md
Write-Output "DIFF_CHECK_EXIT=$LASTEXITCODE"
```

实测：`IMMUTABLE_MISMATCH=0`、`DIFF_CHECK_EXIT=0`。

> 注：在部分 Windows shell 中 `Get-Content -Raw` 可能按非 UTF-8 解码，导致中文等值比较假失败；上面 4.2 用 `[System.IO.File]::ReadAllText(..., UTF8)` 规避。4.1 直接以 Python `encoding="utf-8"` 读取，不受该问题影响。

## 5. 边界声明

- 本文是注册表 / ADR 的设计证据，**不是实现证据、不是评审 verdict、不是 L5/L6 通过证明**。任何「悬浮详情已显示这些字段」「字段可读/可点击」的结论必须由后续实现、L5 真实 GUI 截图/日志与 L6 用户点检支撑；Agent 自报不算验收。
- D-248 未因本证据关闭；T-0049 未标记完成；R1 门禁由 Lead 亲跑；验收与关闭权不在本执行者。
- 新增 `usage` 为声明意图陈述，不代表任何 agent 曾实际使用或调用对应工具；本轮未提升任何 `verification`，未创建或修改任何绑定。
