# 记忆卡：dev-reviewer（测试固定 fixture）

> 本文件是 T-0077 引入的**稳定 fixture**，不是任何真实成员的记忆卡。
> 内容恒定，供 `tests/unit/context-packet.test.ts` 断言使用；真实 `team/memory/*.md` 会随时漂移。

## 确认事实

- task-89：fixture 钉住的稳定标记，用于证明 `buildRoleContextPacket` 确实注入了记忆卡正文。
- T-MEM-1：fixture 钉住的任务号，用于证明 taskId 段被写入上下文包。

## 失败路径

- 若测试改为直接读取 `team/memory/` 下的真实记忆卡，任何常规记忆写入都会让 R1 门禁被无关提交推翻。

## 留下的坑

- 不要把本 fixture 当作事实来源；它只保证结构稳定，不保证语义正确。

## 推翻的假设

- 假设「读真实记忆卡即可覆盖注入逻辑」——已推翻，因为真实卡会漂移。
