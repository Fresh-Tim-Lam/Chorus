/**
 * 试验：OpenAI Chat Completions + tools 声明 + 计算链。
 * 工具：add（加法）、multiply（乘法）；操作数既可以是数字，也可以是引用（别名 / 调用 id / #序号）。
 * 工具结果按模型返回的顺序依次执行并存入结果表，引用后续调用再从表里取。
 * 运行：node Experience/script/trial.ts
 */
import { appendFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.OPENAI_BASE_URL ?? 'https://tokenhub.tencentmaas.com/v1/chat/completions';
const MODEL = process.env.OPENAI_MODEL ?? 'hy4-flash';
const KEY_FILE = path.resolve(import.meta.dirname, '../../hy4flash.txt');
/** 原始报文落盘目录：每轮 NN-request.json / NN-response.json，下次运行会覆盖。 */
const RAW_DIR = path.resolve(import.meta.dirname, '..', '.raw');
/** 问句样本池：从思考链里捞出的模型自问，用于反向设计提示词。 */
const QUESTION_FILE = path.resolve(import.meta.dirname, '..', 'questions.jsonl');
/** 运行结果台账：一行一次运行，便于横向比较提示词版本。 */
const RUNS_FILE = path.resolve(import.meta.dirname, '..', 'runs.jsonl');
const USER_PROMPT = '计算 (12 + 30) × 4';
const SYSTEM_PROMPT = '计算必须用工具。所有调用放在同一条回复里一次发出；后一个可直接引用前一个的 tool_call_id，执行器按顺序执行。';
const MAX_ROUNDS = 5;
/** 退化（伪调用）时用该温度重试：原温度重发多为同形输出，等于白烧。 */
const RETRY_TEMPERATURE = 0.7;
/** 故障注入：设为某工具名（如 add）时，该工具返回值故意 +1，观察模型是否会复算。 */
const WRONG_TOOL = process.env.EXP1_WRONG ?? '';

/** 操作数：数字是字面量，字符串是引用（别名 / 调用 id / #序号）。 */
type Operand = number | string;
type Args = { a: Operand; b: Operand; tool_call_id: string };

interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

type Message =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string };

interface ChatResponse {
  choices?: Array<{
    finish_reason?: string | null;
    message?: { content?: string | null; tool_calls?: ToolCall[]; reasoning_content?: string };
  }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
}

function operandSchema(): Record<string, unknown> {
  return { description: '数字或 tool_call_id', anyOf: [{ type: 'number' }, { type: 'string' }] };
}

function binarySchema(): Record<string, unknown> {
  return {
    type: 'object',
    properties: {
      a: operandSchema(),
      b: operandSchema(),
      tool_call_id: { type: 'string', description: '本次调用 id；操作数可填数字或此 id' },
    },
    required: ['a', 'b', 'tool_call_id'],
    additionalProperties: false,
  };
}

const TOOLS = [
  {
    type: 'function',
    function: { name: 'add', description: '计算两个输入之和', parameters: binarySchema() },
  },
  {
    type: 'function',
    function: { name: 'multiply', description: '计算两个输入之积', parameters: binarySchema() },
  },
];

/** 工具的本地实现：模型只给意图，真正计算在这里发生（入参已解析成数字）。 */
const IMPLEMENTATIONS: Record<string, (args: { a: number; b: number }) => number> = {
  add: ({ a, b }) => a + b,
  multiply: ({ a, b }) => a * b,
};

/** 落盘前美化：能解析就缩进，解析不了（非 JSON 错误页/SSE）原样保留。 */
function formatJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

