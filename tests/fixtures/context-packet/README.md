# tests/fixtures/context-packet — 角色上下文包固定 fixture

> 引入：T-0077 / D-273。用途：让 `tests/unit/context-packet.test.ts` 的 `buildRoleContextPacket` 用例读取**稳定**输入，而不是会随时漂移的常驻记忆卡。

## 职责

- 提供一个最小、自洽的「假仓库根」，只包含 `buildRoleContextPacket` 实际读取的四个路径：
  - `team/roles/manifest.json`（角色清单 + memoryCard 映射）
  - `team/memory/dev-reviewer.md`（被注入的记忆卡正文）
  - `todo/plan.md` 与 `todo/decisions.md`（尾部片段）
- 钉住两个稳定标记：`task-89`（记忆卡正文）与 `T-MEM-1`（任务号），供断言使用。

## 边界

- **不**是事实来源，也不是任何真实成员的记忆卡；不参与运行时。
- 只服务 `context-packet` 的注入逻辑；其他测试不得借用。
- 不镜像真实 `team/`、`todo/` 的结构；只有被读取的路径存在，其余一律不存在（缺文件应表现为空片段，不是测试失败）。

## 依赖

- 被 `tests/unit/context-packet.test.ts` 读取（`repoRoot` 指向本目录）。
- 结构依赖 `src/runtime/session/context-packet.ts` 的读取路径约定；该模块改路径时本 fixture 必须同步。

## 设计取舍

- **为什么用固定 fixture 而不是真实路径**：真实 `team/memory/<role>.md` 会随每次记忆写入变化，导致与业务无关的提交把 R1 门禁打红（D-273 记录的实际故障）。
- **为什么仍然保留 `inferMemoryCard` 对真实 repoRoot 的断言**：那条断言验证的是「从真实 manifest 解析出 memoryCard 路径」这一契约，不读记忆卡正文，因此不漂移。
- **为什么只放 dev-reviewer 一个角色**：`buildRoleContextPacket` 是单角色粒度；全队角色由 `buildTeamContextPacket` 覆盖，后者读的是 import 区，本轮不在本 fixture 范围。

## 约束

- **内容必须恒定**：改动本目录任何文件都等于改测试期望，需在提交里说明。
- 不得引用密钥、真实人名、真实任务状态。
- 每个子目录只保留被读取的文件；新增路径前先确认 `context-packet.ts` 真的会读它。
