# 跨工作区拍板：读取、合并与在线 resolve 契约（P0/P1，修订 v2）

> **用途**：按用户 task-185 纠正：左栏工作区不是“只读名单”，而是**看所有工作区的拍板，并在所属工作区在线时直接拍**。定义 P0 数据路径（Electron main/控制面枚举 workspace root、读各自 `.chorus/decisions.jsonl`、按 `(workspaceId,id)` 包装合并给 renderer）、工作区条与计数、resolve 路由到所属 daemon、离线仅看、错误/并发/风险；**不改 DecisionRecord schema、不重写 journal、renderer 不直接写 JSONL**。只设计，不实现。
> **目标读者**：用户（拍板）、Lead、dev-implementer、design-lead（Decisions 屏）、desktop/control-plane owner、daemon/API owner、dev-reviewer。
> **关联文档**：[`pre-read-decision-pack.md`](pre-read-decision-pack.md)（§4 工作区筛选）、[`../multi-workspace.md`](../multi-workspace.md)、[`../../../src/contracts/decision/protocol.ts`](../../../src/contracts/decision/protocol.ts)、[`../../../src/daemon/decisions/decision-store.ts`](../../../src/daemon/decisions/decision-store.ts)、[`../../../src/daemon/http/decision-routes.ts`](../../../src/daemon/http/decision-routes.ts)、[`../../../src/desktop/`](../../../src/desktop/README.md)、[`../../../.chorus/workspace.json`](../../../.chorus/workspace.json)。
> **状态**：契约 v2（2026-11-21，product-architect，task-181/182/185）；**W2/W8 按用户纠正：控制面聚合、P0 做到“看 + 在线拍”，离线仅看**；W5/W6 细节仍待确认；无 schema/journal 变更。

## 0. 用户纠正（task-185）

> 用户原话：“我不理解，为什么要只读，不就是看不同工作区的拍板吗”

- **撤回“P0 只读名单/只显示名字”**：只读只是**离线降级**，不是产品目标。
- **目标**：左栏工作区条显示所有工作区；选中/全部时可看其 **pending decisions**；在线工作区可直接 `resolve`；离线可看、不可拍。
- **不做**：改 `DecisionRecord` schema、重写 `.chorus/decisions.jsonl`、让 renderer 直接读写 JSONL、服务端跨 root `all` 聚合。

## 1. 事实与约束（2026-11-21）

| 事实 | 证据 |
|---|---|
| `DecisionRecord` 无 `workspaceId`；`/api/decisions` 只服务当前 daemon workspace | [`protocol.ts`](../../../src/contracts/decision/protocol.ts)、[`decision-routes.ts`](../../../src/daemon/http/decision-routes.ts) |
| `DecisionStore` 绑定单 root，读写 `.chorus/decisions.jsonl`（append-only） | [`decision-store.ts`](../../../src/daemon/decisions/decision-store.ts) |
| P0 单活跃窗口/daemon；切换停旧起新；跨区不合并 | [`../multi-workspace.md`](../multi-workspace.md) |
| 当前 `.chorus/decisions.jsonl` 含 22 条 pre-read 决策（另有历史），均属当前 root | 运行数据（2026-11-21 核验） |
| `.chorus/workspace.json` 有 `id/name/root` | [`.chorus/workspace.json`](../../../.chorus/workspace.json) |
| 无应用级工作区注册表/最近列表（规划 P1） | 多工作区文档 |

**硬约束**：
1. **renderer 不得直接写 JSONL**；所有写入走所属 workspace daemon 的 `/api/decisions/:id/resolve`（user-only）。
2. **不改 DecisionRecord schema、不重写 journal**；历史记录无需 `workspaceId`（由读取方包装）。
3. **不伪造**：离线/不可读不得显示假计数/假成功；跨区按 `(workspaceId,id)` 限定。
4. 控制面/主进程是**本地可信读聚合器**，不是新的事实源；decisions 事实源仍是各 root 的 journal。

## 2. 方案总表（W1–W8，修订结论）

