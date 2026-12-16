# 大语言模型 API 协议总览

> 本目录逐协议记录「请求怎么写、返回怎么读」，每个主流协议一篇。内容以官方文档要点整理（2026-11），未逐字段实测，字段随版本演进以官方为准。
> 关联：[[openai-chat-completions-request]] · [[openai-responses-request]] · [[anthropic-messages-request]] · [[gemini-generatecontent-request]] · [[bedrock-converse-request]] · [[ollama-chat-request]]

## 协议清单

| 协议 | 端点形态 | 鉴权 | 角色命名 | 流式编码 | 文件 |
|---|---|---|---|---|---|
| OpenAI Chat Completions | `POST /v1/chat/completions` | `Authorization: Bearer` | system / user / assistant / tool | SSE + `[DONE]` | [openai-chat-completions.md](openai-chat-completions.md) |
| OpenAI Responses | `POST /v1/responses` | `Authorization: Bearer` | user / assistant（系统走 `instructions`） | SSE 具名事件 | [openai-responses.md](openai-responses.md) |
| Anthropic Messages | `POST /v1/messages` | `x-api-key` + `anthropic-version` | user / assistant（`system` 顶层） | SSE 具名事件 | [anthropic-messages.md](anthropic-messages.md) |
| Google Gemini | `POST /v1beta/models/{model}:generateContent` | `x-goog-api-key` | user / **model** | SSE（`alt=sse`） | [google-gemini.md](google-gemini.md) |
| AWS Bedrock Converse | `POST /model/{modelId}/converse` | SigV4 / Bearer | user / assistant | AWS Event Stream | [aws-bedrock-converse.md](aws-bedrock-converse.md) |
| Ollama 原生 | `POST /api/chat` | 无 | system / user / assistant / tool | **NDJSON** | [ollama-native.md](ollama-native.md) |

## 跨协议对照（最容易踩的五处）

1. **鉴权**：`Authorization: Bearer`（OpenAI 系、Bedrock API Key）；`x-api-key` + 必填 `anthropic-version`（Claude）；`x-goog-api-key`（Gemini）；AWS SigV4 签名（Bedrock）。
2. **系统提示**：Chat Completions 是 `messages[0].role = system`；Anthropic 是顶层 `system`；Gemini 是 `systemInstruction`；Bedrock 是顶层 `system` 数组；Responses 是 `instructions`。
3. **流式结束信号**：Chat Completions 发 `data: [DONE]`；Anthropic / Responses 以具名事件收尾（`message_stop` / `response.completed`）；Gemini 靠流自然结束；Ollama 末行 `done:true`；Bedrock 是二进制事件流的 `messageStop` + `metadata`。
4. **token 计量字段**：`usage.prompt_tokens / completion_tokens / total_tokens`（Chat Completions）；`usage.input_tokens / output_tokens`（Responses、Anthropic、Bedrock）；`usageMetadata.promptTokenCount / ...`（Gemini）；顶层 `prompt_eval_count / eval_count`（Ollama）。
5. **工具调用形态**：Chat Completions 走 `tools` + `role: "tool"` 消息（`arguments` 是 JSON 字符串）；Anthropic 是 `tool_use` / `tool_result` content block；Gemini 是 `functionCall` / `functionResponse` part；Bedrock 是 `toolUse` / `toolResult` block；Ollama 借 OpenAI 形状但 `arguments` 是对象。

## 选择建议

- **要最大生态兼容** → OpenAI Chat Completions：网关、SDK、第三方模型几乎都支持。
- **要服务端会话或内置工具（web search、file search、code interpreter、MCP）** → Responses。
- **Claude 专属能力（长上下文缓存、extended thinking）** → Anthropic Messages。
- **多模态、超长上下文、Google 生态** → Gemini。
- **一套代码切多家模型，且已在 AWS** → Bedrock Converse。
- **本地跑开源权重** → Ollama（或它的 `/v1` 兼容层，可直接复用 OpenAI SDK）。

## 一条通用建议

把「协议适配」做成薄封装层：内部统一成 `messages[]` + `tool_calls` + `usage` 三个中立结构，各家只做进出映射。这样新增一家只需写一个 adapter，而不是改散落各处的调用点。
