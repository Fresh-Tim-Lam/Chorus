# Ollama 原生 chat 协议

> 生态位置：本地/自托管推理的主流入口（llama.cpp + GGUF 生态），默认监听 `127.0.0.1:11434`，无鉴权。
> 核实状态：2026-11 按官方 API 文档整理，未逐字段实测；字段随版本演进，以官方文档为准。
> 关联：[[llm-api-protocols-overview]]｜请求见 [[ollama-chat-request]]｜返回见 [[ollama-chat-response]]｜兼容层 [[openai-chat-completions-request]]

## 基本信息

| 项 | 值 |
|---|---|
| 端点 | `POST http://localhost:11434/api/chat` |
| 其它端点 | `/api/generate`（单轮补全）/ `/api/embed` / `/api/tags`（模型列表）/ `/api/ps`（运行中）/ `/api/pull` / `/api/show` / `/api/delete` |
| 鉴权 | 无（本地）；暴露公网请自行加反代鉴权 |
| 流式 | **默认 `stream: true`**，返回 **NDJSON**（每行一个完整 JSON），不是 SSE |
| 多轮 | 无服务端状态，`messages` 全量重传 |
| OpenAI 兼容 | 另有 `POST /v1/chat/completions`，可直接用 OpenAI SDK |

```bash
curl http://localhost:11434/api/chat \
  -H "Content-Type: application/json" \
  -d '{"model":"llama3.1:8b","messages":[{"role":"user","content":"你好"}],"stream":false}'
```

## 请求格式

```json
{
  "model": "llama3.1:8b",
  "messages": [
    {"role": "system", "content": "你是简洁的助手"},
    {"role": "user", "content": "北京今天天气？"}
  ],
  "stream": false,
  "options": {
    "temperature": 0.7,
    "num_predict": 256,
    "top_p": 0.9,
    "seed": 42,
    "num_ctx": 4096
  }
}
```

### 请求字段

| 字段 | 类型 | 说明 |
|---|---|---|
| `model` | string | **必填**，如 `llama3.1:8b` |
| `messages` | array | **必填**；`role` ∈ `system` / `user` / `assistant` / `tool` |
| `stream` | bool | 缺省 `true`（**与 OpenAI 相反**） |
| `format` | string 或 object | `"json"` 或 JSON Schema 对象（结构化输出） |
| `options` | object | 采样参数：`temperature` / `top_p` / `top_k` / `num_predict`（输出上限）/ `num_ctx`（上下文窗口）/ `seed` / `stop` / `repeat_penalty` |
| `tools` | array | **OpenAI 形状**：`[{"type":"function","function":{name,description,parameters}}]` |
| `think` | bool 或 string | 思考模型开关（部分模型支持 `"low"` / `"high"`） |
| `keep_alive` | string | 模型驻留时长，如 `"5m"`、`-1`（常驻） |
| `images` | string[] | 挂在**消息**上的多模态数据，值为 base64（无 data URI 前缀） |

### 多轮与工具

- 带图：`{"role":"user","content":"这是什么？","images":["iVBORw0..."]}`
- 模型工具调用：`{"role":"assistant","content":"","tool_calls":[{"function":{"name":"get_weather","arguments":{"city":"北京"}}}]}`（`arguments` 是**对象**，不是 JSON 字符串）
- 工具结果回传：`{"role":"tool","content":"22℃","tool_name":"get_weather"}`（新版按 `tool_name` 对齐；旧版用 `tool_call_id`）

## 返回格式（非流式）

```json
{
  "model": "llama3.1:8b",
  "created_at": "2026-11-28T07:36:20.123456Z",
  "message": {
    "role": "assistant",
    "content": "北京晴，22℃。"
  },
  "done": true,
  "done_reason": "stop",
  "total_duration": 4883585245,
  "load_duration": 38487163,
  "prompt_eval_count": 26,
  "prompt_eval_duration": 29523000,
  "eval_count": 298,
  "eval_duration": 4647891000
}
```

### 返回字段

| 字段 | 说明 |
|---|---|
| `message.role` / `message.content` | 生成结果；`message.thinking` 承载思考内容（模型支持时） |
| `message.tool_calls[]` | 工具调用，`function.name` + `function.arguments`（对象） |
| `done` | 是否结束；流式时中间帧为 `false` |
| `done_reason` | `stop` / `length` / `load` |
| `total_duration` / `load_duration` / `prompt_eval_duration` / `eval_duration` | 纳秒级耗时 |
| `prompt_eval_count` / `eval_count` | 输入 / 输出 token 数（**没有 `usage` 对象**） |

## 流式格式（NDJSON）

`stream: true`（默认）时响应体逐行输出 JSON，**一行一个对象**，无 `data:` 前缀、无 `[DONE]`：

```
{"model":"llama3.1:8b","created_at":"2026-11-28T07:36:20Z","message":{"role":"assistant","content":"北"},"done":false}
{"model":"llama3.1:8b","created_at":"2026-11-28T07:36:20Z","message":{"role":"assistant","content":"京"},"done":false}
{"model":"llama3.1:8b","created_at":"2026-11-28T07:36:21Z","message":{"role":"assistant","content":""},"done":true,"done_reason":"stop","total_duration":4883585245,"prompt_eval_count":26,"eval_count":18}
```

- 最后一行 `done: true` 携带全部统计；客户端按行 `JSON.parse` 即可。
- 工具调用流式时，`tool_calls` 一般在中间帧一次性下发（不需拼接参数）。

## 错误格式

```json
{"error": "model \"qwen3:32b\" not found, try pulling it first"}
```

- HTTP 404 / 400 / 500 配合单个 `error` 字符串（**没有错误码枚举**，只能看文本）。

## 与其它协议的关键差异

- 默认流式（OpenAI / Anthropic / Gemini / Bedrock 默认非流式），不显式写 `stream:false` 会拿到流。
- 流式编码是 NDJSON 而非 SSE。
- 无 `usage`：token 统计在顶层 `prompt_eval_count` / `eval_count`，时长单位纳秒。
- 工具定义复用 OpenAI 形状，但 `arguments` 是对象、结果消息用 `role: "tool"` + `tool_name`。
- 采样参数藏在 `options` 下；结构化输出用 `format`。

## 来源

- Chat API：https://github.com/ollama/ollama/blob/main/docs/api.md
- OpenAI 兼容说明：https://github.com/ollama/ollama/blob/main/docs/openai.md