| # | 结论 | 备选（审计） | 说明 |
|---|---|---|---|
| **W1** | **P0：读取时包装 `workspaceId`；不改 DecisionRecord，不需要 daemon 盖章**；P1 可选 daemon 创建时盖章持久化 | A record 必填；B 客户端传；**C wrapper 推断（采用）** | 旧记录无需字段；wrapper 的 `workspaceId` 来自该 root 的 `workspace.json`（缺失则用 root 目录名并标 `inferred`） |
| **W2** | **控制面/Electron main 枚举所有已注册 workspace root，读各自 `.chorus/decisions.jsonl`，按 `(workspaceId,id)` 包装合并给 renderer** | A 每 daemon 各返回给 UI 聚合；**B 控制面文件聚合（采用）**；C 服务端 all（拒绝） | 不是服务端跨 root 读取；控制面只读，不写 journal；每 workspace 的 daemon 只负责 resolve |
| **W3** | **历史 22 条/旧记录：读取时惰性包装 `workspaceId`，不写字段、不改 journal** | A 重写；**B 惰性包装（采用）**；C 忽略旧记录 | 当前 root 的 22 条归当前 workspace；wrapper 标 `workspaceIdSource:'inferred'` |
| **W4** | **[用户已定] 工作区条列出所有已注册/可见工作区名字；无“当前工作区”单项；内容多横向滚动、不换行；单工作区仍显示名字** | A 全部名字（采用）；B 只当前（否决）；C 隐藏 | 当前/active 高亮但不隐藏其他；可看“全部”或点选切换 |
| **W5** | **离线/stale：daemon 离线但文件可读 → 可看真实文件计数、提交禁用；文件不可读 → unknown/degraded，不显示假 0；缓存需标 stale** | A 隐藏计数；**B 真实文件计数 + 离线禁用提交（采用）**；C 假 0/合成 | “离线仅看”是唯一只读降级 |
| **W6** | **工作区条与“全部/阻塞/可后置/已决”两轴正交**；工作区条横向、状态筛选保持 | **A 两轴（采用）**；B 合并多选；C 全局总开关 | 样式/瀑布待确认（§7 QW9） |
| **W7** | **跨区身份 `(workspaceId,id)`**；UI 可显示 workspace 前缀；不得把不同区 `D-0001` 合并 | A raw id；**B pair（采用）**；C 重生成 ID | resolve 请求必须带 workspaceId+id |
| **W8** | **[用户已定] P0 做到“看 + 在线拍”：所有工作区 names + 真实计数 + 筛选；在线 daemon 可 resolve；离线可看不可拍** | **A 看+在线拍（采用）**；B P0 只名字（用户否决）；C P0 只当前 | P0 不改 schema/journal；离线只读降级 |

## 3. P0 数据流（控制面聚合）

```text
[工作区根列表]  ← 应用级 registry/配置（P0 最小只读列表；非全盘扫描）
      │
      ▼
Electron main / 控制面（本地可信、只读 decisions、负责 resolve 代理）
  for each root:
    ├─ 读 <root>/.chorus/workspace.json → workspaceId/name（缺失→目录名+inferred）
    ├─ 读 <root>/.chorus/decisions.jsonl → 解析 DecisionRecord[]（坏行 skip+报告）
    ├─ 探测 <root> 的 daemon（health/detect）→ online/offline/unreadable
    └─ 包装：WorkspaceDecisionItem {
         workspaceId, workspaceName, workspaceOnline,
         workspaceIdSource: 'workspace-json'|'inferred',
         decision: DecisionRecord         // 原样，不改
       }
      │  按 (workspaceId, decision.id) 去重/合并；按 workspace 顺序 + createdAt 排序
      ▼
renderer（Decisions 屏）
  ├─ 工作区条：全部 workspace 名字 + 真实计数（按当前状态筛选）
  ├─ 列表：选中工作区/全部 的 decisions；每项带 workspace 标签
  └─ 操作：resolve 只能请求控制面（不直接碰文件/JSONL）
```

**要点**：
- **根列表来源**：P0 需应用级“已注册 workspace root”列表（最小 registry/配置）；没有列表时只能列已知 root，**不扫描全盘、不猜路径**（依赖 desktop/control-plane owner）。
- **读文件**：JSONL append-only；控制面读快照，容忍最后一行不完整/坏行（skip + `skippedLines` + 告警）；不改写、不加锁写。
- **workspaceId**：来自 `workspace.json` 的 `id`；缺失用 root 目录名 + `inferred`；**不从 decisions 内容/task id 反推**。
- **重复 ID**：两个 root 同一 workspaceId → 标记冲突，禁止合并；不静默覆盖。
- **计数**：由合并后的 items 按 workspace × 状态/blocking 计算；不依赖 daemon 的 `/api/decisions`；
- **历史 22 条**：当前 root 的旧记录无 workspaceId；控制面包装为当前 workspace（`inferred`），显示/计数正常；不写 journal。

