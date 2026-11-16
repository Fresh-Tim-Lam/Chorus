# 命名规范（naming）

> **用途**：统一文件、标识符、任务类、指标与机制编号的命名，减少检索歧义。
> **目标读者**：所有新增文件 / ID / 配置的 Agent 与维护者。
> **关联文档**：[`directory-organization.md`](directory-organization.md)、[`../../AGENTS.md`](../../AGENTS.md) §7.2、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)。

## 1. 文件与目录

- 一律 kebab-case 小写：`directory-organization.md`、`check-layout.mjs`；
- 中文语义先转英文再 kebab-case（如「评审协议」→ `review-protocol.md`）；
- 目录名用复数或领域名：`conventions/`、`guides/`；模块名用单数领域词：`runtime/`、`team/`；
- 不出现空格、中文、大写字母（README、LICENSE 等固定名除外）。

## 2. 代码标识符

- TypeScript：变量 / 函数 `camelCase`，类型 / 类 / 枚举 `PascalCase`，常量 `UPPER_SNAKE_CASE`；
- 文件名与导出名语义一致；一个文件一个可命名职责（不变量 L12）；
- 模块内引用用相对路径 + `.js` 后缀（NodeNext ESM）。

## 3. 编号体系

| 编号 | 含义 | 唯一事实源 |
|---|---|---|
| `M1`–`M6` | 涌现机制 | `AGENTS.md` §7.2 |
| `G01`–`G27`（含 `G13b`） | 适应度指标 | `.chorus/metrics.yaml` |
| 不变量 `L1`–`L12` | 派发不变量 | `AGENTS.md` §0.5 |
| 验收 `L0`–`L6` | 验收阶梯 | `AGENTS.md` §4 |
| `A1`–`A8` | 漂移审计项 | `AGENTS.md` §5 |
| `EXP-NNN` | 实验编号 | `docs/experiments/experiment-log.md` |
| `D-NNN` | 决策编号 | `todo/decisions.md` |
| `P0`–`P7` | 落地阶段 | `todo/plan.md` |
| `R0`–`R3` | 风险级 | `docs/conventions/review-protocol.md` §6 |

引用编号时必须带类别前缀（「不变量 L1」「验收 L0」），避免两套 L 编号混淆。

## 4. 任务类

固定五类，不得临时新造：`doc`、`code-small`、`code-large`、`review`、`research`。新增任务类需先改 `.chorus/metrics.yaml` 并走决策。

## 5. 分支 / 提交（启用后）

- 分支：`feat/<topic>`、`fix/<topic>`、`docs/<topic>`；
- 提交：`<type>(<scope>): <summary>`，可回退决策加 `Decision:` + `Why:`（不变量 L10）；
- 实验变更提交带 `experiment: EXP-NNN`。
