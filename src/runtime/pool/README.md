# src/runtime/pool/ — D28 六角色 worker pool 底座

> **用途**：从冻结 roster 读取 6 个角色（lead + 5 成员），提供按角色创建 / 复用 / 列出 / 关闭 session 适配器的底座；只做基础设施，不接 UI、不接真实命令派发、不自动启动 harness、不调用真实 DSH API。

## 职责

- `roles.ts`：只读冻结 `docs/migration/dsh-transition-2026-11-18/roster.json`，用 manifest 的 roster sha256 校验未被改写，校验 6 成员 / 唯一 id / migrating 状态 / 非空 writeScopes，不把角色常量复制到代码。
- `role-session.ts`：每个角色用独立 `.chorus/runtime/<role>-session.json` 构造 `DshRuntime`；provider/model 由调用方显式传入，read-only env / key 脱敏 / Electron `ELECTRON_RUN_AS_NODE` 全部沿用现有 runtime-env。
- `pool.ts`：`RolePool` 提供 `get/create/list/close`，同角色复用，未知角色与未创建角色明确失败，close 真实关闭全部 runtime。

## 边界

- 不接 UI、不改变 daemon 路由、不改 command dispatcher；
- 不接收真实命令、不自动触发 session run、不调用真实 SDK；测试必须用 fake harnessFactory；
- 不迁移冻结包、不写真实 `.chorus/runtime` 状态，不在本底座注入记忆卡。

## 依赖

- 冻结包：`docs/migration/dsh-transition-2026-11-18/{roster.json,manifest.json}`；
- runtime：`src/runtime/session/dsh-runtime.ts` 的 additive provider/model 选项与 `HarnessFactory`；
- 环境：`runtime-env.ts` / `runtime-errors.ts` 的既有策略，本目录不复制。

## 设计取舍

- provider/model 不做新默认值，旧 Lead 调用仍走 `DSH_LEAD_DEFAULTS`；pool 要求显式参数，避免把当前插件不支持的模型写死在底座里；
- `get` 只返回已创建 session，`create` 才创建 / 复用，避免“读一下就启动 session”的隐式副作用；
- 角色定义来自冻结文件而非代码常量，便于审计与漂移检测。

## 约束

- 每个源码文件 ≤300 行；不打印 key；不写 docs/AGENTS/正式 evidence；
- 真实 DSH 网络调用禁止出现在单测里；roster/manifest 只读；
- 后续接入命令派发 / UI 必须另做决策，不在此底座夹带。
