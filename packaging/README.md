# packaging/ — 打包与发布

> **用途**：打包发布脚本与配置的唯一落位；发布只允许从这里唯一入口执行。
> **目标读者**：发布执行者、Lead。
> **关联文档**：[`../docs/conventions/version.md`](../docs/conventions/version.md)（版本与发布纪律）、[`../docs/guides/operations.md`](../docs/guides/operations.md)。

## 规划

- 唯一入口待建：`build_release`（PowerShell 或 Node 脚本），负责校验 → 构建 → 打包；
- 发布前必须：`pnpm check` 通过、`pnpm typecheck` / `test` / `build` 通过、版本号来自 `src/version.ts`、用户明确授权（不变量 L2/L4/L5）；
- 产物命名包含版本号；不把 `dist/` 手改或提交。

## 当前状态

- 未建立；无发布流程、无远端仓库（决策 D-007）、无 tag。
- 任何「已发布 / 可安装」的说法都不得出现，直到入口与验证落地。
