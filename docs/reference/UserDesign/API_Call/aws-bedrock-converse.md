# AWS Bedrock Converse 协议

> 生态位置：AWS Bedrock 的统一模型接口——用一套 schema 调 Claude、Nova、Llama、Mistral、Cohere 等多家模型，屏蔽各家原生格式。
> 核实状态：2026-11 按 AWS API Reference 整理，未逐字段实测；字段随版本演进，以官方文档为准。
> 关联：[[llm-api-protocols-overview]]｜请求见 [[bedrock-converse-request]]｜返回见 [[bedrock-converse-response]]

## 基本信息

| 项 | 值 |
|---|---|
| 端点 | `POST https://bedrock-runtime.{region}.amazonaws.com/model/{modelId}/converse` |
| 流式 | 同路径尾换 `/converse-stream` |
| 鉴权 | AWS SigV4 签名（`Authorization: AWS4-HMAC-SHA256 Credential=..`、`X-Amz-Date`、必要时 `X-Amz-Security-Token`）；或 Bedrock API Key 走 `Authorization: Bearer <key>` |
| 模型位置 | **`modelId` 在 URL 路径里**，请求体不含 model |
| 流式编码 | **不是 SSE**，是 AWS Event Stream（`application/vnd.amazon.eventstream` 二进制帧） |
| 多轮 | 无服务端状态，重传 `messages` |
| 请求头 | `Content-Type: application/json`、`Accept: application/json` |

```bash
aws bedrock-runtime converse \
  --model-id anthropic.claude-sonnet-4-5-20250929-v1:0 \
  --messages '[{"role":"user","content":[{"text":"你好"}]}]'
```

## 请求格式

```json
{
  "messages": [
    {"role": "user", "content": [{"text": "北京今天天气？"}]}
  ],
  "system": [{"text": "你是简洁的助手"}],
  "inferenceConfig": {
    "maxTokens": 1024,
    "temperature": 0.7,
    "topP": 0.9,
    "stopSequences": ["END"]
  }
}
```

### 请求字段

| 字段 | 类型 | 说明 |
|---|---|---|
| `messages` | array | **必填**；`role` ∈ `user` / `assistant`；`content` 是 block 数组 |
| `content[]` block | | `{"text":..}` / `{"image":{"format":"png","source":{"bytes":"<base64>"}}}` / `{"document":{..}}` / `{"toolUse":..}` / `{"toolResult":..}` / `{"guardContent":{..}}` |
| `system` | array | `[{"text":".."}]`，**block 数组**而非字符串 |
| `inferenceConfig` | object | `maxTokens`（必需）/ `temperature`（0～1）/ `topP` / `stopSequences` |
| `toolConfig` | object | `{"tools":[{"toolSpec":{"name":..,"description":..,"inputSchema":{"json":{JSON Schema}}}}],"toolChoice":{"auto":{}}}`；`toolChoice` 形如 `{"auto":{}}` / `{"any":{}}` / `{"tool":{"name":".."}}` |
| `guardrailConfig` | object | 护栏：`guardrailIdentifier` / `guardrailVersion` / `trace` |
| `additionalModelRequestFields` | object | 透传模型私有参数（如 Claude 的 `thinking`、Llama 的 `top_k`） |
| `requestMetadata` | object | 请求元数据（追踪、标签） |

### 工具回路

模型输出（在 `output.message.content` 里）：

```json
{"toolUse":{"toolUseId":"tooluse_abc","name":"get_weather","input":{"city":"北京"}}}
```

回传时追加一条 user 消息：

```json
{"role":"user","content":[{"toolResult":{"toolUseId":"tooluse_abc","content":[{"text":"22℃"}],"status":"success"}}]}
```

## 返回格式

```json
{
  "output": {
    "message": {
      "role": "assistant",
      "content": [{"text": "北京晴，22℃。"}]
    }
  },
  "stopReason": "end_turn",
  "usage": {
    "inputTokens": 26,
    "outputTokens": 18,
    "totalTokens": 44,
    "cacheReadInputTokens": 0,
    "cacheWriteInputTokens": 0
  },
  "metrics": {"latencyMs": 812}
}
```

### 返回字段

| 字段 | 说明 |
|---|---|
| `output.message.role` | 恒为 `assistant` |
| `output.message.content[]` | block 数组：`text` / `toolUse` / `reasoningContent`（部分模型） |
| `stopReason` | `end_turn` / `max_tokens` / `stop_sequence` / `tool_use` / `guardrail_intervened` / `content_filtered` |
| `usage` | `inputTokens` / `outputTokens` / `totalTokens`，附缓存 token 字段（看模型支持） |
| `metrics.latencyMs` | 服务端耗时 |
| 无 `id` / `created` | 请求标识看响应头 `x-amzn-RequestId` |

## 流式格式（AWS Event Stream）

`POST .../model/{modelId}/converse-stream` 返回**二进制事件流**（不是 SSE，不能按行读）：每帧含 headers（`:event-type`、`:content-type`、`:message-type`）+ JSON payload。

| `:event-type` | payload 要点 |
|---|---|
| `messageStart` | `{"role":"assistant"}` |
| `contentBlockStart` | 工具调用开始：`{"start":{"toolUse":{"toolUseId":"..","name":".."}}}` |
| `contentBlockDelta` | 文本：`{"delta":{"text":"北"}}`；工具入参：`{"delta":{"toolUse":{"input":"{\"ci"}}}`（**JSON 字符串增量**） |
| `contentBlockStop` | 该 block 结束 |
| `messageStop` | `{"stopReason":"end_turn"}` |
| `metadata` | `usage` 与 `metrics` |

实际使用时直接用 SDK（boto3 `converse_stream` 会把帧解成 dict 事件）。

## 错误格式

```json
{"message": "The security token included in the request is invalid.", "__type": "UnrecognizedClientException"}
```

- 部分接口返回大写开头的 `Message` 字段，解析时两者都兼容。
- 常见：HTTP 400 `ValidationException`、403 `AccessDeniedException`、404 `ResourceNotFoundException`、429 `ThrottlingException`、500 `InternalServerException`；响应头 `x-amzn-ErrorType` 带错误类型。

## 与其它协议的关键差异

- 唯一把模型名放 **URL 路径**、body 里没有 model 的主流协议。
- 鉴权是 AWS SigV4 签名（或 Bedrock API Key），而非静态 x-api-key / Bearer。
- 流式不是 SSE，是 AWS 二进制事件流，不能按行解析。
- 一套 schema 跨厂商模型 ⇒ 换模型不改代码；但模型私有参数要走 `additionalModelRequestFields`。

## 来源

- Converse：https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_Converse.html
- ConverseStream：https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_ConverseStream.html
- 工具使用：https://docs.aws.amazon.com/bedrock/latest/userguide/tool-use.html
