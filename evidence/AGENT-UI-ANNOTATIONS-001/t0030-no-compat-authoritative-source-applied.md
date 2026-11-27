# T-0030：权威源革命式替换已落地（D-237 / 不变量 L13）

> **用途**：记录 T-0030 把 `team/tools.json` 中设计期的权威源标记直接改写为现行事实的执行结果。
> **依据**：D-237（[`../../todo/decisions.md`](../../todo/decisions.md)，用户 2026-11-27：“我们不做兼容，一律革命式”；原话留痕 [`tool-registry-no-compat-d237.md`](tool-registry-no-compat-d237.md)）；[`../../AGENTS.md`](../../AGENTS.md) 不变量 L13（禁止补丁式设计）；不变量 L10（提交带 `Decision:` / `Why:`）。
> **任务**：T-0030（派发模式 mechanical，见 `team/dispatch-log.jsonl`）。本证据**不**关闭 T-0030，**不**改变任何任务状态。

## 替换前后（革命式，非兼容）

| 字段 | 替换前（设计期） | 替换后（现行事实） |
|---|---|---|
| `bindingModel.authoritativeSource.status` | `DEFINED-PATH-NOT-MATERIALIZED` | `MATERIALIZED` |
| `bindingModel.authoritativeSource.materialized` | `false` | `true` |
| `bindingModel.authoritativeSource.path` | `team/agent-bindings.json` | `team/agent-bindings.json`（不变，权威落点仍为 D-233 / R17） |
| `bindingModel.authoritativeSource.basis` | `D-233/R17 (closes Q15)` | `D-233/R17 (closes Q15); D-237; 不变量 L13` |
| `bindingModel.authoritativeSource` 附加字段 | `historicalNote` + “本轮不创建权威文件”的 `note` | 删除；改为 `schema=chorus/agent-bindings/v1`、`state`、`unboundAgentResolution`，以及一条 `supersedes` 留痕 |
| `roleBindings.authoritativeSource` | `OPEN (Q15) …` | 指向同一现行事实（manifest role toolIds 仅模板；权威 = `team/agent-bindings.json`，materialized） |
| `agentBindings.authoritativeSource` | `OPEN (Q15): per-agent binding store not yet defined` | `MATERIALIZED: team/agent-bindings.json (chorus/agent-bindings/v1), keyed by agent.id` |

按 D-237 / L13：旧标记被删除或直接改写为现行事实；不做兼容 shim、不保留双语义、不以“旧 reader 还需要”为理由。旧状态字串只出现在 `supersedes` 留痕中（L13 允许的历史留痕位置），不再作为现行配置生效。

与 [`team/agent-bindings.json`](../../team/agent-bindings.json) 一致：`status = authoritative-store-materialized-zero-bindings-zero-approvals`、`materialized = true`、`agents = {}`；真实 agent 无绑定落 `unknown + BINDING_ABSENT`，不落 `explicit-none`，不伪造批准。

## 机器核验（本轮执行）

```text
team/tools.json JSON 解析        : PASS (ConvertFrom-Json)
schema                            : chorus/tool-registry/v2（未升版）
tools 条数 / 唯一 id / declared   : 13 / 13 / 13
tools[] 段 SHA-256（前 = 后）     : 206e91cc1a33432022c444ab438020eeacc0adcc2512caa1ec444644ab36163b
bindingModel.authoritativeSource  : status=MATERIALIZED, materialized=true, path=team/agent-bindings.json
现行 DEFINED-PATH-NOT-MATERIALIZED / materialized=false / OPEN (Q15) 标记 : 0（仅 supersede 留痕）
```

`tools[]` 本体逐字节未改；13 条工具仍全部 `verification: declared`，无任何条目被提升为 `runtime-verified`。

## 边界

- 仅写三处：`team/tools.json`、`docs/design/0029-tool-registry.md`（追加 R25–R26 与变更记录行）、本证据短注。
- 未改产品代码、CSS、测试、todo、`todo/decisions.md`、任务状态、`team/roles/manifest.json`、`team/agent-bindings.json`、既有证据、索引或 AOCI 索引。
- 这是注册表/schema 语义决策，不是产品实现证明：L5 真实 GUI 与 L6 用户点检仍未做；T-0024 关闭按 D-222 仍无效。
- T-0030 **未标记完成**；验收与关闭权不在本执行者。

