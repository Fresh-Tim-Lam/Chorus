# tests/ — 正式测试

> **用途**：单元 / 集成 / 端到端测试目录；测试必须走被测路径，禁止 mock 冒充真实行为来制造「全绿」。
> **目标读者**：实现者、Lead（验收 L1/L2/L5）、评审员。
> **关联文档**：[`../AGENTS.md`](../AGENTS.md) §4（验收阶梯）、[`../docs/guides/operations.md`](../docs/guides/operations.md)（测试命令）、[`../docs/conventions/naming.md`](../docs/conventions/naming.md)。

## 规划布局

```text
tests/
├─ unit/         纯函数与模块单测（快，无外部依赖）
├─ integration/  模块间协作（任务板 + 事件 + 指标）
├─ e2e/          真实会话 / CLI 剧本（验收 L5 使用）
└─ fixtures/     测试夹具（小型、可读、不含秘密）
```

## 纪律

- 测试文件 ≤400 行；一个文件只测一个模块或一条剧本；
- 关键行为先构造「必须失败」的用例，证明断言有判别力（防假通过）；
- 测试通过输出必须可复现：记录命令、环境、版本；
- 基线（测试数 / 通过数）写进 `AGENTS.md` §4，不写「全部通过」四个字了事；
- `artifacts/` 不放正式测试；一次性重现脚本放 `artifacts/`。

## 当前状态

- 基线（2026-11-16）：`tests/unit/` 3 files / 6 tests 通过（runtime-config 3、task-board 2、n1-runner 1）；
- `pnpm test`（vitest，`pool: 'threads'`）在受限沙箱下仍会因 esbuild 需要子进程而失败，需完全权限或 CI；
- 验收 L1 基线数字记录在 `AGENTS.md` §4，新增测试同步更新。