async function chat(
  messages: Message[],
  apiKey: string,
  round: number,
  attempt = 1,
  temperature?: number,
): Promise<ChatResponse> {
  const requestBody = JSON.stringify(
    {
      model: MODEL,
      messages,
      tools: TOOLS,
      tool_choice: 'auto',
      stream: false,
      ...(temperature === undefined ? {} : { temperature }),
    },
    null,
    2,
  );
  const tag = `${String(round).padStart(2, '0')}${attempt > 1 ? `-r${attempt}` : ''}`;
  writeFileSync(path.join(RAW_DIR, `${tag}-request.json`), `${requestBody}\n`);
  const response = await fetch(BASE_URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: requestBody,
  });
  const text = await response.text();
  writeFileSync(path.join(RAW_DIR, `${tag}-response.json`), `${formatJson(text)}\n`);
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${text.slice(0, 1000)}`);
  return JSON.parse(text) as ChatResponse;
}

/** 把操作数解析成数字：数字直接用；字符串到本次运行的结果表里查。 */
function resolveOperand(operand: Operand, results: Map<string, number>): number {
  if (typeof operand === 'number') return operand;
  const value = results.get(operand);
  if (value === undefined) throw new Error(`无法解析引用：${operand}`);
  return value;
}

function showOperand(operand: Operand, value: number): string {
  return typeof operand === 'number' ? String(value) : `${operand}→${value}`;
}

function executeToolCall(call: ToolCall, results: Map<string, number>, ordinal: number): string {
  const impl = IMPLEMENTATIONS[call.function.name];
  if (!impl) throw new Error(`模型调用了未声明的工具：${call.function.name}`);
  const args = JSON.parse(call.function.arguments) as Args;
  const a = resolveOperand(args.a, results);
  const b = resolveOperand(args.b, results);
  const correct = impl({ a, b });
  const result = call.function.name === WRONG_TOOL ? correct + 1 : correct;
  const token = args.tool_call_id?.trim() || `#${ordinal}`;
  results.set(call.id, result);
  results.set(`#${ordinal}`, result);
  results.set(token, result);
  console.log(
    `  → 执行 ${call.function.name}(${showOperand(args.a, a)}, ${showOperand(args.b, b)}) = ${result}  [引用名: ${token}]${
      call.function.name === WRONG_TOOL ? `  [注入错误：正确值 ${correct}]` : ''
    }`,
  );
  return JSON.stringify({ call: token, result });
}

/** 从思考链里捞问句：按换行/句末标点切句，只留含疑问的短句，去重。 */
function extractQuestions(reasoning: string): string[] {
  const pieces = reasoning
    .split(/\n+|(?<=[。！？!?；;])|(?<=\.)\s+/)
    .map((piece) => piece.trim().replace(/^[-–—*\s]+/, ''))
    .filter((piece) => piece.length > 0);
  const questions: string[] = [];
  for (const piece of pieces) {
    const ask =
      /[?？]\s*$/.test(piece) ||
      /(是否|能不能|可不可以|要不要|需不需要|怎么|如何|为什么|哪里|哪个|can (we|i|it)|should (we|i)|is it|does it)/i.test(piece);
    if (!ask) continue;
    // 长句只留最后一个逗号分句，保住问句主干，避免把整段思考写进池子
    const short = piece.length > 80 ? (piece.split(/[,，]/).pop() ?? piece).trim() : piece;
    if (!questions.includes(short)) questions.push(short);
  }
  return questions;
}

/** 问句入池：一行一条，append-only，带运行 id 与轮次，供后续反推提示词。 */
function recordQuestions(runId: string, round: number, questions: string[]): void {
  if (questions.length === 0) return;
  const lines = questions.map((question) => JSON.stringify({ ts: new Date().toISOString(), run: runId, round, question }));
  appendFileSync(QUESTION_FILE, `${lines.join('\n')}\n`);
}

/** 运行结果入台账：一行一条，append-only。 */
function recordRun(entry: Record<string, unknown>): void {
  appendFileSync(RUNS_FILE, `${JSON.stringify({ ts: new Date().toISOString(), ...entry })}\n`);
}

function accumulateUsage(totals: { prompt: number; completion: number; total: number }, body: ChatResponse): void {
  totals.prompt += body.usage?.prompt_tokens ?? 0;
  totals.completion += body.usage?.completion_tokens ?? 0;
  totals.total += body.usage?.total_tokens ?? 0;
}

