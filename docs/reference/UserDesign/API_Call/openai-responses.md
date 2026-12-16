# OpenAI Responses 协议

> 生态位置：OpenAI 的新一代主原语，统一文本生成、函数工具与内置工具（web search / file search / code interpreter / MCP），并支持服务端保存会话。
> 核实状态：2026-11 按官方 API Reference 整理，未逐字段实测；字段随版本演进，以官方文档为准。
> 关联：[[llm-api-protocols-overview]]｜请求见 [[openai-responses-request]]｜返回见 [[openai-responses-response]]｜前代形态 [[openai-chat-completions-request]]

## 基本信息

| 项 | 值 |
|---|---|
| 端点 | `POST https://api.openai.com/v1/responses` |
| 鉴权 | `Authorization: Bearer <API_KEY>`；`Content-Type: application/json` |
| 服务端状态 | `store: true`（默认）时响应被保留，可用 `previous_response_id` 续接多轮 |
| 流式 | SSE，**具名事件**，以 `response.completed` 收尾（**没有** `[DONE]`） |
| 入参/出参 | 入参 `input`（item 数组或字符串），出参 `output`（item 数组） |
| 相对定位 | 与 Chat Completions 并存；新项目官方倾向 Responses |

```bash
curl https://api.openai.com/v1/responses \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model":"gpt-5","input":"你好"}'
```

## 请求格式

```json
{
  "model": "gpt-5",
  "instructions": "你是简洁的助手",
  "input": [
    {"role": "user", "content": [{"type": "input_text", "text": "北京今天天气？"}]}
  ],
  "max_output_tokens": 512,
  "store": true,
  "reasoning": {"effort": "medium", "summary": "auto"},
  "text": {"format": {"type": "text"}}
}
```

### 请求字段

| 字段 | 类型 | 说明 |
|---|---|---|
| `model` | string | **必填** |
| `input` | string 或 array | **必填**；字符串等价于一条 user 消息；数组元素为 item |
| `instructions` | string | 系统级指令，替代 Chat Completions 的 `system` 消息 |
| `previous_response_id` | string | 接续上一轮响应，无需重发历史 |
| `max_output_tokens` | int | 输出上限（**含**推理 token） |
| `store` | bool | 是否让服务端保存该响应（默认 true，保留期按官方策略） |
| `stream` | bool | 是否 SSE 流式 |
| `reasoning` | object | `{"effort":"minimal|low|medium|high","summary":"auto|concise|detailed"}` |
| `text` | object | 输出格式约束：`{"format":{"type":"text"}}` / `{"type":"json_object"}` / `{"type":"json_schema","name":..,"schema":{..},"strict":true}` |
| `tools` | array | 函数工具（**扁平**结构）与内置工具 |
| `tool_choice` / `parallel_tool_calls` / `max_tool_calls` | | 工具选择与并行控制 |
| `background` | bool | 后台模式（长任务，配 `GET /v1/responses/{id}` 轮询） |
| `truncation` | string | `auto` / `disabled`，历史超长时是否自动截断 |
| `include` | array | 额外回传项，如 `["reasoning.encrypted_content"]` |
| `temperature` / `top_p` | number | 采样 |

### input 的 item 类型

| item | 结构 |
|---|---|
| 消息 | `{"type":"message","role":"user","content":[{"type":"input_text","text":".."}]}` |
| 图片 | content part `{"type":"input_image","image_url":"https://.."}`（也支持 base64 的 `file_id`） |
| 文件 | content part `{"type":"input_file","file_id":".."}` |
| 工具结果 | `{"type":"function_call_output","call_id":"call_abc","output":"{\"temp\":22}"}` |
| 引用旧项 | `{"type":"item_reference","id":"msg_.."}` |

`role` 可用 `user` / `system` / `developer` / `assistant`（`instructions` 与 system 消息等价，二选一）。

### 工具声明（与 Chat Completions 不同：无 `function` 包裹）

```json
{"tools":[
  {"type":"function","name":"get_weather","description":"查询城市天气",
   "parameters":{"type":"object","properties":{"city":{"type":"string"}},"required":["city"],"additionalProperties":false},
   "strict":true},
  {"type":"web_search"},
  {"type":"file_search","vector_store_ids":["vs_123"]},
  {"type":"code_interpreter","container":{"type":"auto"}},
  {"type":"mcp","server_label":"deepwiki","server_url":"https://mcp.example.com/sse"}
]}
```

注意 `strict: true` 的硬约束与 Chat Completions 相同：**凡带该标记的 schema**（工具 `parameters`、`text.format` 里的 `json_schema.schema`）中，每个 object 都必须带 `"additionalProperties": false`，所有属性都要列进 `required`；要表达「可选」就先在类型里并上 `null`，否则请求返回 400。

### 工具回路

