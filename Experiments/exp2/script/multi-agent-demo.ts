import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { AgentSpec } from './agent-spec.ts';
import { AgentSession, MessageBus, formatInbound } from './communication.ts';
import { Trace } from './trace.ts';
import type { FrontendSink } from './types.ts';
import { sleep } from './util.ts';

const OUT_DIR = process.env.EXP2_DEMO_OUT
  ? path.resolve(process.env.EXP2_DEMO_OUT)
  : mkdtempSync(path.join(tmpdir(), 'exp2-multi-agent-'));
const TRACE_DIR = path.join(OUT_DIR, 'traces');
mkdirSync(TRACE_DIR, { recursive: true });

function frontendFor(id: string): FrontendSink {
  return { push: (item) => console.log(`  ⇢ [${id}] 前端: ${item.content.slice(0, 160)}`) };
}

const alphaSpec: AgentSpec = {
  id: 'alpha',
  role: '协调者',
  duty: '把计算任务发给 beta，并处理 beta 的回复',
  seed: {
    system: '你是 alpha，负责把任务发给 beta 并处理回复。',
    user: '开始协作：请把「计算 2+3」发给 beta。',
  },
  tools: ['send_message'],
  model: {
    kind: 'scripted',
    name: 'scripted',
    label: 'alpha',
    steps: [
      {
        reply: {
          finish_reason: 'tool_calls',
          content: null,
          tool_calls: [
            {
              id: 'alpha-send-1',
              type: 'function',
              function: {
                name: 'send_message',
                arguments: JSON.stringify({ to: 'beta', text: '请计算 2+3，并把结果发回给 alpha。' }),
              },
            },
          ],
        },
      },
      { reply: { finish_reason: 'stop', content: '已把任务发给 beta。' } },
      { reply: { finish_reason: 'stop', content: '收到 beta 的回复：2+3=5。' } },
    ],
  },
  entry: { text: '开始协作：请把「计算 2+3」发给 beta。', source: 'user' },
};

const betaSpec: AgentSpec = {
  id: 'beta',
  role: '计算者',
  duty: '预热后在工作回合接收 alpha 消息并回复结果',
  seed: {
    system: '你是 beta，负责计算并在收到消息后回复 alpha。',
    user: '预热：先完成本回合待命。',
  },
  tools: ['send_message'],
  model: {
    kind: 'scripted',
    name: 'scripted',
    label: 'beta',
    steps: [
      { delayMs: 150, reply: { finish_reason: 'stop', content: '预热完成，待命。' } },
      {
        reply: {
          finish_reason: 'tool_calls',
          content: null,
          tool_calls: [
            {
              id: 'beta-send-1',
              type: 'function',
              function: {
                name: 'send_message',
                arguments: JSON.stringify({ to: 'alpha', text: '2+3=5' }),
              },
            },
          ],
        },
      },
      { reply: { finish_reason: 'stop', content: '已回复 alpha：2+3=5。' } },
    ],
  },
  entry: { text: '预热：先完成本回合待命。', source: 'user' },
};

