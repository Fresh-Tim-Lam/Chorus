# scripts/ — 可复用开发脚本

> **用途**：正式可复用的开发脚本（版本同步、布局自检、后续审计/索引脚本）；不放一次性临时脚本。
> **目标读者**：维护者、CI 配置者。
> **关联文档**：[`../docs/guides/operations.md`](../docs/guides/operations.md)（命令说明）、[`../docs/conventions/version.md`](../docs/conventions/version.md)、[`../docs/conventions/directory-organization.md`](../docs/conventions/directory-organization.md)（临时区铁律）。

## 脚本

| 脚本 | 用途 | 依赖 |
|---|---|---|
| [`sync-version.mjs`](sync-version.mjs) | 把 `src/version.ts` 的版本写进 `package.json` | Node 内置模块 |
| [`check-version.mjs`](check-version.mjs) | 校验版本一致，不一致退出码 1 | Node 内置模块 |
| [`check-layout.mjs`](check-layout.mjs) | 根白名单、README、docs 索引登记检查 | Node 内置模块 |

## 纪律

- 只放**可复用**脚本：一次性的复现 / 诊断脚本放 `artifacts/`；
- 脚本无第三方依赖优先；必须可重复运行且输出可判读；
- 失败必须非零退出码，不得「打印警告但返回 0」；
- 新增脚本登记到本文件与 `docs/guides/operations.md`。
