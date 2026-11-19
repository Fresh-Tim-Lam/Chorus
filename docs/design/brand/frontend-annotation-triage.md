# 批注 Triage 协议（design-lead 归口）

> **用途**：修正流程——**批注不由 Lead 自己看/判断/修 UI**。Lead 只负责路由、排期、验收；design-lead 负责 triage/verdict/设计任务；visual-designer 负责视觉资产；dev-implementer 只按 design task 实现；slow-leader 负责架构。本文定义批注来源、字段、角色边界、状态回写、当前批注归口，以及如何避免 Lead 再手读。
> **目标读者**：Lead、design-lead、visual-designer、dev-implementer、slow-leader、dev-reviewer。
> **关联文档**：[`README.md`](README.md)（品牌索引）、[`frontend-shell-vscode.md`](frontend-shell-vscode.md)（task-80，7 nav/VS Code Shell/多工作区）、[`frontend-sessions.md`](frontend-sessions.md)（task-77）、[`frontend-files-layout-options.md`](frontend-files-layout-options.md)（task-75）、[`../../../docs/architecture/multi-workspace.md`](../../../docs/architecture/multi-workspace.md)（task-81）、[`../../../src/daemon/annotations/dev-annotation-store.ts`](../../../src/daemon/annotations/dev-annotation-store.ts)（append-only/tombstone）、[`../../../AGENTS.md`](../../../AGENTS.md)（L6/L12）。
> **状态**：**P0 流程规范（2026-11-19，task-82）**；只写 `docs/design/brand/`，不改 src/资产、不 commit；本任务只读批注，**不写 annotation store**。
> **task-106 更新（2026-11-19）**：最小壳（Workspace + Agent Architecture、动态 tabs/分屏）取代 task-80 的 7 nav/多工作区 switcher。当前表 §6 是 task-82 历史归口；下一批 triage 映射以 [`frontend-minimal-shell.md`](frontend-minimal-shell.md) 为准：#1 Files 导航/#2 根节点由 task-106 承接；#3 多工作区列表退 P1（task-81），不在 P0 最小壳。状态仍不硬删。

## 0. 一页结论

- **唯一 triage 入口**：Lead 把“批注批次”作为设计任务派给 design-lead；Lead 不解释 UI、不改 UI、不裁决布局。
- **design-lead 读数据**：`.chorus/dev-annotations.jsonl` 或 `GET /api/dev/annotations`，按 id 折叠 last-write、只看 `status=open`；每条输出分类/严重度/证据/verdict/目标任务/是否需用户拍板/状态。
- **verdict 只有设计组能给**：`accept / duplicate / defer / invalid / fixed-by-lead-temp / needs-user`；Lead 只按 verdict 路由，dev 只按 UI-* 任务实现，visual 只做资产，slow-leader 只做架构。
- **状态回写**：只 append `PATCH`（`expectedRevision` + `status`/`note`），不硬删日志；`resolved` 表示已验收，`deleted` 表示无效/重复/无动作的 tombstone；Lead/板主按 design verdict 机械回写，不自行改判。
- **当前 3 条 open**：Files 导航 → `task-84`（task-80 已 approve；7 nav/Files 顶级实现）；根节点“Chorus”点不了 → `task-84`（Files 树回归验收；Lead 临时修待补测试）；工作区列表缺失 → `task-85`（+ task-81 架构）；另有 1 条旧 `deleted` 保留 tombstone。

## 1. 角色与边界（RACI）

| 角色 | 做什么 | 不做什么 |
|---|---|---|
| **Lead** | 接收/汇总批注；建 triage 任务；按 design verdict 路由/排期；验收任务 evidence；按表回写 annotation status；不阻塞在 UI 细节 | **不读 UI 代码/截图做设计判断；不自行改布局/样式；不直接修批注涉及 UI；不替设计组给 verdict** |
| **design-lead** | triage 全量 open 批注；分类/严重度/证据/verdict；映射 UI-* 或 architecture task；标注需用户拍板；更新 triage 文档；对 UI 验收负责 | 不实现 src/资产；不硬删 annotation；不重复建任务；不越过用户拍板改方向 |
| **visual-designer** | 按 design task 出视觉资产（图标/插画/视觉稿）；被 triage 判定为视觉资产的问题才接 | 不 triage 交互/布局；不改 src；不自行扩大资产范围 |
| **dev-implementer** | 按 design task / UI-* 实现；补测试；提供验收证据；**不自行解释设计意图** | 不自行改设计；不把 bug 修成“另一个设计”；不关闭未验收批注 |
| **slow-leader** | 架构级批注（多工作区、daemon 生命周期、API/数据边界）先出架构方案 | 不直接定 UI；不替 design-lead 做交互 verdict |
| **用户** | 对 design-lead 标注 `needs-user` 的问题拍板（如 7 nav vs activity bar、daemon 重启、P0 添加/移除） | — |
| **dev-reviewer** | 独立评审（可选）；不替代 design verdict | 不 triage 设计 |

