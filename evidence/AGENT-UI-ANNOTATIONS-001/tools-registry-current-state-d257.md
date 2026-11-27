# T-0058：tools registry 现行字段已同步 D-255/D-256（D-257）

> **用途**：登记 D-257 把 `team/tools.json` 的现行字段值/语义同步到 D-255（能力类别取组级身份）与 D-256（单容器 accordion），消除「ADR 已改、registry 仍写旧语义」的双权威。
> **裁决**：[`../../todo/decisions.md`](../../todo/decisions.md) D-255 / D-256 / D-257；用户原话与缺口留痕 [`tools-accordion-and-capability-group-d255-d256.md`](tools-accordion-and-capability-group-d255-d256.md)；ADR 现行节 [`../../docs/design/0029-tool-registry.md`](../../docs/design/0029-tool-registry.md) R30–R35 + 文末「附录：D-257 注册表字段同步落地记录（T-0058）」。
> **任务**：T-0058（mode=standard；派发见 `team/dispatch-log.jsonl` 的 `lead-spawn` T-0058 行）。本证据**不**关闭 T-0058、**不**改变任何任务状态。
> **状态**：注册表 / ADR 的设计证据（created 2026-11-27）；**非实现证据、非验收证据**。L5 真实 GUI / L6 用户点检未做；不替代评审或 R1 门禁。

## 1. 变更文件（本轮白名单，仅三处）

| 文件 | 变更 |
|---|---|
| `team/tools.json` | 现行字段值/语义同步：能力类别改组级派生、布局改单容器 accordion、诚实态按单容器重述；`schema` 仍 `chorus/tool-registry/v2` |
| `docs/design/0029-tool-registry.md` | 仅 append-only 更正：变更记录一行 + 文末「附录：D-257 注册表字段同步落地记录（T-0058）」；R1–R35 与历史正文逐字未改 |
| `evidence/AGENT-UI-ANNOTATIONS-001/tools-registry-current-state-d257.md` | 本文件（新建） |

未改：`src/**`、`tests/**`、任何 CSS、`todo/**`（含 `decisions.md` 与任务状态）、`.chorus/tasks/board.jsonl`、`team/agent-bindings.json`、`team/roles/manifest.json`、既有证据文件、任何索引（含 `docs/design/README.md`、`evidence/AGENT-UI-ANNOTATIONS-001/README.md`）、AOCI 索引。

> 工作区中同时存在的其它改动属其他成员在飞任务，本轮未触碰、未 staged、未提交。

## 2. 字段同步（D-257 逐项）

| 现行字段 | 旧值（已删除/改写） | 新值 |
|---|---|---|
| `declaredDetailFields.fieldContract[capabilityCategory].sourcePath` | `tools[].tags.capability` | `tools[].granularity + tools[].parent / tools[].name (group-level derivation)` |
| 同上 `.derivation` | 无 | 四分支：`operation` → parent 组名去 `chorus.` 前缀；`group` → 自身名去前缀；`primitive` → `primitive`；`unresolved` → `未记录`，不回退细项串 |
| 同上 `.notSource` | 无 | 显式排除 `tools[].tags.capability`（保留但不渲染进该字段） |
| `uiModel.layout.type` | `two-column` | `single-container-accordion` |
| `uiModel.honestStatesTwoColumn` | 双栏 left/right 四态 | 删除该字段；改为 `uiModel.honestStates`（单容器四态 + `stateModel.expandedGroupId`：每 mount 一份、初始 `null`、至多一组展开、点 tool 只开详情） |
| `uiModel.counting.groups` / `derivedExample.leftGroups` | 左栏组数 / `leftGroups` | 容器顶层按钮数 / `topLevelButtons` + `groupBadges`（D-234 计数语义不变） |
| `uiModel.counting.history`、`hierarchy.note`、`thirdRevision.reviewGapFixes.V8` | 含现行「左栏/双栏」措辞 | 删除或改为带 SUPERSEDE 的历史标注 |

- **L13**：旧字段值直接替换，不保留隐藏双栏 wrapper、别名 data-attribute、兼容 shim 或双语义；历史只在 ADR 0029 R10/R18/R21.1/R30–R33 与本证据/supersede 留痕（不变量 L13）。
- **schema 不升版**：仍 `chorus/tool-registry/v2`——本次是字段值/语义同步，非新增全局结构（D-249 先例）；不升版不等于豁免 R1。
- **不变项**：13 条 `id` / `granularity` / `riskLevel` / `escalation` / `autoAuthorize` / `tags.capability` 逐字段未改；13 条 `verification` 全 `declared`；批准语义（绑定时提审、调用时按已批准绑定放行）与四态集合不变；`tools[]` 本体未改。

## 3. 机器核验（本轮亲跑，PASS）

在仓库根 `D:\AAA_Project\Chorus` 执行。

### 3.1 JSON 解析 + 现行字段语义断言

