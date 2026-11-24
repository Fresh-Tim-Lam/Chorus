# chorus-dev 影子迁移计划

> **状态**：已执行并通过（2026-11-24，见 `shadow-result.json`）；仍不切 active。
> **授权范围**：用户授权开始搬家第一阶段（快照 + 影子迁移）。

## 范围

```text
读取现有任务、决策、派发、记忆卡与 runtime session 计数
使用 team/roles/manifest.json 与 role-onboarding packet 生成每个角色的接入上下文
在隔离 workspace 重放 3 个只读/低风险任务
不写真实决策、不改生产任务板最终状态、不切 chorus-dev active
```

## 通过条件

```text
8 个角色都能生成 onboarding packet
至少 3 个冻结 roster 角色能在隔离 workspace 完成只读任务
证据写入隔离 evidence，且不污染真实工作区
API 请求不携带伪造 Chorus 结构化身份
失败可见，任务保持可见失败状态
```

## 不通过处理

```text
保留本快照
写失败证据
不切 active
修复后重新影子迁移
```

## 下一步

只有影子迁移全部通过后，才向用户申请：

```text
chorus-dev: migrating → active
真实任务迁移范围
是否允许自主接单
```