---

## 附：tools[] SHA-256 的可复现命令（N1 结案 / dev-reviewer 复核）

> 本节为 **append-only 证据补录**：只记录可复现方法，不改写上文任何字句；不改产品代码、测试、CSS、config、ADR 正文、决策或任务状态。**T-0030 仍未标记完成。**

### 背景

`REV-T-0030-design-lead.md` 的 N1 曾指出：本证据第 29 行与 ADR-0029 R25 引用的 `tools[]` 段指纹 `206e91cc1a33432022c444ab438020eeacc0adcc2512caa1ec444644ab36163b` 当时无法用常规 JSON 规范化复现（原始 blob 切片、`JSON.stringify`、2 空格 pretty、键排序紧凑/pretty、Python 风格间距均得其他值；Node 原始切片得 `4eab4798…`）。dev-reviewer 复核确认：**该哈希可复现，但只对「原始字节切片 + trim」这一种口径成立**。以下记录精确口径与命令。

### 精确方法

1. 取目标提交的 `team/tools.json` **原始字节**（`git show <ref>:team/tools.json`，不经文本转码或规范化）。
2. 在原始字节中定位字面量 `b'"tools":'` 的起点 `s`，与字面量 `b'"roleBindings":'` 的起点 `e`。
3. 取原始字节切片 `[s, e)`：即从 `"tools":` 起、到 `"roleBindings":` 之前止的 span。
4. 对该 span 做 `bytes.strip()`（去掉首尾 ASCII 空白；此处仅去掉结尾的 LF + 2 个空格，共 3 字节）。
5. 对 **trim 后的原始字节**做 SHA-256，取小写十六进制。

计数口径：未 trim 的 span 为 **7303 个 UTF‑8 字符**；trim 后为 **7300 字符 / 8360 字节**（span 含 1592 个非 ASCII 字节，故字符数 ≠ 字节数）。**产生目标哈希的是 trim 后的 8360 字节**；若误用未 trim 的 7303 字符 span，得到 `3933f945…`，并非引用值。

### 可复现命令（已在 b13b55b 与 7e31fc3 亲跑）

```python
import subprocess, hashlib, sys
ref = sys.argv[1]                                  # 7e31fc3 / b13b55b
b = subprocess.check_output(["git", "show", ref + ":team/tools.json"])
s = b.index(b'"tools":')
e = b.index(b'"roleBindings":')
span = b[s:e].strip()                              # 原始字节切片 + trim
print(len(span), hashlib.sha256(span).hexdigest())
```

在 Chorus 仓库根运行（Python 3.12.4）：

```text
$ python repro.py 7e31fc3
8360 206e91cc1a33432022c444ab438020eeacc0adcc2512caa1ec444644ab36163b
$ python repro.py b13b55b
8360 206e91cc1a33432022c444ab438020eeacc0adcc2512caa1ec444644ab36163b
```

### 结论

| 提交 | `team/tools.json` blob | trim 后字节 | SHA-256 |
|---|---|---|---|
| `b13b55b`（父） | `965c2927de94efdbf93bfc3907c05cd654324bb5` | 8360 | `206e91cc…36163b` |
| `7e31fc3`（本任务） | `c3328981372f54d59815685ce1d93cc7ce194715` | 8360 | `206e91cc…36163b` |

两个提交的 `tools[]` span 字节级完全一致（同哈希），证明 T-0030 革命式替换前后 `tools[]` 逐字节未变；第 29 行引用的哈希值据此**可机器复现**，N1 关闭。上文第 29 行与 ADR-0029 R25 的引用值无需改写。

### 边界

- 仅追加本节到本证据文件；不改产品代码、测试、CSS、config、ADR 正文、决策、任务状态或其他文件。
- 不新增实现或验收声明；**T-0030 未标记完成**，验收与关闭权仍在 Lead。
