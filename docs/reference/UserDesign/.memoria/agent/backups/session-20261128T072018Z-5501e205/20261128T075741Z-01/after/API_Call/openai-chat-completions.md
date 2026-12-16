# OpenAI Chat Completions 协议

> 生态位置：OpenAI 原生接口，同时是事实上的「通用兼容层」——DeepSeek、通义千问、Kimi、智谱、vLLM、llama.cpp、Ollama 的 `/v1` 都对齐它。
> 核实状态：2026-11 按官方 API Reference 整理，未逐字段实测；字段随版本演进，以官方文档为准。
> 关联：[[llm-api-protocols-overview]]｜请求见 [[openai-chat-completions-request]]｜返回见 [[openai-chat-completions-response]]｜后继形态 [[openai-responses-request]]

## 基本信息

| 项 | 值 |
|---|---|
| 端点 | `POST https://api.openai.com/v1/chat/completions` |
| 鉴权 | `Authorization: Bearer <API_KEY>` |
| 其它头 | `Content-Type: application/json`；可选 `OpenAI-Organization` / `OpenAI-Project` / `OpenAI-Beta` |
| 流式 | 请求体 `"stream": true` ⇒ `text/event-stream`（SSE） |
| 多轮 | 服务端无状态，每次重传完整 `messages` |
| 兼容性 | 第三方实现通常只落地此协议的子集，多余字段常被静默忽略 |

```bash
curl https://api.openai.com/v1/chat/completions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"你好"}]}'
```

## 请求格式

```json
{
  "model": "gpt-4o-mini",
  "messages": [
    {"role": "system", "content": "你是简洁的助手"},
    {"role": "user", "content": "北京今天天气？"}
  ],
  "temperature": 0.7,
  "max_completion_tokens": 512,
  "stream": false
}
```

### 请求字段

| 字段 | 类型 | 说明 |
|---|---|---|
| `model` | string | **必填**，如 `gpt-4o-mini` |
| `messages` | array | **必填**；`role` ∈ `system` / `developer` / `user` / `assistant` / `tool` |
| `max_completion_tokens` | int | 输出 token 上限；旧字段 `max_tokens` 已废弃，推理模型不接受 |
| `temperature` / `top_p` | number | 采样参数，建议只调其中一个 |
| `n` | int | 候选条数，返回 `choices[]` 多条 |
| `stream` | bool | 是否 SSE 流式 |
| `stream_options` | object | `{"include_usage": true}` 让流末额外发一个 usage 块 |
| `stop` | string 或 array | 停止序列（最多 4 个） |
| `frequency_penalty` / `presence_penalty` | number | 取值 -2～2 |
| `seed` | int | 尽力可复现 |
| `logprobs` / `top_logprobs` | bool / int | 返回对数概率 |
| `response_format` | object | `{"type":"json_object"}` 或 `{"type":"json_schema","json_schema":{"name":..,"schema":{..},"strict":true}}` |
| `tools` / `tool_choice` / `parallel_tool_calls` | array / object / bool | 函数调用配置 |
| `reasoning_effort` | string | 推理模型专用：`minimal` / `low` / `medium` / `high` |
| `user` | string | 终端用户标识（滥用追踪用） |
| `service_tier` | string | `auto` / `default` / `flex` / `priority` |

### content 的两种形态

纯文本可直接给字符串；多模态要写成 parts 数组：

```json
{"role":"user","content":[
  {"type":"text","text":"这张图里是什么？"},
  {"type":"image_url","image_url":{"url":"https://example.com/a.png","detail":"auto"}}
]}
```

其它 part 类型：`input_audio`（`{"data":"<base64>","format":"wav"}`）、`file`（`{"file":{"file_id":"file-abc"}}`）。`detail` ∈ `auto` / `low` / `high`。

### 工具调用三段式

第一步，请求里声明工具（外层 `type` 是官方判别字段，值恒为 `"function"`；`name` / `description` / `parameters` 由调用方自定义。注意 `strict: true` 的约束不止作用于 `parameters`——**凡带该标记的 schema**（如 `response_format.json_schema.schema`）里，每个 object 都必须带 `"additionalProperties": false`，且所有属性都要列进 `required`；要表达「可选」就先在类型里并上 `null`，否则请求返回 400）：

```json
{"tools":[{"type":"function","function":{
  "name":"get_weather",
  "description":"查询某城市天气",
  "parameters":{"type":"object","properties":{"city":{"type":"string"}},"required":["city"],"additionalProperties":false},
  "strict":true
}}]}
```

