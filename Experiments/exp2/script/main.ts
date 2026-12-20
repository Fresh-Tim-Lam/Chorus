import { appendFileSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { assembleAgent, type AgentSpec } from './agent-spec.ts';
import type { KernelResult } from './kernel-types.ts';
import type { Scheduler } from './scheduler.ts';
import type { FrontendSink, ToolCall } from './types.ts';

const BASE_URL = process.env.OPENAI_BASE_URL ?? 'https://tokenhub.tencentmaas.com/v1/chat/completions';
const MODEL = process.env.OPENAI_MODEL ?? 'hy4-flash';
const EXP_DIR = path.resolve(import.meta.dirname, '..');
const KEY_FILE = path.resolve(EXP_DIR, '../hy4flash.txt');
/** 默认仍写回原有 .raw/traces/runs.jsonl；设置 EXP2_OUT_DIR 可重定向（用于不改历史数据的复跑）。 */
const OUT_DIR = process.env.EXP2_OUT_DIR ? path.resolve(process.env.EXP2_OUT_DIR) : EXP_DIR;
const RAW_DIR = path.join(OUT_DIR, '.raw');
const TRACE_DIR = path.join(OUT_DIR, 'traces');
const RUNS_FILE = path.join(OUT_DIR, 'runs.jsonl');

/** 前端展示：只接收 PROCESS 推送。 */
const frontend: FrontendSink = {
  push: (item) => console.log(`  ⇢ 前端: ${item.content.slice(0, 160)}`),
};

const SYSTEM_HAPPY =
  '计算必须用工具。所有调用放在同一条回复里一次发出；后一个可直接引用前一个的 tool_call_id，执行器按顺序执行。' +
  'set_watcher 是可选元工具，一般无需调用。';
const CI_TEXT = '计算 (12 + 30) × 4';

function clearRaw(): void {
  rmSync(RAW_DIR, { recursive: true, force: true });
}

function readKey(): string {
  return readFileSync(KEY_FILE, 'utf8').trim();
}

async function runSpec(
  spec: AgentSpec,
  mode: 'real' | 'scripted' = 'scripted',
  setup?: (scheduler: Scheduler) => void,
) {
  clearRaw();
  const assembled = assembleAgent(spec, {
    rawDir: RAW_DIR,
    traceDir: TRACE_DIR,
    frontend,
    ...(mode === 'real' ? { apiKey: readKey() } : {}),
  });
  setup?.(assembled.scheduler);
  const result = await assembled.kernel.run();
  return { ...assembled, result };
}

/** 场景 A：真实 API 主流程，期望 2 轮收敛。 */
async function scenarioHappy(): Promise<KernelResult> {
  const spec: AgentSpec = {
    id: 'happy',
    role: '算术计算代理',
    duty: '用 add/multiply 两轮计算 (12 + 30) × 4',
    seed: { system: SYSTEM_HAPPY, user: CI_TEXT },
    tools: ['add', 'multiply', 'set_watcher'],
    model: { kind: 'openai-chat', name: MODEL, baseUrl: BASE_URL },
    entry: { text: CI_TEXT, source: 'user' },
  };
  const { context, result } = await runSpec(spec, 'real');
  console.log('\n最终上下文：');
  console.log(context.transcript());
  return result;
}

/** 场景 B：watcher bark（快通道）+ 迟到 TCRR 按 tool_call_id 打断重发（脚本化，确定性）。 */
async function scenarioBark(): Promise<KernelResult> {
  const calls: ToolCall[] = [
    { id: 'call_w', type: 'function', function: { name: 'set_watcher', arguments: JSON.stringify({ ms: 80 }) } },
    { id: 'call_s', type: 'function', function: { name: 'sleep', arguments: JSON.stringify({ ms: 300 }) } },
  ];
  const spec: AgentSpec = {
    id: 'bark',
    role: '慢任务代理',
    duty: '用 set_watcher 缩短超时并演示 bark 快通道与迟到真实结果回填',
    seed: { system: '执行慢任务；可用 set_watcher 调超时。', user: '跑一个 300ms 的慢任务' },
    tools: ['sleep', 'set_watcher'],
    model: {
      kind: 'scripted',
      name: MODEL,
      label: 'bark',
      steps: [
        { reply: { finish_reason: 'tool_calls', content: null, tool_calls: calls } },
        { delayMs: 600, reply: { finish_reason: 'stop', content: '（本回应应被迟到 TCRR 打断，不应出现）' } },
        { reply: { finish_reason: 'stop', content: '慢任务完成：真实结果已按 tool_call_id 回填' } },
      ],
    },
    entry: { text: '跑一个 300ms 的慢任务', source: 'program' },
    runtime: { defaultWatcherMs: 5000 },
  };
  const { context, result } = await runSpec(spec);
  console.log('\n最终上下文：');
  console.log(context.transcript());
  return result;
}

/** 场景 C：重试计数器，超阈值切 ERR（脚本化，确定性）。 */
async function scenarioRetry(): Promise<KernelResult> {
  const spec: AgentSpec = {
    id: 'retry',
    role: '重试测试代理',
    duty: '连续两次模型错误后触发重试，第三次失败切 ERR',
    seed: { system: '测试重试', user: '触发重试' },
    tools: ['add', 'multiply'],
    model: {
      kind: 'scripted',
      name: MODEL,
      label: 'retry',
      steps: [
        { error: { reason: 'network', detail: 'ECONNRESET' } },
        { error: { reason: 'timeout', detail: '504 Gateway Timeout' } },
        { error: { reason: 'network', detail: 'ECONNRESET' } },
      ],
    },
    entry: { text: '触发重试', source: 'timer' },
    runtime: { maxRetry: 2 },
  };
  return (await runSpec(spec)).result;
}

/** 场景 E：剧本 + 交错（超时 / 超时后返回 / 非本轮返回），断言上下文一致性。 */
async function scenarioInterleave(): Promise<KernelResult> {
  const calls: ToolCall[] = [
    { id: 'w1', type: 'function', function: { name: 'set_watcher', arguments: JSON.stringify({ ms: 80 }) } },
    { id: 's1', type: 'function', function: { name: 'sleep', arguments: JSON.stringify({ ms: 300 }) } },
  ];
  const spec: AgentSpec = {
    id: 'interleave',
    role: '交错场景代理',
    duty: '演示 watcher 超时、迟到返回与 ghost TCRR 交错',
    seed: { system: '执行任务；可用 set_watcher 调超时。', user: '跑一个 300ms 任务' },
    tools: ['sleep', 'set_watcher'],
    model: {
      kind: 'scripted',
      name: MODEL,
      label: 'interleave',
      steps: [
        { reply: { finish_reason: 'tool_calls', content: null, tool_calls: calls } },
        { delayMs: 600, reply: { finish_reason: 'stop', content: '（本回应应被打断，不应出现）' } },
        { reply: { finish_reason: 'stop', content: '完成：交错已处理' } },
      ],
    },
    entry: { text: '跑一个 300ms 任务', source: 'program' },
  };
  const { context, result } = await runSpec(spec, 'scripted', (scheduler) => {
    // 150ms 注入一条「非本轮」TCRR：应被丢弃、不打断、不写回上下文
    setTimeout(() => scheduler.pushTcrr({ tool_call_id: 'ghost', ok: true, content: '{}' }), 150);
  });
  const hasGhost = context.messages.some((m) => m.role === 'tool' && m.tool_call_id === 'ghost');
  const dup = context.messages.filter((m) => m.role === 'assistant').length;
  console.log(`\n[断言] 非本轮 ghost 未写回：${hasGhost ? 'FAIL' : 'PASS'}；assistant 条数=${dup}`);
  console.log('\n最终上下文：');
  console.log(context.transcript());
  return result;
}

/** 场景 D：结果不可知工具 + 反复超时，观察真实模型如何决策（真实 API，有轮数上限）。 */
async function scenarioUnstable(): Promise<KernelResult> {
  const spec: AgentSpec = {
    id: 'unstable',
    role: '不确定结果代理',
    duty: '反复调用永不返回的工具，在轮数上限内收口',
    seed: { system: '调用 unstable_op 获取一个数值，然后把数值告诉用户。', user: '用 unstable_op 拿一个数并告诉我' },
    tools: ['unstable_op'],
    model: { kind: 'openai-chat', name: MODEL, baseUrl: BASE_URL },
    entry: { text: '用 unstable_op 拿一个数并告诉我', source: 'user' },
    runtime: { defaultWatcherMs: 300, maxRounds: Number(process.env.EXP2_MAX_ROUNDS ?? 10) },
  };
  const { context, result } = await runSpec(spec, 'real');
  console.log('\n最终上下文：');
  console.log(context.transcript());
  return result;
}

/** 场景 F：投递策略三态——notify=ignore（不阻塞，只 ack）、prefetch=refresh（迟到就地刷新，不打断）。 */
async function scenarioDelivery(): Promise<KernelResult> {
  const calls: ToolCall[] = [
    { id: 'n1', type: 'function', function: { name: 'notify', arguments: JSON.stringify({ text: 'hello' }) } },
    { id: 'p1', type: 'function', function: { name: 'prefetch', arguments: JSON.stringify({ ms: 300 }) } },
  ];
  const spec: AgentSpec = {
    id: 'delivery',
    role: '投递策略代理',
    duty: '演示 notify(ignore) 与 prefetch(refresh) 的投递语义',
    seed: {
      system: '投递策略演示：notify=ignore（不阻塞）、prefetch=refresh（迟到刷新不打断）。',
      user: '先 notify，再 prefetch 300ms',
    },
    tools: ['notify', 'prefetch', 'set_watcher'],
    model: {
      kind: 'scripted',
      name: MODEL,
      label: 'delivery',
      steps: [
        { reply: { finish_reason: 'tool_calls', content: null, tool_calls: calls } },
        { delayMs: 600, reply: { finish_reason: 'stop', content: 'refresh 不打断：我基于超时信息收尾（记忆已刷新）' } },
      ],
    },
    entry: { text: '先 notify，再 prefetch 300ms', source: 'user' },
    runtime: { defaultWatcherMs: 80 },
  };
  const { context, result } = await runSpec(spec);
  const toolContent = (id: string): string => {
    const message = context.messages.find((m) => m.role === 'tool' && m.tool_call_id === id) as
      | { content?: string }
      | undefined;
    return message?.content ?? '';
  };
  const acked = toolContent('n1').includes('accepted');
  const refreshed = toolContent('p1').includes('prefetched');
  const noNotice = !context.messages.some((m) => m.role === 'user' && m.content.startsWith('[harness]'));
  console.log(`\n[断言] ignore 只 ack=${acked}；refresh 迟到就地刷新=${refreshed}；无 user 通告（未打断）=${noNotice}；轮数=${result.rounds}`);
  console.log('\n最终上下文：');
  console.log(context.transcript());
  return result;
}

function recordRun(result: KernelResult): void {
  appendFileSync(RUNS_FILE, `${JSON.stringify({ ts: new Date().toISOString(), ...result })}\n`);
}

function report(result: KernelResult): void {
  console.log(
    `\n== ${result.scenario} 完成：转移 ${result.transitions} 次，请求 ${result.rounds} 轮，` +
      `token prompt=${result.totals.prompt} completion=${result.totals.completion} total=${result.totals.total}，` +
      `收口=${result.finish}，终态=${result.finalState}`,
  );
}

async function main(): Promise<void> {
  const arg = process.argv[2];
  const scenarios: Array<[string, () => Promise<KernelResult>]> = [
    ['happy', scenarioHappy],
    ['bark', scenarioBark],
    ['retry', scenarioRetry],
    ['interleave', scenarioInterleave],
    ['unstable', scenarioUnstable],
    ['delivery', scenarioDelivery],
  ];
  const select: Record<string, string> = {
    '1': 'happy',
    '2': 'bark',
    '3': 'retry',
    '4': 'interleave',
    '5': 'unstable',
    '6': 'delivery',
  };
  const which = arg ? select[arg] ?? arg : 'all';
  if (which !== 'all' && !scenarios.some(([name]) => name === which)) {
    console.log(`未知场景「${String(arg)}」。用法：node main.ts [1-6]（1=happy 2=bark 3=retry 4=interleave 5=unstable 6=delivery，缺省=全部）`);
    return;
  }
  for (const [name, run] of scenarios) {
    if (which !== 'all' && which !== name) continue;
    console.log(`\n===== 场景 ${name} =====`);
    const result = await run();
    recordRun(result);
    report(result);
    console.log(`  raw → ${RAW_DIR}`);
  }
}

main().catch((error) => {
  console.error('运行失败：', error);
  process.exitCode = 1;
});
