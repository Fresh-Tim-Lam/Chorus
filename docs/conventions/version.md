# 版本规范（version）

> **用途**：规定版本号的唯一事实源、同步与校验方式、发布纪律。
> **目标读者**：Lead、发布执行者、所有改版本号的维护者。
> **关联文档**：[`../../src/version.ts`](../../src/version.ts)（唯一事实源）、[`../../scripts/sync-version.mjs`](../../scripts/sync-version.mjs)、[`../../scripts/check-version.mjs`](../../scripts/check-version.mjs)。

## 1. 唯一事实源

- 版本号只写在 [`src/version.ts`](../../src/version.ts) 的 `VERSION`；
- `package.json` 的 `version` 由 `pnpm version:sync` 生成，**禁止手改**；
- `pnpm version:check` 校验两者一致；不一致即失败，不得「先继续开发后面再补」。

## 2. 版本格式

- 使用语义化版本 `MAJOR.MINOR.PATCH`；
- 当前 `0.0.0`：初始化骨架，尚无可用 API；
- `0.x` 期间接口可破坏，破坏性变更在提交与决策索引标注；
- 发布到 npm / 打包前必须由人授权（不变量 L2 / L4）。

## 3. 变更流程（发布前）

1. 改 `src/version.ts`；
2. 运行 `pnpm version:sync`；
3. 运行 `pnpm version:check` 与 `pnpm check`；
4. 在提交信息注明版本与 `Decision:`（如涉及策略）；
5. 发布 / 打 tag 属人权限：Lead 仅在用户明确授权后执行，并核对远端 tag（不变量 L5）。

## 4. 变更记录

项目暂未建立 `CHANGELOG.md`；发布流程建立时补，CHANGELOG 只记录已发布版本，不替代决策索引。

## 5. 当前状态

- 事实源与校验脚本已实现，初始化时待验证；
- 远端仓库未配置（决策 D-007 待定），因此 A4（tag 与远端一致）暂无法检查。
