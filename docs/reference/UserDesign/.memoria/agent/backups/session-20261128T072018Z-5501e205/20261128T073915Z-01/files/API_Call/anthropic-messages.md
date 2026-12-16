# Anthropic Messages 协议

> 生态位置：Claude 官方 API（`api.anthropic.com`）；AWS Bedrock 与 Google Vertex AI 上的 Claude 只换外层包装，内核仍是 Messages 形态。
> 核实状态：2026-11 按官方 API Reference 整理，未逐字段实测；字段随版本演进，以官方文档为准。
> 关联：[[llm-api-protocols-overview]]｜请求见 [[anthropic-messages-request]]｜返回见 [[anthropic-messages-response]]｜对照 [[openai-chat-completions-request]]

## 基本信息

| 项 | 值 |
|---|---|
| 端点 | `POST https://api.anthropic.com/v1/messages` |
| 鉴权 | `x-api-key: <API_KEY>`（**不是** `Authorization: Bearer`） |
| 版本头 | `anthropic-version: 2023-06-01`（**必填**）；实验特性再加 `anthropic-beta: flag1,flag2` |
| 其它头 | `content-type: application/json` |
| 流式 | 请求体 `"stream": true` ⇒ 具名事件 SSE |
| 多轮 | 无服务端状态，重传 `messages` |
| 计量 | `usage` 含缓存读写字段 |

```bash
curl https://api.anthropic.com/v1/messages \
  -H "x-api-key: $ANTHROPIC_API_KEY" \
  -H "anthropic-version: 2023-06-01" \
  -H "content-type: application/json" \
  -d '{"model":"claude-sonnet-4-5","max_tokens":256,"messages":[{"role":"user","content":"你好"}]}'
```

## 请求格式

```json
{
  "model": "claude-sonnet-4-5",
  "max_tokens": 1024,
  "system": "你是简洁的助手",
  "messages": [
    {"role": "user", "content": "北京今天天气？"}
  ],
  "temperature": 0.7,
  "stop_sequences": ["END"]
}
```

### 请求字段

| 字段 | 类型 | 说明 |
|---|---|---|
| `model` | string | **必填** |
| `max_tokens` | int | **必填**（缺了直接 400，这是与 OpenAI 最大的手感差异） |
| `messages` | array | **必填**；`role` 只能 `user` / `assistant`；必须 user 开头、角色交替（**system 不在这个数组里**） |
| `system` | string 或 block 数组 | 系统提示，**顶层字段**；block 形态可加缓存点：`{"type":"text","text":"..","cache_control":{"type":"ephemeral"}}` |
| `temperature` | number | 0～1（开 thinking 时必须为 1） |
| `top_p` / `top_k` | number | 采样 |
| `stop_sequences` | string[] | 停止序列 |
| `stream` | bool | 是否流式 |
| `metadata` | object | `{"user_id":".."}` |
| `tools` / `tool_choice` | array / object | 见下；`tool_choice` ∈ `{"type":"auto"}` / `{"type":"any"}` / `{"type":"tool","name":".."}`，可加 `"disable_parallel_tool_use": true` |
| `thinking` | object | `{"type":"enabled","budget_tokens":2048}` 或 `{"type":"disabled"}` |
| `service_tier` | string | `auto` / `standard_only` |

### content 是 block 数组（不是字符串）

```json
{"role":"user","content":[
  {"type":"text","text":"这张图里是什么？"},
  {"type":"image","source":{"type":"base64","media_type":"image/png","data":"iVBORw0..."}}
]}
```

- 图片也可用 URL：`{"type":"image","source":{"type":"url","url":"https://.."}}`
- 文档：`{"type":"document","source":{"type":"base64","media_type":"application/pdf","data":".."}}`
- 工具调用块（assistant 侧）：`{"type":"tool_use","id":"toolu_01A","name":"get_weather","input":{"city":"北京"}}`
- 工具结果块（user 侧）：`{"type":"tool_result","tool_use_id":"toolu_01A","content":[{"type":"text","text":"22℃"}],"is_error":false}`
- 思考块回传：`{"type":"thinking","thinking":"..","signature":".."}`、`{"type":"redacted_thinking","data":".."}`