1. 模型输出一个 `function_call` item（带 `call_id` 与 `arguments` JSON 字符串）。
2. 下一轮请求用 `previous_response_id` 续接，并在 `input` 里追加 `function_call_output` item。
3. 内置工具（web_search 等）由服务端自己执行，调用方无需回传结果。

## 返回格式

```json
{
  "id": "resp_68abc",
  "object": "response",
  "created_at": 1750000000,
  "status": "completed",
  "model": "gpt-5",
  "output": [
    {"type": "reasoning", "id": "rs_1", "summary": []},
    {"type": "message", "id": "msg_1", "role": "assistant", "status": "completed",
     "content": [{"type": "output_text", "text": "北京晴，22℃。", "annotations": []}]}
  ],
  "error": null,
  "incomplete_details": null,
  "usage": {
    "input_tokens": 25,
    "input_tokens_details": {"cached_tokens": 0},
    "output_tokens": 18,
    "output_tokens_details": {"reasoning_tokens": 64},
    "total_tokens": 43
  },
  "previous_response_id": null,
  "parallel_tool_calls": true,
  "tool_choice": "auto",
  "tools": [],
  "temperature": 1.0,
  "top_p": 1.0,
  "store": true,
  "background": false,
  "text": {"format": {"type": "text"}}
}
```

### 返回字段

| 字段 | 说明 |
|---|---|
| `status` | `queued` / `in_progress` / `completed` / `incomplete` / `failed` / `cancelled` |
| `output[]` | 有序 item 列表，常见 `reasoning`、`message`、`function_call`，以及内置工具结果（`web_search_call` / `file_search_call` / `code_interpreter_call` / `mcp_call`） |
| `output[].content[].type` | `output_text`（带 `annotations`，如 `url_citation`）、`refusal` |
| `output[].type=function_call` | `name` / `arguments`（JSON 字符串）/ `call_id` / `status` |
| `incomplete_details.reason` | `max_output_tokens` / `content_filter` |
| `usage` | `input_tokens` / `output_tokens` / `total_tokens`（**不叫** prompt/completion） |
| `error` | 失败时 `{"code":..,"message":..}`，否则 `null` |

文本便捷读取：官方 SDK 提供 `response.output_text` 聚合属性；**原始 HTTP 响应体里没有该字段**，需自己遍历 `output[]` 里 `message.content[*].text` 拼接。

## 流式格式（具名事件 SSE）

```
event: response.created
data: {"type":"response.created","sequence_number":0,"response":{"id":"resp_68abc","status":"in_progress",...}}

event: response.output_item.added
data: {"type":"response.output_item.added","sequence_number":1,"output_index":0,"item":{"type":"message","id":"msg_1",...}}

event: response.output_text.delta
data: {"type":"response.output_text.delta","sequence_number":3,"item_id":"msg_1","output_index":0,"content_index":0,"delta":"北"}

event: response.output_text.done
data: {"type":"response.output_text.done","sequence_number":5,"item_id":"msg_1","output_index":0,"content_index":0,"text":"北京晴，22℃。"}

event: response.completed
data: {"type":"response.completed","sequence_number":6,"response":{"id":"resp_68abc","status":"completed","usage":{...}}}
```

主要事件：`response.created` / `response.in_progress` / `response.output_item.added` / `response.content_part.added` / `response.output_text.delta` / `response.output_text.done` / `response.function_call_arguments.delta` / `response.function_call_arguments.done` / `response.reasoning_summary_text.delta` / `response.output_item.done` / `response.completed` / `response.failed` / `response.incomplete` / `error`。

- 有 `sequence_number` 可用于检测丢序；`event:` 行与 `data.type` 一致，按 `event:` 分发更稳。
- 结束靠 `response.completed`（或 `failed` / `incomplete`），**没有** `[DONE]`。

## 错误格式

```json
{"error":{"message":"Missing required parameter: 'model'.","type":"invalid_request_error","param":"model","code":null}}
```

- 与 Chat Completions 同构；流式期间出错会以 `error` 事件下发，之后无 `response.completed`。
- 后台模式（`background: true`）的失败体现在 `status: failed` 与 `error` 字段，而非 HTTP 状态码。

## 与其它协议的关键差异

- 没有 `messages` / `choices`：入参 `input`、出参 `output[]`（item 数组），文本要自己从 item 里取。
- 没有 `max_tokens`：用 `max_output_tokens`；token 计量叫 `input_tokens` / `output_tokens`。
- 系统提示从 message 变 `instructions`；结构化输出从 `response_format` 变 `text.format`。
- 工具定义扁平化（无 `function` 包裹）；工具结果用 `function_call_output` item，而不是 `role: "tool"` 消息。
- 服务端有状态（Chat Completions 无状态），多轮只需传 `previous_response_id`。

## 来源

- Responses 参考：https://platform.openai.com/docs/api-reference/responses
- 迁移指南（Chat Completions → Responses）：https://platform.openai.com/docs/guides/migrate-to-responses
- 流式事件：https://platform.openai.com/docs/guides/streaming-responses
