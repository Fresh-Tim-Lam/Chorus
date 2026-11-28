# T-0069：常驻成员唤醒失败证据

> **范围**：只读证据采集，不改插件源码、不改运行时配置。按用户提供的清单执行。

## 失败样本清单

```text
2ef222ae-816a-4ba1-a29f-1ff10da9487d
cefa9629-62f3-4d46-98ca-01bb323e453f
e684b439-b426-4e0e-aacc-2f6e2b6606d9
b74f403c-122d-4995-9814-556380715c7d
54c79582-2657-4c4d-9273-5b6a269f887d
```

这些不是 `list_agents` 中的常驻成员 target，而是 child Session id，均出现在：

```text
D:\deepseek-harness\.dsh\sessions\--D-AAA_Project-Chorus--\<id>\session.v4.jsonl.zstd
```

## 只读解码方法

```text
Node v24.19.0 自带 node:zlib.zstdDecompressSync
按 DSH packages/session/session-persistence-jsonl/src/zstd.ts 的 scanZstdFrames 结构逐帧解码
未写入源码；仅打印必要字段
```

## session 头部

示例 `2ef222ae...`：

```json
{"type":"session","version":4,"id":"2ef222ae-...","cwd":"D:\\AAA_Project\\Chorus","parentSession":"session-ddd67ecf-87c1-4b36-8a5c-c28d404d248d","isSeeded":false,"origin":"subagent","delegationDepth":1,"agentPreset":"standard"}
{"type":"subagent/descriptor","seq":0,"data":{"version":3,"mode":"continuable","provider":"spawn","label":"慢 leader / 架构与需求分析副手...","agentProvider":"deepseek-official","agentModel":"deepseek-flash","agentReasoningEffort":"high"}}
```

示例 `54c79582...`：

```json
{"type":"session","version":4,"id":"54c79582-...","cwd":"D:\\AAA_Project\\Chorus","parentSession":"session-ddd67ecf-87c1-4b36-8a5c-c28d404d248d","isSeeded":false,"origin":"subagent","delegationDepth":1,"agentPreset":"standard"}
{"type":"subagent/descriptor","seq":0,"data":{"version":3,"mode":"continuable","provider":"spawn","label":"团队协作与组织架构 owner...","agentProvider":"deepseek-official","agentModel":"deepseek-flash","agentReasoningEffort":"high"}}
```

关键事实：

```text
origin = subagent
provider = spawn
delegationDepth = 1
descriptor.agentProvider = deepseek-official
descriptor.agentModel = deepseek-flash
```

## 最后 turn/end error

5 个样本的最后 `turn/end` 均为：

```text
reason.kind = error
error.code = INVALID_REQUEST
error.status = 400
error.message =
  The supported API model names are deepseek-flash, deepseek-v4-pro,
  but you passed hy4-flash. (request_id: ...)
```

逐样本：

| session id | frames | lines | last turn | request_id |
|---|---:|---:|---:|---|
| 2ef222ae | 2144 | 3518 | 20 | d3635738-de07-4f5c-bba4-792830240d5c |
| cefa9629 | 37717 | 58976 | 112 | 6e6b9801-8764-4a77-bd72-ec587a73a5f6 |
| e684b439 | 1517 | 2497 | 15 | 70c28dc4-600e-495d-8427-f93d0114e88e |
| b74f403c | 8278 | 13361 | 58 | cf9d7927-2f95-471e-8d5e-5c265337b86d |
| 54c79582 | 311 | 512 | 3 | d60adf69-278d-4cf8-ae8e-39cd25ced18a |

`turn/start` 只记录 turn 编号，不记录 effective model；effective model 由最终 API 错误消息证明为 `hy4-flash`。

## 模型覆盖配置

`team/model-overrides.json` 存在，所有当前活跃常驻成员均为：

```json
"model": "hy4-flash",
"reasoningEffort": "off"
```

`frontend-tester` 仍为 `deepseek-flash`，但已退役，不是本次路径。

DSH desktop profile：

```text
D:\deepseek-harness\.dsh\profiles\desktop\cordis.patch.yml
  hy4-flash provider exists:
    baseURL https://tokenhub.tencentmaas.com/v1
    model id hy4-flash

agent-default-model:
    provider: hy4-flash
    model: hy4-flash
```

但 child session descriptor 显示：

```text
agentProvider = deepseek-official
agentModel = deepseek-flash
```

而 child runtime 的 API 错误显示实际请求：

```text
passed hy4-flash
```

## 判因

```text
不是团队插件契约缺失直接导致唤醒失败。
不是 resume 路径本身的 TEAM_* 错误。
不是 UNKNOWN_MODEL 字面量。

直接失败原因：
  child session 最终 API 请求把 hy4-flash 发给只接受
  deepseek-flash / deepseek-v4-pro 的 provider endpoint。
  provider 返回 INVALID_REQUEST 400。
```

这与用户给出的“UNKNOWN_MODEL 同族问题”一致：模型 id 与 provider 路由/模型表不匹配，只是实际错误码表现为 `INVALID_REQUEST` 而不是 `UNKNOWN_MODEL`。

## 唤醒路径判断

```text
session.origin = subagent
session.provider = spawn
```

因此这些失败样本不是“inactive resident → send_message 冷启动 resume”的常驻成员 turn；它们是 spawn 出来的 child session。常驻成员名（slow-leader/visual-designer/design-lead/team-architect）是 descriptor label，不是 session origin identity。

这也解释了为什么这些 ID 不在 list_agents / dispatch-log：它们是 child Session id。

## dispatch 时间窗

相关审计行：

```text
2026-11-27T13:53:40Z  slow-leader 失败审计
2026-11-27T15:08:00Z  visual-designer 两次失败审计
2026-11-28T04:56:41Z  design-lead 失败审计
54c79582 对应 team-architect 评审失败，尚未写入专门审计行
```

## 建议修复（未执行）

```text
1. 把 team/model-overrides.json 中常驻成员 model 改为当前 child provider 支持的模型
   例如 deepseek-flash 或 deepseek-v4-pro
   或移除覆盖让 preset 生效
2. 复核 team_set_model / roster 持久 override 与 child descriptor 的优先级
3. 再重试常驻成员唤醒
4. 若修模型后仍失败，再按唤醒路径 bug 派插件团队
```

本任务只采证，不改上述配置。
