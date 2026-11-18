# arch/ — 图示契约（Covenant）

> **用途**：Chorus 自身的架构契约与一致性基准：`.cvn.yaml` 是权威语义源，确定性看板是投影；架构负责人对照看板校验各层内容，AI 只读结构化摘要、只产出可校验补丁。
> **目标读者**：架构组织者、架构负责人、模块 owner、需要理解架构的 Agent。
> **关联文档**：[`../docs/reference/architecture.md`](../docs/reference/architecture.md)（文字架构草案）、[`../docs/design/0008-covenant-development-loop.md`](../docs/design/0008-covenant-development-loop.md)（Covenant 驱动开发）、[`../AGENTS.md`](../AGENTS.md) §2（团队分层与一致性基准）、[`../todo/decisions.md`](../todo/decisions.md) D-015（Covenant 用途与边界）。

## 1. Covenant 在本项目中的定位

Covenant 是 **L0 图示契约工具**，不是 UI、不是运行时、不是任务板：

| 用途 | 具体做法 | 判定 |
|---|---|---|
| 架构契约源 | `arch/chorus.cvn.yaml`（C4 容器）与 `arch/development-flow.cvn.yaml`（指令派发流程）描述当前 S3 容器/流程；代码改动先改 `.cvn` 再改实现 | `node tool/covenant/bin/covenant.mjs check arch` 0 error |
| 一致性基准 | 架构负责人（或混合角色）对照看板校验自己负责的层次；代码改动先改 `.cvn` 再改实现 | 看板与 `docs/reference/architecture.md`、目录/代码一致 |
| 人机协作 | 人在看板上钉批注；AI 读结构化摘要并产出 `patch`，经 `patch-check`/`apply` 落盘 | 批注 → finding → 任务/补丁可追溯 |
| Agent 架构上下文 | orchestrator 在派发/注入时把看板元素摘要（节点 `summary`/`constraints`）作为上下文，减少盲扫与越界 | 注入内容可记录、可审计（G12） |
| 漂移审计输入 | 无代码链接的元素给 warning；finding 必须可执行（`code/level/severity/element_id/message/fix_hint`） | 图码互链 |

**不做什么**

- 不用 Covenant 做任务板、指标看板、机制状态机（这些是 Chorus 自己的运行时数据）；
- 不把 Covenant 当 worker 运行时依赖；worker（DSH session）不加载它；
- 不把看板当 IDE 或产品 UI；
- **不直接改 vendored `tool/covenant/`**：它保持上游原样副本；Chorus 团队架构可视化先走 L0 适配层（生成 `.cvn.yaml` + 内置剖面），不污染上游。用户已授权“可基于 Covenant 魔改”：确需注册 team/role/write-scope 词表时，另立 L1 决策并在独立目录 `tool/covenant-chorus/` 做最小 patch（记录 MIT/UPSTREAM/同步策略），不把业务语义写进上游内核；L2 真 fork 仅最后手段。详见 [`../docs/design/0016-architecture-visualization-in-chorus.md`](../docs/design/0016-architecture-visualization-in-chorus.md) 与 D-046。

## 2. 当前契约文件

| 文件 | 内容 | 状态 |
|---|---|---|
| `chorus.cvn.yaml` | C4 容器图：桌面壳 / daemon / Lead DSH runtime / 工作区状态 / DeepSeek 模型 | **已建（check 0 error，review）** |
| `development-flow.cvn.yaml` | 指令派发主流程：Command → pending → dispatch → 只读 Lead session → result/failure | **已建（check 0 error，review）** |
| `organization.cvn.yaml` | 角色/写域/人类 gate 的语义看板（不假装机器强制权限） | 待建（最后加） |
| `index.yaml` | 模块级 FRAS 索引（AOCI 接入后） | 待建 |

**看板**：`tool/covenant/viewer/chorus.html`（由 `node tool/covenant/bin/covenant.mjs build arch -o tool/covenant/viewer/chorus.html` 生成；自包含 HTML，可直接打开）。

## 3. 命令（工作区内置 Covenant Kit）

```bash
# 从工作区根运行（CLI 需要以 kit 为 cwd 才能找到 schema/）
Push-Location tool/covenant
node bin/covenant.mjs check ../../arch
node bin/covenant.mjs build ../../arch -o viewer/chorus.html
node bin/covenant.mjs ai brief ../../arch/chorus.cvn.yaml
node bin/covenant.mjs diff <before.cvn.yaml> <after.cvn.yaml>
node bin/covenant.mjs patch-check <doc> <patch> --actor human:you
node bin/covenant.mjs apply <doc> <patch>
Pop-Location
```

> 工具来源/版本/许可见 [`../tool/covenant/UPSTREAM.md`](../tool/covenant/UPSTREAM.md)。上游当前 package 声明 MIT；此处记录事实，不代替法务判断。

## 4. 与团队契约的接点

- `AGENTS.md` §2 铁律 2：架构负责人一致性基准 = Covenant 看板；接入前以 `docs/reference/architecture.md` 为临时基准（已在决策索引登记）。
- `AGENTS.md` §4 验收 L3：索引 / ADR / 模块 README / 图示校验；接入后 `covenant check` 进入 L3。
- `AGENTS.md` §7.4：注入 Covenant 摘要属于 M2 观测的上下文注入量（G12），需记录注入条目。

## 当前状态

- **已接入第一版**：`chorus.cvn.yaml`（C4 容器）+ `development-flow.cvn.yaml`（指令派发主流程），`check` 0 error / 0 warning；看板 `tool/covenant/viewer/chorus.html` 已生成；
- 验收 L3 的图示校验命令已可用；`organization.cvn.yaml` 与 `index.yaml` 仍待建；
- 开发范式见 [`../docs/design/0008-covenant-development-loop.md`](../docs/design/0008-covenant-development-loop.md)（提议）；契约是当前事实的快照，新增 6 角色/审批流时必须同步更新。
