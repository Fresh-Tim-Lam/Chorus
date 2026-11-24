# API 服务商身份边界

> **用途**：说明 Chorus 调用模型 API 时，服务商能看到什么、不能从本仓库证据中声称什么。
> **目标读者**：用户、Lead、所有会发起 DSH/模型调用的 agent。
> **关联文档**：[`README.md`](README.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-177、`src/runtime/session/dsh-runtime.ts`、`node_modules/@deepseek-ai/dsh-sdk-client/lib/index.js`。
> **状态**：规范生效（2026-11-24）。

## 职责

定义三类身份的区别：

```text
账户身份：API key 所属账号
文本身份：提示词中写明“你是 dev-implementer”等角色
结构化身份：服务商是否收到 Chorus role/team 字段
```

## 结论

基于当前 SDK 调用面：

```text
初始化参数：cwd / provider / model / reasoningEffort / maxTokens / approvalRequests
prompt：contentBlocks 原文发送
```

因此：

```text
服务商可见：API key 所属账号、模型参数、提示词内容、用量与时间
服务商不一定可见：Chorus 的 role/team 结构化身份
```

当前 Chorus 的角色身份主要出现在**提示词文本**中，例如：

```text
你是 dev-implementer...
```

不能据此声称：

```text
服务商能识别这是 Chorus 的某个角色
服务商能识别 chorus-dev 团队
服务商知道本地 workspace 语义
```

## 边界

本规范不判断服务商服务端内部如何记录、聚合或留存请求；那不在本仓库可证范围。

不得在无用户授权时：

```text
添加自定义身份 metadata
把用户身份、成员名、团队名写入请求头或额外字段
把“文本身份”包装成“结构化身份”
```

## 依赖

凭据来源：

```text
.env 或进程环境
```

规则：

```text
不打印 key
不把 key 写进 evidence / 日志 / 代码
redactSecrets 只做脱敏，不证明服务端不可见
```

## 设计取舍

不伪造 provider 侧身份；如果需要真正的服务商侧团队/角色归因，必须作为独立产品需求并由用户拍板。

## 约束

对外表述必须区分：

```text
“请求来自这个 API key 账号”
“提示词里写了 Chorus 角色”
“服务商收到结构化 Chorus 身份”
```

第三种目前未被本仓库证据证明。