```powershell
$code = @'
import json, io
d = json.load(io.open("team/tools.json", encoding="utf-8"))
t = d["tools"]; u = d["uiModel"]; c = d["declaredDetailFields"]["fieldContract"]
cap = [f for f in c if f["key"] == "capabilityCategory"][0]
print("PARSE=PASS schema=%s tools=%d declared=%d" % (d["schema"], len(t), sum(x["verification"]=="declared" for x in t)))
print("layout_type=%s" % u["layout"]["type"])
print("honestStates_present=%s old_field_present=%s" % ("honestStates" in u, "honestStatesTwoColumn" in u))
print("cap_sourcePath=%s" % cap["sourcePath"])
print("cap_derivation_branches=%s" % sorted(cap["derivation"].keys()))
print("cap_notSource=%s" % cap["notSource"])
print("counting_leftGroups_present=%s layout_left_present=%s" % ("leftGroups" in u["counting"]["derivedExample"], "left" in u["layout"]))
print("state_model=%s" % u["honestStates"]["stateModel"]["expandedGroupId"])
print("noCompatShim=%s" % u["layout"]["noCompatShim"])
print("field_count=%d authority_ok=%d exec_ok=%d missing_ok=%d" % (len(c), sum(f["authority"]=="declared" for f in c), sum(f["executionClaim"] is False for f in c), sum(f["missing"]=="\u672a\u8bb0\u5f55" for f in c)))
'@
$code | python -
```

实测输出：

```text
PARSE=PASS schema=chorus/tool-registry/v2 tools=13 declared=13
layout_type=single-container-accordion
honestStates_present=True old_field_present=False
cap_sourcePath=tools[].granularity + tools[].parent / tools[].name (group-level derivation)
cap_derivation_branches=['group', 'operation', 'primitive', 'unresolved']
cap_notSource=tools[].tags.capability (retained unchanged for binding/capability filtering only, never rendered into this field)
counting_leftGroups_present=False layout_left_present=False
state_model={'type': 'string|null', 'initial': None, 'maxExpandedGroups': 1}
noCompatShim=True
field_count=5 authority_ok=5 exec_ok=5 missing_ok=5
```

### 3.2 不可变六元组比对 + diff 卫生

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

### 3.3 仓库回归检查

```powershell
pnpm test
```

实测：`Test Files 161 passed (161)` / `Tests 1158 passed (1158)`（vitest 2.1.8，6.18s；仅既存 sourcemap / 测试性 missing-icon 的 stderr 警告，无失败）。

> 注：在部分 Windows shell 中 `Get-Content -Raw` 可能按非 UTF-8 解码，导致中文等值比较假失败；3.2 用 `[System.IO.File]::ReadAllText(..., UTF8)` 规避。3.1 直接以 Python `encoding="utf-8"` 读取。

## 4. R1 门禁与边界声明

- **字段语义变更 ⇒ R1**：Lead 亲跑门禁（`pnpm test` / `typecheck` / `build` / `check`），执行者自报不算验收（不变量 L2、验收 L0–L6）；本证据只跑了 JSON 解析/语义断言、不可变元组比对、`git diff --check` 与 `pnpm test`，**不**代替 Lead 的 `typecheck` / `build` / `check`。
- **实现仍缺**：D-255（能力类别组级归一）与 D-256（单容器 accordion）的产品代码/CSS/测试改写属后续实现任务；本轮 `src/**` 仍为双栏，`markup.js` 仍从 `tags.capability` 渲染，须由实现任务按 0029 R30–R35 革命式替换。
- **测试债**：`tests/unit/t0051-declared-detail-fields.test.ts` 第 63 行仍断言能力类别 = `tool.tags.capability.join(' / ')`（D-248 实现期口径）；D-255 实现任务须同步改写该断言，当前全绿只代表未实现前无回归。
- 本文是注册表 / ADR 的设计证据，**不是实现证据、不是评审 verdict、不是 L5/L6 通过证明**；未提升任何 `verification`、未创建或修改任何绑定。
- D-255 / D-256 / D-257 未因本证据关闭；T-0058 未标记完成；关闭权与验收权不在本执行者。

## 5. T-0059：schemaChange.supersedes 陈旧现行陈述更正（append-only）

> 本节为 T-0059 / D-257 的追加更正记录；§1–§4 逐字未改。T-0059 仅改 `team/tools.json` 的 `declaredDetailFields.schemaChange.supersedes` 现行值并追加本节；**不**关闭 T-0058 / T-0059、**不**改任何任务状态、**不**升 schema、**不**动 13 条 `tools[]` 本体与不可变字段。

