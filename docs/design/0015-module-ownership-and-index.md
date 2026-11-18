# 0015：模块 owner、文件粒度与索引边界（含 AOCI 现状）

> **状态**：生效（2026-11-19）。本文件记录“为什么不用单文件索引、谁维护模块语义、AOCI 现在为什么没接”。
> **用途**：回应用户对“文件最小粒度/文件夹语义/AOCI 维护”的疑问，并把维护责任落到片区 owner。
> **目标读者**：Lead、模块 owner、评审员、后续架构/索引负责人。
> **关联**：[`../../AGENTS.md`](../../AGENTS.md) L12、[`../../team/module-owners.md`](../../team/module-owners.md)、[`../../scripts/check-granularity.mjs`](../../scripts/check-granularity.mjs)、[`../../arch/README.md`](../../arch/README.md)、[`../../todo/plan.md`](../../todo/plan.md) D36–D37。

## 1. 问题

用户问：

- 是否在用 AOCI 维护索引？
- 代码是否遵循“单文件只承载最小粒度内容、文件夹承载次一级语义”，避免行列索引维护成本变成单文件索引？
- 谁负责维护？

现状审计（2026-11-19）：

| 问题 | 事实 |
|---|---|
| AOCI | **未维护 Chorus**。AOCI MCP 的 `runtime_repository_root` 是 `D:\AAA_Jupyter\Memoria`，Root/Meta 未指向本仓库；不能把 Memoria 的索引当作 Chorus 的索引。 |
| Covenant | 已用于 `arch/*.cvn.yaml` 的 C4/流程图校验与看板；这是架构契约，不是文件级索引。 |
| 文件粒度 | 现有 `src` 文件最大 278 行（≤300），tests 最大 340 行（≤400）；但没有机器守卫，靠约定。 |
| 文件夹语义 | `src/*` 有 README；内容深度不一，`check-layout` 只查存在性，不查语义。 |
| 单文件索引 | 没有“全仓库文件/行号索引”；路径语义由文件夹 README 承载。 |

## 2. 设计判断

1. **文件夹是第一级索引**：每个 `src/<module>/README.md` 说明职责/边界/依赖/取舍/约束；跨模块查询先读目录，不读一个巨大的路径清单。
2. **单文件是职责单位，不是索引单位**：单文件 ≤300 行（测试 ≤400）是机器可证的上界；超过即拆分。行数不是语义正确性的证明，owner 仍需自查。
3. **不建“行列索引”**：不维护“文件:行号”的全量索引；需要代码级认知时用 AOCI 的 FRAS（未来）或临时检索，不把索引维护成本转移成单文件。
4. **owner 维护自己片区**：见 `team/module-owners.md`；Lead 在 gate 中跑 `pnpm check`，reviewer 抽查 README 与拆分是否合理。
5. **AOCI 是补充，不是替代**：即使接入 AOCI，文件夹 README 仍是人读语义锚点；AOCI 提供机器可查询的模块/文件认知，不把 owner 的维护责任自动化掉。

## 3. 当前机制

- `scripts/check-granularity.mjs`：检查 `src/**/*.ts|js` ≤300、`tests/**/*.ts` ≤400、`src/*` 有 README；纳入 `pnpm check`。
- `scripts/check-layout.mjs`：检查根白名单、目录 README、docs 索引等。
- `team/module-owners.md`：片区 owner 与维护物。
- `arch/` + Covenant：架构级契约；不承担文件级语义索引。

## 4. AOCI 接入前置条件（未完成，不声称已用）

1. AOCI 服务必须绑定 **Chorus 仓库根**（当前绑定 `D:\AAA_Jupyter\Memoria`，不能复用）；
2. 明确 scope（code / database / all）与 baseline；首次全量索引会很大，需单独的维护批次与验收；
3. 由“索引/架构 owner”维护，不由每个开发者在任务中零散写入；owner 需要在 `team/module-owners.md` 登记；
4. 接入前不得把 AOCI 结果当作 Chorus 的索引事实；AOCI 维护任务另立（D37）。

## 5. 责任与验收

- **owner**：改自己片区时同步 README、拆分超行文件；不允许把索引/路径清单塞进单文件；
- **Lead**：新增/退役成员时更新 owner 表；合并前跑 `pnpm check`；每阶段抽查一个模块 README 与文件边界；
- **reviewer**：R1+ 评审检查“是否新增了不合理的大文件/单文件索引”，可拒绝；
- **验收**：`pnpm check` 绿 + owner 表覆盖所有 `src/*` 与关键文档域 + 至少一次抽查记录。

## 6. 命令

```bash
pnpm check
pnpm check:granularity
```
