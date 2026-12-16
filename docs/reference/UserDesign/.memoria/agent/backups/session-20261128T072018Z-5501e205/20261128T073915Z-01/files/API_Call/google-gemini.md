# Google Gemini（generateContent）协议

> 生态位置：Google AI Studio / Gemini API（`generativelanguage.googleapis.com`）；Vertex AI 上的同构接口换端点与鉴权（`{region}-aiplatform.googleapis.com/v1/projects/{p}/locations/{l}/publishers/google/models/{model}:generateContent`，用 OAuth Bearer）。
> 核实状态：2026-11 按官方 REST 文档整理，未逐字段实测；字段随版本演进，以官方文档为准。
> 关联：[[llm-api-protocols-overview]]｜请求见 [[gemini-generatecontent-request]]｜返回见 [[gemini-generatecontent-response]]

## 基本信息

| 项 | 值 |
|---|---|
| 端点 | `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` |
| 流式 | 同路径改 `:streamGenerateContent?alt=sse` |
| 鉴权 | `x-goog-api-key: <API_KEY>`（也支持 `?key=`，但不建议把密钥放 URL） |
| 角色命名 | `user` / `model`（**不是 assistant**） |
| 多轮 | 无服务端状态，重传 `contents`；显式缓存走 `cachedContents` |
| API 版本 | 路径里的 `v1beta` 为常用版；部分特性只在 beta 开放 |

```bash
curl "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent" \
  -H "x-goog-api-key: $GEMINI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"contents":[{"role":"user","parts":[{"text":"你好"}]}]}'
```

## 请求格式

```json
{
  "systemInstruction": {"parts": [{"text": "你是简洁的助手"}]},
  "contents": [
    {"role": "user", "parts": [{"text": "北京今天天气？"}]}
  ],
  "generationConfig": {
    "temperature": 1.0,
    "topP": 0.95,
    "topK": 40,
    "maxOutputTokens": 1024,
    "stopSequences": ["END"]
  }
}
```

### 请求字段

| 字段 | 类型 | 说明 |
|---|---|---|
| `contents` | array | **必填**；每项 `{role, parts[]}`，`role` 缺省视为 `user` |
| `parts[]` | array | 内容单元：`{"text":..}` / `{"inlineData":{"mimeType":"image/png","data":"<base64>"}}` / `{"fileData":{"mimeType":..,"fileUri":"gs://.."}}` / `{"functionCall":..}` / `{"functionResponse":..}` / `{"thought":true,..}` |
| `systemInstruction` | object | `{role?, parts[]}`，系统提示（**不在 contents 里**） |
| `generationConfig` | object | 采样与输出约束，见下表 |
| `tools` | array | 函数工具：`[{"functionDeclarations":[{name,description,parameters}]}]`；也可开内置工具（`googleSearch` / `codeExecution` / `urlContext` / `googleMaps`） |
| `toolConfig` | object | `{"functionCallingConfig":{"mode":"AUTO","allowedFunctionNames":[..]}}`，mode ∈ `AUTO` / `ANY` / `NONE` |
| `safetySettings` | array | `[{"category":"HARM_CATEGORY_HARASSMENT","threshold":"BLOCK_MEDIUM_AND_ABOVE"}]` |
| `cachedContent` | string | 引用已缓存内容，如 `cachedContents/abc123` |

### generationConfig 常用项

| 字段 | 说明 |
|---|---|
| `temperature` | 默认 1.0，范围 0～2 |
| `topP` / `topK` | 采样 |
| `maxOutputTokens` | 输出上限（**含**思考 token） |
| `candidateCount` | 候选数，对应 `candidates[]` |
| `stopSequences` | 最多 5 个 |
| `presencePenalty` / `frequencyPenalty` | 重复惩罚 |
| `seed` | 尽力可复现 |
| `responseMimeType` | `text/plain` / `application/json`（结构化输出必选 json） |
| `responseSchema` | OpenAPI 子集 Schema（新旧模型都用） |
| `thinkingConfig` | `{"thinkingBudget":1024,"includeThoughts":true}`；新一代模型改用 `thinkingLevel`（`low` / `high`） |
| `mediaResolution` | 多模态分辨率档位 |

