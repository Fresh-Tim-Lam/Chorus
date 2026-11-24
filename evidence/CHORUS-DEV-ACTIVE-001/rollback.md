# chorus-dev active 回滚方案

> **原则**：优先改配置回 `migrating`，不改代码、不删数据。

## 触发条件

任一成立即回滚：

```text
派发路由找不到 12 人中的任何角色
context packet 不再注入角色记忆
运行时误把 API key 当 chorus-dev 团队身份
出现双真相源冲突，旧 DSH roster 与 chorus-dev 同时被当作 active
全量门禁从绿变红且可归因于本次切换
```

## 操作

```text
1. 把 .chorus/workspace.json 的 taskTeams[chorus-dev].status 改回 migrating
2. 恢复 workspace.before.json 中的 members/source/notes 字段
3. 在 evidence/ 追加 rollback 记录，说明触发条件与证据路径
4. pnpm test / check / build
5. 不删除 docs/migration/chorus-dev-2026-11-24/ 与任何角色规范
```

## 保留项

回滚不删除：

```text
12 人 roster
4 个新增角色规范
manifest / onboarding
EXP-006 证据
Tencent TokenHub runtime adapter
```

这些是可复用准备产物，不是 active 授权本身。