### 工具调用回路

工具声明**没有** `type: function` 包裹，参数 schema 字段名叫 `input_schema`：

```json
{"tools":[{
  "name":"get_weather",
  "description":"查询城市天气",
  "input_schema":{"type":"object","properties":{"city":{"type":"string"}},"required":["city"]}
}]}
```

模型返回 `stop_reason: "tool_use"`，assistant content 里出现 `tool_use` 块。回传时：把**模型那条 assistant 消息原样**放进 `messages`，再追加一条 `user` 消息，其 content 是 `tool_result` 块。并行调用就是同一轮多个 `tool_use` → 对应多个 `tool_result`。

## 返回格式

```json
{
  "id": "msg_01XyZ",
  "type": "message",
  "role": "assistant",
  "model": "claude-sonnet-4-5",
  "content": [
    {"type": "text", "text": "北京晴，22℃。"}
  ],
  "stop_reason": "end_turn",
  "stop_sequence": null,
  "usage": {
    "input_tokens": 2095,
    "cache_creation_input_tokens": 0,
    "cache_read_input_tokens": 0,
    "output_tokens": 503
  }
}
```

### 返回字段

| 字段 | 说明 |
|---|---|
| `type` | 恒为 `message` |
| `content[]` | block 数组：`text` / `thinking` / `redacted_thinking` / `tool_use` / `server_tool_use` / `web_search_tool_result` 等；文本要遍历取 `type == "text"` 的块 |
| `stop_reason` | `end_turn` / `max_tokens` / `stop_sequence` / `tool_use` / `pause_turn` / `refusal` |
| `stop_sequence` | 命中的停止序列原文 |
| `usage` | `input_tokens` / `output_tokens` / `cache_creation_input_tokens` / `cache_read_input_tokens`；**无** `total_tokens`，需自加 |
| 无 `choices` | 候选只有一条，不存在 `n` 参数 |

## 流式格式（具名事件 SSE）

```
event: message_start
data: {"type":"message_start","message":{"id":"msg_01XyZ","type":"message","role":"assistant","content":[],"model":"claude-sonnet-4-5","stop_reason":null,"usage":{"input_tokens":25,"output_tokens":1}}}

event: content_block_start
data: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"北京"}}

event: content_block_stop
data: {"type":"content_block_stop","index":0}

event: message_delta
data: {"type":"message_delta","delta":{"stop_reason":"end_turn","stop_sequence":null},"usage":{"output_tokens":18}}

event: message_stop
data: {"type":"message_stop"}
```

- `delta.type` ∈ `text_delta` / `input_json_delta`（工具入参增量，字段 `partial_json`，需拼接）/ `thinking_delta` / `signature_delta`。
- 另有 `event: ping`（保活，忽略即可）与 `event: error`。
- `usage.input_tokens` 只在 `message_start` 给，`output_tokens` 在 `message_delta` 累计。

## 错误格式

```json
{"type":"error","error":{"type":"invalid_request_error","message":"max_tokens: Field required"},"request_id":"req_011C"}
```

错误类型：`invalid_request_error` / `authentication_error` / `permission_error` / `not_found_error` / `request_too_large` / `rate_limit_error` / `api_error` / `overloaded_error`。

- HTTP **529** `overloaded_error` 是 Claude 特有状态码（其他家过载一般也用 503）。
- 每个响应带 `request-id` 响应头，报障时一并提供。

## 与其它协议的关键差异

- 鉴权 `x-api-key` + 必填 `anthropic-version`；OpenAI 用 Bearer、Gemini 用 `x-goog-api-key`。
- `max_tokens` 必填；`system` 是顶层字段；`messages` 不允许 system 角色、通常要求角色交替。
- 工具定义与工具结果都是 content block（`tool_use` / `tool_result`），不是独立字段或 `role: tool` 消息。
- 返回没有 `choices` 包装，用 `stop_reason` 而非 `finish_reason`，`usage` 无 total。

## 来源

- Messages API 参考：https://platform.claude.com/docs/en/api/messages
- 流式说明：https://platform.claude.com/docs/en/build-with-claude/streaming
- 工具调用总览：https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
