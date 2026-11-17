# arch/ — 图示契约（Covenant）

> **用途**：Chorus 自身的架构契约与一致性基准：`.cvn.yaml` 是权威语义源，确定性看板是投影；架构负责人对照看板校验各层内容，AI 只读结构化摘要、只产出可校验补丁。
> **目标读者**：架构组织者、架构负责人、模块 owner、需要理解架构的 Agent。
> **关联文档**：[`../docs/reference/architecture.md`](../docs/reference/architecture.md)（文字架构草案）、[`../docs/design/0008-covenant-development-loop.md`](../docs/design/0008-covenant-development-loop.md)（Covenant 驱动开发）、[`../AGENTS.md`](../AGENTS.md) §2（团队分层与一致性基准）、[`../todo/decisions.md`](../todo/decisions.md) D-015（Covenant 用途与边界）。

## 1. Covenant 在本项目中的定位

Covenant 是 **L0 图示契约工具**，不是 UI、不是运行时、不是任务板：

| 用途 | 具体做法 | 判定 |
|---|---|---|
| 架构契约源 | `arch/chorus.cvn.yaml` 用 c4-container / c4-component + state 描述 orchestrator、团队层、任务板、调度器、指标、worker adapter 的模块与依赖 | `covenant check` L0–L4 全绿 |
| 一致性基准 | 架构负责人（或混合角色）对照看板校验自己负责的层次；代码改动先改 `.cvn` 再改实现 | 看板与 `docs/reference/architecture.md`、目录/代码一致 |
| 人机协作 | 人在看板上钉批注；AI 读结构化摘要并产出 `patch`，经 `patch-check`/`apply` 落盘 | 批注 → finding → 任务/补丁可追溯 |
| Agent 架构上下文 | orchestrator 在派发/注入时把看板元素摘要（节点 `summary`/`constraints`）作为上下文，减少盲扫与越界 | 注入内容可记录、可审计（G12） |
| 漂移审计输入 | 无代码链接的元素给 warning；finding 必须可执行（`code/level/severity/element_id/message/fix_hint`） | 图码互链 |

**不做什么**

- 不用 Covenant 做任务板、指标看板、机制状态机（这些是 Chorus 自己的运行时数据）；
- 不把 Covenant 当 worker 运行时依赖；worker（DSH session）不加载它；
- 不把看板当 IDE 或产品 UI；
- 不 fork / 修改 Covenant 源码：它是 AGPL-3.0 + 商业双许可，独立 CLI / MCP 调用可以，嵌入产品核心需另行评估许可。

## 2. 规划文件

| 文件 | 内容 | 状态 |
|---|---|---|
| `chorus.cvn.yaml` | 项目契约：`project: chorus`、`roots.code: src`、profiles `[c4-container@1, state@1]`、documents `[arch/system.cvn.yaml, arch/development-flow.cvn.yaml, arch/organization.cvn.yaml]`、index/ADR 路径 | 待建（C0） |
| `system.cvn.yaml` | 系统图：orchestrator / team / tasks / scheduler / metrics / traces / review / policy / cli / worker-adapter 元素与关系 | 待建（C0） |
| `development-flow.cvn.yaml` | 开发流程：任务创建→派发→实现→评审→合并→记录→搬家；每个步骤对应门禁与证据 | 待建（C0） |
| `organization.cvn.yaml` | 角色/写域/人类 gate 的语义看板（graph/flowchart；不假装机器强制权限） | 待建（C0，最后加） |
| `index.yaml` | 模块级 FRAS 索引（AOCI 接入后） | 待建 |

**建图时机**：N0（SDK worker 验证）完成、C' 架构确认、N1 模块边界冻结后建第一版；避免方向未定时画了又改（不变量：图画了必须校验，漂移比缺失更贵）。

## 3. 命令（Covenant CLI，来自 `D:\AAA_Project\Covenant`）

```bash
# 在本项目 arch/ 下（Covenant 已安装其依赖）
pnpm --dir D:\AAA_Project\Covenant covenant check D:\AAA_Project\Chorus\arch
pnpm --dir D:\AAA_Project\Covenant covenant build:html D:\AAA_Project\Chorus\arch -o artifacts/covenant
pnpm --dir D:\AAA_Project\Covenant covenant diff <before> <after>
pnpm --dir D:\AAA_Project\Covenant covenant patch-check <doc> <patch> --actor human:you
pnpm --dir D:\AAA_Project\Covenant covenant apply <doc> <patch>
pnpm --dir D:\AAA_Project\Covenant covenant index
pnpm --dir D:\AAA_Project\Covenant covenant adr
```

> 具体命令以 Covenant 当前 CLI 为准；接入时把实际命令写进 `docs/guides/operations.md` 与验收阶梯（验收 L3 图示校验）。

## 4. 与团队契约的接点

- `AGENTS.md` §2 铁律 2：架构负责人一致性基准 = Covenant 看板；接入前以 `docs/reference/architecture.md` 为临时基准（已在决策索引登记）。
- `AGENTS.md` §4 验收 L3：索引 / ADR / 模块 README / 图示校验；接入后 `covenant check` 进入 L3。
- `AGENTS.md` §7.4：注入 Covenant 摘要属于 M2 观测的上下文注入量（G12），需记录注入条目。

## 当前状态

- 未接入（C0 待建）；`docs/reference/architecture.md` 是临时一致性基准；
- 等 B0/C0 范围确认后建第一版契约（system + development-flow + organization），再接验收门禁；在此之前不声称「架构图已校验」；
- 开发范式见 [`../docs/design/0008-covenant-development-loop.md`](../docs/design/0008-covenant-development-loop.md)（提议）。