## 2. 批注来源与数据契约

- **文件**：`.chorus/dev-annotations.jsonl`（append-only；dev 批注板自动保存，无导出）。
- **API**：
  - `GET /api/dev/annotations` → `{annotations, skippedLines, missing}`（不按 status 过滤；客户端过滤 open）；
  - `POST /api/dev/annotations`（板创建；本协议不写）；
  - `PATCH /api/dev/annotations/:id` body `{expectedRevision, status?, note?, text?, selector?}`；409 revision conflict；404；400。
- **schema**：`chorus/dev-annotation/v1`；字段：`id/revision/createdAt/updatedAt/selector/tag/testid/dataPath/dataNav/text/note/rect/viewport/route/url/status`；status `open|resolved|deleted`。
- **折叠**：同 id 多次 revision 以最后一条为准；`deleted` 不硬删，保留 tombstone；坏行跳过计数，不白屏。
- **安全**：批注只存 selector/text/note 等 UI 元数据，不应写 key/secret/完整文件内容；triage 文档不复制敏感 URL/凭据；`url` 可能含 query，展示前脱敏。
- **只读原则**：design-lead 读 JSONL/API，不在本任务写 store；状态回写由 Lead/板主按表执行（§5）。

## 3. 每条批注的 triage 字段（固定）

| 字段 | 取值/规则 |
|---|---|
| `annotation_id` | `ann-...`；多 revision 用当前 revision |
| `status_in` | `open` / `resolved` / `deleted`（triage 只看 open；旧条只归档） |
| `classification` | `bug` / `layout` / `interaction` / `copy` / `data` / `architecture` / `duplicate` / `defer` |
| `severity` | `blocker` / `high` / `medium` / `low`（附 P0/P1/P2；blocker 仅当核心流程不可用） |
| `evidence` | selector/testid/dataNav/route/note/revision；必要的源码/commit/任务链接；只写可核验项，不凭感觉 |
| `design_verdict` | `accept`（要修/要做）/ `duplicate`（已被现有任务覆盖）/ `defer`（有效但 P1/P2）/ `invalid`（误报/测试/无动作）/ `fixed-by-lead-temp`（已临时修，待归属/回归）/ `needs-user`（必须拍板） |
| `target` | 现有 `task-*` / `UI-*` / `docs/architecture/*`；**不重复建任务**；无目标才新建，且写明为何不能映射 |
| `owner` | dev-implementer / visual-designer / slow-leader / design-lead / Lead（路由） |
| `needs_user` | `yes/no`；yes 必须给问题、默认推荐、影响 |
| `writeback` | `keep-open` / `resolve-after` / `delete-tombstone` / `note-only`；附 PATCH 建议 |
| `acceptance` | 验收标准（可见行为/键盘/ARIA/testid/测试/截图）；dev 必须能执行 |
| `status` | triage 后状态：`open`（待实现）/ `resolved`（已验收）/ `deleted`（tombstone） |

## 4. Triage 流程（Lead 不再手读）