/** 退化形态：没有 tool_calls，却把调用写成正文文本（伪调用语法）。 */
function isDegenerate(body: ChatResponse): boolean {
  const message = body.choices?.[0]?.message;
  if (message?.tool_calls?.length) return false;
  return /<\||<\/?(add|multiply)\b|"arguments"\s*:/.test(message?.content ?? '');
}

async function main(): Promise<void> {
  const apiKey = readFileSync(KEY_FILE, 'utf8').trim();
  mkdirSync(RAW_DIR, { recursive: true });
  for (const file of readdirSync(RAW_DIR)) {
    if (/^\d{2}-(request|response)\.json$/.test(file)) rmSync(path.join(RAW_DIR, file), { force: true });
  }
  /** 本次运行内已执行工具调用的结果表：别名 / 调用 id / #序号 → 返回值。 */
  const results = new Map<string, number>();
  /** 累计各轮请求的 token 用量。 */
  const totals = { prompt: 0, completion: 0, total: 0 };
  const runId = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
  let toolOrdinal = 1;
  let questionCount = 0;
  const messages: Message[] = [
    {
      role: 'system',
      content: SYSTEM_PROMPT,
    },
    { role: 'user', content: USER_PROMPT },
  ];
  console.log(`模型: ${MODEL}\n工具: ${TOOLS.map((tool) => tool.function.name).join(', ')}\n用户: ${USER_PROMPT}`);
  console.log(`原始报文目录: ${RAW_DIR}\n`);

  for (let round = 1; round <= MAX_ROUNDS; round += 1) {
    let body = await chat(messages, apiKey, round);
    accumulateUsage(totals, body);
    if (isDegenerate(body)) {
      console.log(`  ! 输出退化为伪调用，用 temperature=${RETRY_TEMPERATURE} 重试一次`);
      body = await chat(messages, apiKey, round, 2, RETRY_TEMPERATURE);
      accumulateUsage(totals, body);
    }
    const choice = body.choices?.[0];
    const message = choice?.message;
    const questions = extractQuestions(message?.reasoning_content ?? '');
    recordQuestions(runId, round, questions);
    questionCount += questions.length;
    if (questions.length > 0) console.log(`  ? 思考链问句 ${questions.length} 条 → questions.jsonl`);
    console.log(`--- 第 ${round} 轮  finish_reason=${String(choice?.finish_reason)} ---`);

    if (message?.tool_calls?.length) {
      messages.push({ role: 'assistant', content: message.content ?? null, tool_calls: message.tool_calls });
      for (const call of message.tool_calls) {
        console.log(`  ← tool_call ${call.id} ${call.function.name}(${call.function.arguments})`);
        let content: string;
        try {
          content = executeToolCall(call, results, toolOrdinal);
        } catch (error) {
          content = JSON.stringify({ error: String((error as { message?: unknown })?.message ?? error) });
          console.log(`  ! 工具失败，回填错误：${content}`);
        }
        messages.push({ role: 'tool', tool_call_id: call.id, content });
        toolOrdinal += 1;
      }
      continue;
    }

    if (!message?.content) {
      throw new Error(`无最终内容：finish_reason=${String(choice?.finish_reason)}`);
    }
    console.log(`\n助手: ${message.content}`);
    console.log(
      `\n本次运行 token 合计: prompt=${totals.prompt}  completion=${totals.completion}  total=${totals.total}（共 ${round} 轮）`,
    );
    recordRun({ run: runId, finish: String(choice?.finish_reason), rounds: round, questions: questionCount, ...totals });
    return;
  }
  recordRun({ run: runId, finish: 'max-rounds', rounds: MAX_ROUNDS, questions: questionCount, ...totals });
  throw new Error(`超过 ${MAX_ROUNDS} 轮仍未收敛`);
}

main().catch((error: unknown) => {
  console.error(`失败：${String((error as { message?: unknown })?.message ?? error)}`);
  process.exitCode = 1;
});