### 工具调用回路

模型在 `parts` 里返回：

```json
{"functionCall":{"name":"get_weather","args":{"city":"北京"},"id":"call_1"}}
```

回传时把模型那条 content **原样**加入 `contents`，再追加一条 `role: "user"` 的 content，内含：

```json
{"functionResponse":{"name":"get_weather","response":{"temp":22},"id":"call_1"}}
```

`id` 用于对齐并行调用（新版与多工具场景必须回填，旧版可省）。

## 返回格式

```json
{
  "candidates": [
    {
      "content": {"parts": [{"text": "北京晴，22℃。"}], "role": "model"},
      "finishReason": "STOP",
      "index": 0,
      "safetyRatings": [
        {"category": "HARM_CATEGORY_HARASSMENT", "probability": "NEGLIGIBLE"}
      ]
    }
  ],
  "promptFeedback": {"safetyRatings": []},
  "usageMetadata": {
    "promptTokenCount": 12,
    "candidatesTokenCount": 18,
    "totalTokenCount": 94,
    "cachedContentTokenCount": 0,
    "thoughtsTokenCount": 64
  },
  "modelVersion": "gemini-2.5-flash"
}
```

### 返回字段

| 字段 | 说明 |
|---|---|
| `candidates[]` | 候选列表；被安全策略整块拦下时可能为空或缺席 |
| `candidates[].content.parts[]` | 文本在 `parts[*].text`；思考内容带 `thought: true` |
| `finishReason` | `STOP` / `MAX_TOKENS` / `SAFETY` / `RECITATION` / `LANGUAGE` / `BLOCKLIST` / `PROHIBITED_CONTENT` / `SPII` / `MALFORMED_FUNCTION_CALL` / `OTHER` |
| `promptFeedback.blockReason` | 整请求被拦时的原因 |
| `usageMetadata` | `promptTokenCount` / `candidatesTokenCount` / `totalTokenCount` / `cachedContentTokenCount` / `thoughtsTokenCount` |
| `modelVersion` | 实际服务模型版本（**注意：没有顶层 id / created**） |

## 流式格式（SSE）

`POST .../models/{model}:streamGenerateContent?alt=sse`，每片一个 `data: {...}`，schema 与非流式完全一致，但 `parts[*].text` 是**增量片段**（需拼接、不是全量），且**没有 `[DONE]` 结束哨兵**：

```
data: {"candidates":[{"content":{"parts":[{"text":"北京"}],"role":"model"},"index":0}],"modelVersion":"gemini-2.5-flash"}

data: {"candidates":[{"content":{"parts":[{"text":"晴，22℃。"}],"role":"model"},"finishReason":"STOP","index":0}],"usageMetadata":{"promptTokenCount":12,"candidatesTokenCount":18},"modelVersion":"gemini-2.5-flash"}
```

不带 `alt=sse` 时返回的是 JSON 分片**数组流**（`[{..},{..}]`），不是逐行 SSE。

## 错误格式

```json
{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","status":"INVALID_ARGUMENT","details":[]}}
```

- `status` 是 gRPC 风格枚举：`INVALID_ARGUMENT` / `UNAUTHENTICATED` / `PERMISSION_DENIED` / `NOT_FOUND` / `RESOURCE_EXHAUSTED`（配额/限流）/ `INTERNAL` / `UNAVAILABLE`。
- 安全拦截通常**不是** HTTP 错误，而是 200 + 空 `candidates` + `promptFeedback.blockReason`。

## 与其它协议的关键差异

- 角色叫 `model`；内容一律 `parts[]`；系统提示是 `systemInstruction`。
- 采样参数全部塞进 `generationConfig`，而 OpenAI 是顶层平铺。
- 无顶层 `id` / `created` / `model` 回显（只有 `modelVersion`），无 `choices` 包装。
- 工具用 `functionDeclarations`，结果回传 `functionResponse`（同 role user）。
- 流式无 `[DONE]`。

## 来源

- Generating content（REST）：https://ai.google.dev/api/generate-content
- 流式：https://ai.google.dev/gemini-api/docs/streaming
- 函数调用：https://ai.google.dev/gemini-api/docs/function-calling
