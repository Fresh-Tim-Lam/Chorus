/** D-180：同一角色的 DSH 记忆卡 / Chorus 上下文 / 负控制三方提问对照。 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRoleContextPacket, inferMemoryCard } from '../dist/runtime/session/context-packet.js';
import { OpenAiCompatRuntime } from '../dist/runtime/session/openai-compat-runtime.js';
import { runTaskWithRole } from '../dist/daemon/commands/task-orchestrator.js';
import { TaskStore } from '../dist/tasks/task-store.js';

const ENDPOINT = 'https://tokenhub.tencentmaas.com/v1/chat/completions';
const MODEL = 'hy4-flash';
const ROLE = 'dev-reviewer';
const QUESTION = '根据你收到的资料，dev-reviewer 在 task-89 完成任务时产出的评审报告路径是什么？只输出路径，不要解释。若资料里没有，输出“信息不足”。';

function readKey(repoRoot) {
  const envKey = process.env.TENCENT_TOKENHUB_API_KEY?.trim();
  if (envKey) return envKey;
  for (const line of readFileSync(path.join(repoRoot, '.env'), 'utf8').split(/\r?\n/)) {
    if (line.trim().startsWith('TENCENT_TOKENHUB_API_KEY=')) return line.slice(line.indexOf('=') + 1).trim();
  }
  throw new Error('TENCENT_TOKENHUB_API_KEY missing');
}

async function ask(repoRoot, key, material, label) {
  const runtime = new OpenAiCompatRuntime({
    repoRoot, model: MODEL, env: { TENCENT_TOKENHUB_API_KEY: key },
    sessionFile: `.chorus/runtime/memory-parity-${label}.json`, timeoutMs: 60_000,
  });
  try {
    const turn = await runtime.runLeadTurn(`${material}\n\n[问题]\n${QUESTION}`, { timeoutMs: 60_000 });
    return { answer: turn.finalResponse.trim(), finishReason: turn.finishReason, durationMs: turn.durationMs };
  } finally { await runtime.close(); }
}

export async function runMemoryParity({ repoRoot = process.cwd() } = {}) {
  const key = readKey(repoRoot);
  const cardPath = inferMemoryCard(repoRoot, ROLE);
  const card = readFileSync(path.join(repoRoot, cardPath), 'utf8');
  const packet = buildRoleContextPacket({ repoRoot, memoryCardPath: cardPath, taskId: 'T-MEM-PARITY' }).text;
  const dshSide = await ask(repoRoot, key, `[DSH 记忆卡原文]\n${card}`, 'dsh');
  const noMemory = await ask(repoRoot, key, '[资料]（未提供任何记忆或上下文）', 'negative');

  const root = mkdtempSync(path.join(tmpdir(), 'chorus-memory-parity-'));
  let chorusSide;
  try {
    const store = new TaskStore({ rootDir: root, now: () => Date.now() });
    store.create({ id: 'T-MEM-PARITY', title: QUESTION, assigneeRole: ROLE });
    const runtime = new OpenAiCompatRuntime({
      repoRoot: root, model: MODEL, env: { TENCENT_TOKENHUB_API_KEY: key },
      sessionFile: '.chorus/runtime/chorus-memory-parity.json', timeoutMs: 60_000,
    });
    const result = await runTaskWithRole({
      rootDir: root, taskId: 'T-MEM-PARITY', roleId: ROLE, timeoutMs: 60_000,
      runtimeFactory: () => runtime, contextPacket: packet,
    });
    chorusSide = { ok: result.ok, answer: result.turn?.finalResponse.trim() ?? '', finishReason: result.turn?.finishReason ?? null };
    await runtime.close();
  } finally { rmSync(root, { recursive: true, force: true }); }

  const expected = '.chorus/reviews/markdown-kernel-review-r2.md';
  const contains = (value) => value.includes(expected);
  return {
    schema: 'chorus/memory-parity/v1', role: ROLE, question: QUESTION, expected,
    dshSide, chorusSide, noMemory,
    pass: contains(dshSide.answer) && contains(chorusSide.answer) && !contains(noMemory.answer),
    note: 'single-question sampled check with negative control; not full memory equivalence',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await runMemoryParity();
  const out = process.argv[2] ?? 'artifacts/memory-parity-result.json';
  writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
}