- **被更正的 T-0049 additive 历史（SUPERSEDED，仅留痕）**：`declaredDetailFields.schemaChange.supersedes` 原值 = `无：未替换或删除任何既有字段；既有 13 条 id / granularity / riskLevel / escalation / autoAuthorize 逐字段不变`。该陈述只对 T-0049 的两次**新增**（`tools[].usage` 声明对象、顶层 `declaredDetailFields` 契约块）成立；对 T-0058 已不成立。此处按不变量 L13 仅作 superseded history 保留，不再作为现行配置生效。
- **失效原因**：T-0058（D-257）确有既有字段被删除/改写——删除 `uiModel.honestStatesTwoColumn`、把 `uiModel.layout.type` 由 `two-column` 改写为 `single-container-accordion`、把 `capabilityCategory` 来源改写为组级身份派生（原 `schemaChange.supersedes` 声称「未替换或删除任何既有字段」与现行注册表自相矛盾）。
- **更正后的现行值**：`schemaChange.supersedes` 现明确命名 D-255 / 0029 R30（能力类别组级派生取代 `tags.capability` 直接渲染）、D-256 / 0029 R31（单容器 accordion 与诚实态替换双栏字段）、D-257（T-0058 将上述字段值/语义同步进注册表）的 supersession；T-0049 的 additive-only 历史仅在本节与 ADR 0029 留痕。
- **未变项**：`schema` 仍 `chorus/tool-registry/v2`；13 条 `id` / `granularity` / `riskLevel` / `escalation` / `autoAuthorize` / `tags.capability` 逐字段不变；`schemaChange.changes` / `classification` / `schemaVersion` / `bumpRationale` / `gate` 未改；`tools[]` 本体未改。
- **机器核验（T-0059 亲跑）与门禁**：见 §6。本文仍是设计/证据记录，**非**实现证据、**非**验收 verdict、**非** L5/L6 通过证明；R1 门禁（typecheck / build / check）由 Lead 亲跑，执行者自报不算验收。

## 6. T-0059 机器核验（本轮亲跑，逐字输出）

在仓库根 `D:\AAA_Project\Chorus` 执行。设 `PYTHONIOENCODING=utf-8` 规避 Windows 控制台以 cp1252 打印中文时的 `UnicodeEncodeError`（与 §3 末注同类编码问题，非 JSON 解析失败）。

### 6.1 JSON 解析 + schemaChange 现行值 + 不可变六元组比对

```powershell
$env:PYTHONIOENCODING='utf-8'
$code = @'
import json, io
d = json.load(io.open("team/tools.json", encoding="utf-8"))
t = d["tools"]
sc = d["declaredDetailFields"]["schemaChange"]
print("PARSE=PASS schema=%s tools=%d declared=%d" % (d["schema"], len(t), sum(x["verification"]=="declared" for x in t)))
print("schemaChange.supersedes=%s" % sc["supersedes"])
print("schemaChange.classification=%s schemaVersion=%s changes=%d gate_present=%s" % (sc["classification"], sc["schemaVersion"], len(sc["changes"]), bool(sc.get("gate"))))
def s(v):
    return "" if v is None else str(v)
base = [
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
 'chorus.task.claim|operation|high|user-approval-at-binding-time|False|task.claim']
now = ["|".join([s(x["id"]), s(x["granularity"]), s(x["riskLevel"]), s(x.get("escalation")), s(x.get("autoAuthorize")), ",".join(x["tags"]["capability"])]) for x in t]
print("IMMUTABLE_MISMATCH=%d" % len(set(base) ^ set(now)))
'@
$code | python -
```

实测输出（逐字）：

```text
PARSE=PASS schema=chorus/tool-registry/v2 tools=13 declared=13
schemaChange.supersedes=D-255 / 0029 R30（T-0057）— declaredDetailFields.fieldContract[capabilityCategory] 由直接渲染 tools[].tags.capability 改写为组级身份派生；D-256 / 0029 R31（T-0057）— uiModel.layout.type 由 'two-column' 改写为 'single-container-accordion'，uiModel.honestStatesTwoColumn 字段删除、由 uiModel.honestStates 单容器四态取代；D-257（T-0058）— 将上述现行字段值/语义同步进注册表（schema 仍 chorus/tool-registry/v2）。T-0049 的 additive-only 陈述（『无：未替换或删除任何既有字段』）已 SUPERSEDED，仅作为历史保留于证据 tools-registry-current-state-d257.md 第 5 节（append-only）；13 条 id / granularity / riskLevel / escalation / autoAuthorize 逐字段仍不变
schemaChange.classification=R1 schemaVersion=chorus/tool-registry/v2 (no bump) changes=2 gate_present=True
IMMUTABLE_MISMATCH=0
```

### 6.2 diff 卫生

```powershell
git diff --check -- team/tools.json evidence/AGENT-UI-ANNOTATIONS-001/tools-registry-current-state-d257.md
Write-Output "DIFF_CHECK_EXIT=$LASTEXITCODE"
```

实测：无输出，`DIFF_CHECK_EXIT=0`。

> 注：`schemaChange.changes`（两项均为 T-0049 新增）、`classification` / `schemaVersion` / `bumpRationale` / `gate` 逐字未改；`bumpRationale` 所述「新增字段 additive、不升版本号」对 T-0049 的新增仍成立，本次 D-255/D-256/D-257 是字段值/语义同步（D-249 先例），不升版。