第二步，模型返回 `finish_reason` 为 `tool_calls`，消息里带调用意图；注意 `arguments` 是 **JSON 字符串**（不是对象）：

```json
{"role":"assistant","content":null,"tool_calls":[
  {"id":"call_abc","type":"function","function":{"name":"get_weather","arguments":"{\"city\":\"北京\"}"}}
]}
```

第三步，每个调用各回一条 `tool` 消息，用 `tool_call_id` 对齐：

```json
{"role":"tool","tool_call_id":"call_abc","content":"{\"temp\":22}"}
```

## 返回格式

```json
{
  "id": "chatcmpl-abc123",
  "object": "chat.completion",
  "created": 1750000000,
  "model": "gpt-4o-mini-2024-07-18",
  "system_fingerprint": "fp_44709d6fcb",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "北京晴，22℃。",
        "refusal": null,
        "annotations": []
      },
      "logprobs": null,
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 25,
    "completion_tokens": 18,
    "total_tokens": 43,
    "prompt_tokens_details": {"cached_tokens": 0},
    "completion_tokens_details": {"reasoning_tokens": 0}
  }
}
```

### 返回字段

| 字段 | 说明 |
|---|---|
| `id` / `object` / `created` / `model` | 响应标识；`object` 恒为 `chat.completion` |
| `system_fingerprint` | 后端配置指纹，用于排查行为漂移 |
| `choices[]` | 候选列表；每项含 `index`、`message`、`finish_reason`、`logprobs` |
| `choices[].message.tool_calls[]` | 工具调用意图，`id` / `function.name` / `function.arguments`（JSON 字符串） |
| `choices[].message.refusal` | 拒答文本（模型拒绝时非空） |
| `finish_reason` | `stop` / `length` / `tool_calls` / `content_filter` / `function_call`（旧） |
| `usage` | `prompt_tokens` / `completion_tokens` / `total_tokens`，附缓存与推理 token 明细 |

## 流式格式（SSE）

每行 `data: <json>`，空行分隔；`object` 变为 `chat.completion.chunk`，正文在 `delta` 里增量下发：

```
data: {"id":"chatcmpl-abc","object":"chat.completion.chunk","created":1750000000,"model":"gpt-4o-mini","choices":[{"index":0,"delta":{"role":"assistant","content":""},"finish_reason":null}]}

data: {"id":"chatcmpl-abc","object":"chat.completion.chunk","created":1750000000,"model":"gpt-4o-mini","choices":[{"index":0,"delta":{"content":"北京"},"finish_reason":null}]}

data: {"id":"chatcmpl-abc","object":"chat.completion.chunk","created":1750000000,"model":"gpt-4o-mini","choices":[{"index":0,"delta":{},"finish_reason":"stop"}]}

data: [DONE]
```

- 末尾 `data: [DONE]` 是**结束哨兵**，不是 JSON，解析时先特判。
- 工具调用流式：`delta.tool_calls[].function.arguments` 按片段累加，需自行拼接后 parse。
- 加 `stream_options.include_usage` 时，`[DONE]` 之前会多一个 `choices: []` 且带 `usage` 的块。

## 错误格式

```json
{"error":{"message":"Incorrect API key provided...","type":"invalid_request_error","param":null,"code":"invalid_api_key"}}
```

- HTTP 401（`authentication_error`）/ 400（`invalid_request_error`）/ 404（模型不存在）/ 429（`rate_limit_exceeded`，看 `Retry-After`）/ 500 / 503。
- 流式请求出错时也会以 `data: {"error":{...}}` 形式下发，之后不发 `[DONE]`。

## 与其它协议的关键差异

- Anthropic 的 `system` 是顶层字段而非 message；Gemini 的角色叫 `model` 而不是 `assistant`（见 [[anthropic-messages-request]]、[[gemini-generatecontent-request]]）。
- 本协议无服务端会话，长对话要自己裁剪；OpenAI 的解法是 [[openai-responses-request]] 的 `previous_response_id`。
- 第三方兼容实现常缺 `response_format.json_schema`、`logprobs`、`n>1`，迁移前先探测能力。

## 来源

- Chat Completions 参考：https://platform.openai.com/docs/api-reference/chat
- 流式事件：https://platform.openai.com/docs/api-reference/chat/streaming
- 函数调用：https://platform.openai.com/docs/guides/function-calling