async function main(): Promise<void> {
  console.log(`[demo] outDir=${OUT_DIR}`);
  const messageTrace = new Trace(path.join(TRACE_DIR, 'messages.jsonl'), 'messages');
  const bus = new MessageBus(messageTrace);
  const alpha = new AgentSession(
    alphaSpec,
    { rawDir: path.join(OUT_DIR, 'raw', 'alpha'), traceDir: TRACE_DIR, frontend: frontendFor('alpha') },
    bus,
  );
  const beta = new AgentSession(
    betaSpec,
    { rawDir: path.join(OUT_DIR, 'raw', 'beta'), traceDir: TRACE_DIR, frontend: frontendFor('beta') },
    bus,
  );

  console.log('\n[step 1] beta 启动预热回合（慢响应 150ms）；alpha 在 beta busy 时发送消息');
  const betaWarmPromise = beta.runInitialTurn();
  await sleep(25);
  assert.equal(beta.busy, true, 'beta 应处于 busy 回合中');
  const alphaFirst = await alpha.runInitialTurn();
  assert.equal(beta.busy, true, 'alpha 发送消息时 beta 仍应 busy');
  assert.equal(alphaFirst.finish, 'stop');
  assert.equal(beta.inbox.length, 1, 'beta inbox 应有 1 条待收消息');
  assert.ok(!beta.context.transcript().includes('请计算 2+3'), '回合进行中消息不应进入 beta 上下文');
  console.log(`[check] beta.busy=${beta.busy} inbox=${beta.inbox.length} 消息已投递但未进入当前回合上下文`);

  const betaWarm = await betaWarmPromise;
  assert.equal(betaWarm.finish, 'stop');
  assert.equal(beta.turns, 1);
  assert.ok(!beta.context.transcript().includes('请计算 2+3'), '预热回合结束后、边界前仍不应注入');
  console.log(`[check] beta 预热回合结束：turns=${beta.turns} busy=${beta.busy} inbox=${beta.inbox.length}（等待下一个回合边界）`);

  console.log('\n[step 2] beta 在下个回合边界接收 inbox 消息并回复 alpha');
  const alphaToBeta = beta.inbox[0];
  assert.equal(alphaToBeta.from, 'alpha');
  assert.equal(alphaToBeta.to, 'beta');
  const betaSecond = await beta.runNextTurn();
  assert.ok(betaSecond);
  assert.equal(betaSecond.finish, 'stop');
  assert.equal(beta.turns, 2);
  assert.equal(alphaToBeta.turn, 2);
  assert.ok(alphaToBeta.receivedAt);
  assert.ok(beta.context.transcript().includes(formatInbound(alphaToBeta)));
  assert.equal(alpha.busy, false);
  assert.equal(alpha.inbox.length, 1, 'beta 的回复应投递到 alpha inbox');
  assert.ok(!alpha.context.transcript().includes('2+3=5'), 'alpha 尚未到回合边界，回复不应进入其上下文');
  console.log(`[check] beta 回合边界接收 ${alphaToBeta.id}：turns=${beta.turns}；alpha inbox=${alpha.inbox.length}`);

  console.log('\n[step 3] alpha 在下个回合边界接收 beta 回复');
  const betaToAlpha = alpha.inbox[0];
  assert.equal(betaToAlpha.from, 'beta');
  assert.equal(betaToAlpha.to, 'alpha');
  const alphaSecond = await alpha.runNextTurn();
  assert.ok(alphaSecond);
  assert.equal(alphaSecond.finish, 'stop');
  assert.equal(alpha.turns, 2);
  assert.equal(betaToAlpha.turn, 2);
  assert.ok(betaToAlpha.receivedAt);
  const alphaTranscript = alpha.context.transcript();
  assert.ok(alphaTranscript.includes(formatInbound(betaToAlpha)));
  assert.ok(alphaTranscript.includes('收到 beta 的回复：2+3=5。'));
  console.log(`[check] alpha 回合边界接收 ${betaToAlpha.id}：turns=${alpha.turns}`);

  console.log('\n[final] alpha 转录：');
  console.log(alphaTranscript);
  console.log('\n[final] beta 转录：');
  console.log(beta.context.transcript());

  console.log('\n[demo] 离线多 agent 通信 demo 断言全部 PASS');
  console.log(
    JSON.stringify(
      {
        outDir: OUT_DIR,
        agents: {
          alpha: { turns: alpha.turns, messages: alpha.context.messages.length },
          beta: { turns: beta.turns, messages: beta.context.messages.length },
        },
        messages: [
          { id: alphaToBeta.id, from: alphaToBeta.from, to: alphaToBeta.to, turn: alphaToBeta.turn, text: alphaToBeta.text },
          { id: betaToAlpha.id, from: betaToAlpha.from, to: betaToAlpha.to, turn: betaToAlpha.turn, text: betaToAlpha.text },
        ],
        traces: [path.join(TRACE_DIR, 'alpha.jsonl'), path.join(TRACE_DIR, 'beta.jsonl'), path.join(TRACE_DIR, 'messages.jsonl')],
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error('多 agent demo 失败：', error);
  process.exitCode = 1;
});