1. **Lead 建任务**：标题“批注 triage 批次 N”，owner=design-lead，write_scopes=`docs/design/brand/`；描述只给“读 open 批注并 triage”及 annotation IDs/数量，不贴 UI 判断。
2. **design-lead 读取**：GET/JSONL → 折叠 → 过滤 open → 去重（查本文件历史行/任务映射）→ 逐条填 §3。
3. **设计判断**：能映射现有任务就 `duplicate`；需要改 UI → `accept` + 目标 UI 任务（不新建若已有）；需用户拍板 → `needs-user`；架构问题 → slow-leader/task-81（不自行做架构）。
4. **输出**：更新本文件“当前批次”表 + README 索引；给 Lead 摘要（分类表/映射/待拍板）。
5. **Lead 路由**：只按 `target/owner` 派 dev/visual/slow-leader；只按 `writeback` 回写 annotation status；不重新解释 `design_verdict`。
6. **验收**：dev 交 evidence + 测试；design-lead 对 UI 行为签收（可要求截图/键盘/ARIA）；Lead 验收任务 evidence；然后 Lead/板主 PATCH `resolved`（附 triage id/task/verdict）。
7. **改判**：发现新信息 → 新 triage 任务/新 revision，不覆盖旧结论；annotation 只 append revision，不删除历史。

**Lead 的最小动作**：建 triage 任务 → 等 verdict → 派任务 → 验收 evidence → 按表 PATCH。Lead 不需要打开 UI/读代码判断“对不对”。

## 5. 状态回写（resolved / deleted / tombstone）

- **不硬删**：任何情况下不物理删除 `.chorus/dev-annotations.jsonl` 行；`deleted` 只是 tombstone（保留 selector/text/note/route 供审计）。
- **`resolved`**：仅当目标 UI/architecture 任务验收通过，或 `fixed-by-lead-temp` 已补回归测试；PATCH：
```json
{
  "expectedRevision": 1,
  "status": "resolved",
  "note": "triage task-82; verdict=...; impl=UI-14; verified=...; evidence=<commit/test>"
}
```
- **`deleted`**：仅 `invalid`/`duplicate`/无动作；PATCH `status:"deleted"` + note 写原因/triage id；不得用于“已修”。
- **`keep-open`**：目标任务未完成；不改 status，等验收后回写。
- **并发**：`expectedRevision` 必须用 triage 时读取的 revision；409 时重读最新 revision，不覆盖别人更新。
- **谁写**：Lead 或 annotation 板主（机械执行 design 表）；design-lead 不在本任务写 store；dev 不自行关闭批注。
- **防冒领**：一个 annotation 只能对应一条 triage 行；重复 PATCH 用 note 追加关联任务；不重复建 UI 任务。

## 6. 当前批次（2026-11-19，task-82）

> 只读 `GET /api/dev/annotations`/`.chorus/dev-annotations.jsonl`；以下 triage 结论不修改 src/资产/annotation store。
>
> **task-80 已 approve（commit `6fad6e7`）**：7 nav/Files 顶级/无 activity bar P0 已拍板；实现任务 `task-84`（Shell+Files 顶级）与 `task-85`（多工作区 IPC/切换 UI，依赖 task-81/84）。本表只做归口，不重复建任务。

| # | annotation | status_in | classification | severity | evidence | design_verdict | target / owner | needs_user | writeback | acceptance |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `ann-mwnadyf2-99bd4e87` rev1 | open | interaction + layout | high (P0) | selector `...workspace-mode-bar > button...is-active`; testid `files-mode-files`; route `#/workspace/files`; note“怎么还是采用这种导航方式查看文件” | **duplicate**（task-80 已 approve；由 task-84 实现 7 nav/Files 顶级） | `task-84`（task-80 UI-21）；dev-implementer | no（Q1 已拍板：7 nav） | keep-open（task-84 验收后 resolved） | 7 nav 中 Files/Workspace 同级；`#/workspace/files`→`#/files`；不再有 mode 条 |
| 2 | `ann-mwnae5q0-c3518e1a` rev1 | open | bug + interaction | high (P0) | selector `...file-tree > div.file-tree-row.is-focused`; testid `file-tree-root`; route `#/workspace/files`; note“这个都点不了”；commit `18b5664`（Lead 临时修） | **fixed-by-lead-temp**（已修，待 task-84 回归/归属验收） | `task-84`（Files 树回归；task-75 UI-14 行为标准）；dev-implementer 补测试 | no | resolve-after（回归通过后 resolved） | 根行 click 展开/折叠；保持 focus；Enter/Space 同效；不打开文件；回归测试；不要求根行 selected 样式 |
| 3 | `ann-mwnafv0h-1cac3e15` rev1 | open | architecture + interaction | high (P0) | selector `aside.sidebar > p.workspace-line`; testid `workspace-label`; route `#/timeline`; note“工作区列表都没做” | **accept**（需多工作区；不是单 label） | `task-85`（UI/注册表/IPC 实现）；架构 `task-81` | yes：切换 daemon 重启、P0 添加/移除（Q2/Q3） | keep-open（task-85 验收后 resolved） | workspace switcher 最近列表/当前项/添加；切换显式 daemon 重启；活跃任务阻止；失败保留；无假即时切换 |
| 4 | `ann-mwn9z6au-b490f57d` rev1–4 | deleted | invalid/duplicate | low | Decisions nav span; 历史 rev1 open→rev2–3 resolved→rev4 deleted；note“无” | **invalid**（无 design 动作） | 无（保留 tombstone） | no | delete-tombstone（已 deleted，不变） | 不新增任务；不物理删除 JSONL |

