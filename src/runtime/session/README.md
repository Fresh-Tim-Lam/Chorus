# src/runtime/session/

> **状态**：B3 已迁入（task-98）；根 runtime 已无常驻 .ts。

## 职责

DSH runtime/Lead session 连接、环境清洗与错误适配；会话生命周期与消息边界。

## 边界

不做命令队列/持久化/HTTP 路由；不 import daemon；不替 daemon 做决策存储。

## 依赖

contracts（DTO）；宿主 DSH（通过 SDK 适配）；其余 runtime 子文件夹只按接口解析依赖。

## 设计取舍

会话传输与派发/队列分离，便于替换宿主；B3 纯移动，导出名不变。

## 约束

单文件 ≤300 行；不泄漏宿主凭据；会话错误可观察；只移动不行为改动。

## 文件

- `dsh-runtime.ts`：DshRuntime/Lead session 单轮执行与错误分类（← 原 runtime/dsh-runtime.ts）
- `lead-session.ts`：Lead session 持久恢复（← 原 runtime/lead-session.ts）
- `runtime-env.ts` / `runtime-errors.ts`：env 纯策略/错误脱敏（← 原根文件）