## 4. resolve 路由（在线才可拍）

```text
renderer 点击 approve/reject/choose
   └─ IPC：resolveDecision({ workspaceId, decisionId, action, optionId?, note? })
        └─ 控制面校验：
             1. (workspaceId,decisionId) 属于已加载 item
             2. 该 workspace 的 daemon 当前 online（health/detect）
             3. 不在 draining/只读/错误态
        ├─ 通过 → POST http://<workspace-daemon>/api/decisions/<id>/resolve
        │         body { action, optionId?, note? }（actor=user 由 daemon 强制）
        │         返回更新后的 DecisionRecord → renderer 更新 item/计数
        └─ 不通过 → 错误码（workspace-offline / not-found / not-pending / 409/410）
                    renderer 显示原因，**不改本地状态、不伪造成功**
```

- **只路由到所属 workspace daemon**：不跨 daemon、不直接写另一 root 的 JSONL。
- **online 判定**：daemon 健康/可服务（P0 用 detectDaemon/health；P1 可 ensure/启动）；**离线不自动写文件、不假装拍板**。
- **并发/状态**：沿用原 API 语义（仅 pending 可 resolve；重复 resolve → 409 `not-pending`；过期 → 410/expired 语义）；控制面透传，不改变 daemon 规则。
- **刷新**：成功后用返回 record 更新对应 item/计数；下一次控制面聚合重读文件校正；失败保留原状态并提示。
- **禁止**：renderer 通过 fs/IPC 写 `.chorus/decisions.jsonl`；控制面也不得直接改文件来“完成”resolve。

## 5. 工作区条与筛选（W4/W6）

```text
┌ 工作区条（所有已注册/可见名字；单行；横向滚动；不换行）─────────────┐
│ [A] [B] [C] ... → 可横向滚动；active 高亮，其他不隐藏               │
├ 状态筛选（现有四项不变）──────────────────────────────────────────┤
│ 全部 / 阻塞 / 可后置 / 已决                                       │
├ 列表（纵向；非瀑布布局，除非用户确认）─────────────────────────────┤
│ [A] 决策标题…   [B] 决策标题…   （全部视图带 workspace 标签）        │
└───────────────────────────────────────────────────────────────────┘
```

| 项 | 契约 |
|---|---|
| 工作区取值 | 所有 registry/root 列表项；支持“全部”（选中全部=跨区合并视图）；active 高亮；无“当前工作区”标签 |
| 排序 | active/当前优先 → online → offline/unreadable；组内按名称/id 稳定；不按计数排序 |
| 计数 | 每个工作区在当前状态筛选下的真实 items 数（来自文件合并）；“全部”计数=所有可读工作区之和；unreadable 显示 `—`，不冒充 0 |
| 计数去重 | 按 `(workspaceId,id)` 去重；同一 decision 不重复计数 |
| 空态 | 工作区无 decisions：“该工作区暂无拍板项”；unreadable：“工作区不可读”；加载中骨架；注册表空：“暂无已注册工作区” |
| 横向样式 | `display:flex; flex-wrap:nowrap; overflow-x:auto`；项 `flex:0 0 auto; white-space:nowrap`；长名 ellipsis+title；键盘/触摸可滚到末项；滚动条可操作 |
| 状态筛选 | 与工作区条正交；切换工作区不清空状态筛选；“全部”工作区=合并列表 |
| “瀑布” | 待确认：若指 masonry 布局，与工作区横条冲突；若指纵向流动，则普通纵向列表。未确认不实现 |

## 6. 离线/不可读/错误处理（P0）

| 状态 | 可看 | 可拍 | UI |
|---|---|---|---|
| daemon 在线、文件可读 | ✅ 真实 items/计数 | ✅ resolve 路由到该 daemon | 正常；成功后刷新 |
| daemon 离线、文件可读 | ✅ 真实 items/计数 | ❌ **禁用提交** | 提示“工作区离线，无法拍板；启动/连接后可拍”；不伪造成功 |
| daemon 离线、文件不可读/缺失 | ❌ 无数据 | ❌ | “工作区不可读/未连接”；计数 `—`；不显示假 0 |
| root 未注册/被移除 | ❌ | ❌ | 该工作区条目错误/移除提示；不虚构 |
| resolve 时 daemon 变离线 | 保留列表 | ❌ 本次失败 | 错误 `workspace-offline`；回滚 UI 状态；提示重试/启动 |
| journal 部分坏行 | 其余可见 | 视 daemon 状态 | 显示 `skippedLines`/degraded 标记；不掩盖 |
| 重复 workspaceId | 冲突标记 | ❌ 禁止合并/拍板 | 明确冲突，不静默选一个 |

