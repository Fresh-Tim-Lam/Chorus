# tool/ — 外部工具的可移植副本

> **用途**：存放团队开发/评审用的外部工具副本，保证成员不依赖其他工作区的相对路径；工具只读使用，不修改上游源码。
> **目标读者**：Lead、开发成员、评审员、需要在本工作区复现工具行为的 Agent。
> **关联文档**：[`../arch/`](../arch/README.md)（Covenant 契约）、[`../docs/design/0008-covenant-development-loop.md`](../docs/design/0008-covenant-development-loop.md)、[`../scripts/check-layout.mjs`](../scripts/check-layout.mjs)（根白名单已登记 tool）。

## 职责

- 保存外部工具的可移植发行物（当前为 Covenant Kit）；
- 提供本工作区可复现的调用入口与版本记录；
- 不存放产品源码、密钥、运行数据或生成报告（生成物放 `artifacts/`）。

## 边界

- **不 fork / 不修改上游**：`tool/covenant/` 是上游 `covenant-kit` 原样副本；修复/升级走上游；
- 不把工具运行产生的临时文件写回工具目录；契约源在 `arch/`，报告在 `artifacts/`；
- 不承诺工具随产品打包；S4 打包前单独评估。

## 依赖

- `tool/covenant/`：Covenant Kit 可移植包（Node ≥20，无需 pnpm install）；
- 上游仓库：`D:\AAA_Project\Covenant`（版本以 `tool/covenant/VERSION` 为准）；
- 本工作区契约：`arch/*.cvn.yaml`。

## 使用（从工作区根）

```bash
Push-Location tool/covenant
node bin/covenant.mjs check ../../arch
node bin/covenant.mjs build ../../arch -o viewer/chorus.html
node bin/covenant.mjs ai brief ../../arch/chorus.cvn.yaml
Pop-Location
```

> CLI 会向上查找 `schema/kernel.schema.json`，所以必须以 `tool/covenant/` 为当前目录；契约路径用 `../../arch/...`。看板打开 `tool/covenant/viewer/chorus.html`。

## 设计取舍

- 使用上游已构建的 **kit** 而不是整仓拷贝：体积约 1 MB、无 node_modules、可直接用 Node 运行；
- 目录名固定为 `tool/covenant`，便于用户和 Agent 直接发现；
- 工具版本、来源、许可与使用命令记录在 `tool/covenant/UPSTREAM.md`。

## 约束

- 根目录白名单已加入 `tool`；新增工具必须带来源/版本/许可证说明；
- 工具目录不纳入产品构建（`pnpm build` 不打包）；
- 任何工具升级必须更新 `UPSTREAM.md` 并重跑 `arch` 契约校验。