### 6.1 归属/验收备注

- **#2 根节点 bug**：Lead 已直接提交 `18b5664`（“make the file-tree root toggleable”），修了空 path 提前 return；该提交是**临时修复**，归属仍为 **dev-implementer 的实现范围 + design-lead 的交互验收**，不是 Lead 的设计裁决。后续 dev 在 UI-14 补回归测试（root click/keyboard/focus），design-lead 按 §6 验收后 Lead/板主 PATCH resolved。**不再由 Lead 继续改 UI**。
- **#1 Files 导航**：task-80 已 approve（commit `6fad6e7`），由 `task-84` 实现 7 nav/Files 顶级；不新建任务。7 nav vs activity bar 的问题已拍板（7 nav），不再向用户重复提问。
- **#2 根节点 bug**：Lead 已直接提交 `18b5664`（“make the file-tree root toggleable”），修了空 path 提前 return；该提交是**临时修复**，归属仍为 **dev-implementer 的实现范围 + design-lead 的交互验收**，不是 Lead 的设计裁决。`task-84` 补回归测试（root click/keyboard/focus），design-lead 按 §6 验收后 Lead/板主 PATCH resolved。**不再由 Lead 继续改 UI**。
- **#3 工作区列表**：UI/IPC/注册表实现归 `task-85`；架构/daemon 生命周期归 `task-81`（slow-leader）。两者完成前不 resolved；用户需拍板 daemon 重启与 P0 添加/移除（Q2/Q3）。
- **#4 旧条**：保留 `deleted` tombstone，不重新打开；若再次出现同类，按新 annotation revision triage。

## 7. 用户仍需拍板（来自 task-80，triage 只引用不重问）

| # | 问题 | 状态/默认 | 影响批注 |
|---|---|---|---|
| Q1 | 6→7 nav 还是 activity bar + nav？ | **已拍板：7 nav / 无 activity bar P0**（task-80 approve，commit `6fad6e7`） | #1 Files 导航；task-84 |
| Q2 | workspace 切换是否允许 daemon 重启（活跃任务阻止、空闲显式确认）？ | **待拍板**；推荐允许；不伪造即时切换；失败保留 | #3 工作区列表；task-85 / task-81 |
| Q3 | P0 是否做添加/移除？ | **待拍板**；推荐做添加（原生目录选择+校验）；移除 P1 | #3 工作区列表；task-85 |

## 8. 批次模板（Lead 可直接复用）

```text
任务：批注 triage 批次 <N>
owner：design-lead
write_scopes：docs/design/brand/
输入：GET /api/dev/annotations（只读）；open IDs（如有）
输出：本文件新增/更新批次表；分类/严重度/证据/verdict/target/needs_user/writeback；README 索引
约束：不改 src/资产；不硬删 annotation；不重复建任务；不替用户拍板
```

**设计组返回给 Lead 的最小摘要**：`open 总数 / 分类计数 / 映射任务列表 / needs_user 问题 / 建议 PATCH 状态`。Lead 不再追问“这个 UI 为什么这样”，只按 verdict/任务路由。

## 9. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-19 | v0.1 | 首版：triage 角色/字段/流程/状态回写；当前 4 条批注归口（3 open + 1 deleted）；Q1–Q3 | design-lead |
| 2026-11-19 | v0.2 | task-80 approve（7 nav 已拍板）；实现任务 task-84/85 已建；当前批注映射从设计 task 改为实现 task；Q1 标已拍板，Q2/Q3 待拍板 | design-lead |