## 7. P0/P1 切片与回滚

| 切片 | 内容 | 回滚 |
|---|---|---|
| **P0.1** | 控制面工作区根列表（最小 registry/配置）+ 读 workspace.json/decisions.jsonl + 包装合并 | 列表不可用 → 只读已知 root；UI flag 隐藏跨区聚合 |
| **P0.2** | 工作区条（全部名字/横向/active/计数）+ 状态筛选两轴 + “全部”视图 | UI flag `decisions.workspaceAggregation=false` 回到单 workspace |
| **P0.3** | resolve IPC 路由到所属 daemon；在线可拍、离线禁用；409/410 透传 | 禁用 resolve 路由即回纯查看；不写数据、无迁移 |
| **P0.4** | 离线/unreadable/坏行/重复 ID 提示与降级 | 关闭聚合即回当前 daemon 单区；不伪造数据 |
| **P1.1** | 完整 registry/最近列表/daemon 生命周期（ensure/启动）与状态 | 回 P0 文件聚合 + 当前 daemon |
| **P1.2** | 可选 DecisionRecord `workspaceId` daemon 盖章（不重写旧 journal）+ 迁移映射 | 旧 reader 忽略字段；回 wrapper 推断 |
| **P1.3** | 刷新/缓存/分页/性能；权限与审计增强 | 回 P0 全量读；无 schema 破坏 |
| **P2** | 服务端/控制面更强聚合/实时订阅 | 回 P1 控制面读取 |

**P0 无 schema/journal 变更**：DecisionRecord 不变、旧记录不写字段；所有 workspace 归属仅存在于控制面 wrapper（内存/IPC）。回滚只需关 UI/控制面特性。

## 8. 风险

| 风险 | 缓解 |
|---|---|
| 跨 root 读取的安全/越权 | 根列表来自 registry；只读本地；realpath 校验；不扫描全盘；renderer 无 fs 权限 |
| 读文件与 daemon 写并发/半行 | append-only + 容忍坏行/跳过+报告；必要时重读；不改写 |
| 离线/不可读被当成 0 或成功 | 计数 `—`/degraded；提交禁用；错误码透传 |
| renderer 直接写 JSONL | 技术上禁止 renderer fs；写入只走控制面→所属 daemon API；审计/IPC 白名单 |
| 跨区 ID 碰撞 | `(workspaceId,id)` 全链路；UI 前缀 |
| 重复 workspaceId/root | 冲突标记，拒绝合并/拍板 |
| resolve 与状态竞争 | 透传 409/410；成功后刷新；失败回滚 UI |
| 数据量大/性能 | P0 全量读取可接受小规模；P1 分页/缓存/增量；计数仍以文件为准 |
| 所有工作区可见的隐私 | 本地单用户；P1 权限/审计；不向远端暴露 |
| “瀑布”歧义 | 待确认，未确认不实现 masonry |

## 9. 仍待确认

| # | 待确认 | 建议 |
|---|---|---|
| QW5 | unreadable 工作区计数/缓存策略 | 显示 `—`/degraded；缓存需标 stale，不冒充实时 |
| QW6 | 工作区条样式/“瀑布” | 横向滚动不换行；瀑布语义待用户确认 |
| QW9 | “瀑布”含义 | masonry 还是纵向流动；未确认不实现 |
| QW10 | P0 根列表来源 | 应用级最小 registry/配置；无列表则只列已知 root（需 desktop owner） |
| QW11 | 离线时是否允许“启动 daemon 并重试” | P0 不自动启动、只提示；P1 可加 safe ensure |
| QW12 | 可见性/权限 | P0 本地单用户可见所有已注册工作区；P1 再谈权限 |

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0 | 首版（task-181）：W1–W8、归属/API/UI、22 条回填、P0/P1/回滚 | product-architect |
| 2026-11-21 | v1 | task-182：W4 改为列出所有工作区名字、横向滚动不换行 | product-architect |
| 2026-11-21 | v2 | task-185：纠正“只读名单”——P0 控制面枚举所有 root、读各自 decisions.jsonl、按 (workspaceId,id) 包装合并给 renderer；工作区条真实计数/筛选；resolve 路由到所属 daemon，在线才可拍、离线仅看禁用提交；不改 schema/不重写 journal/renderer 不写 JSONL；W1–W8 重定 | product-architect |
