/** EXP-005：6 个冻结角色 × DSH/Chorus/负控制 的记忆一致性矩阵；期望从记忆卡自动抽取。 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildRoleContextPacket, inferMemoryCard } from '../dist/runtime/session/context-packet.js';
import { OpenAiCompatRuntime } from '../dist/runtime/session/openai-compat-runtime.js';
import { runTaskWithRole } from '../dist/daemon/commands/task-orchestrator.js';
import { TaskStore } from '../dist/tasks/task-store.js';

const ROSTER = 'docs/migration/chorus-dev-2026-11-24/roster.json';
const MODEL = 'hy4-flash';
const QUESTION_PREFIX = '根据你收到的资料，找出记忆卡中最后一条带证据路径的“完成任务”记录，输出它的 task-id 和第一个证据路径。只输出：<task-id> <path>，不要解释；没有就输出“信息不足”。';

function readKey(repoRoot) {
  const fromEnv = process.env.TENCENT_TOKENHUB_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  for (const line of readFileSync(path.join(repoRoot, '.env'), 'utf8').split(/\r?\n/)) {
    if (line.trim().startsWith('TENCENT_TOKENHUB_API_KEY=')) return line.slice(line.indexOf('=') + 1).trim();
  }
  throw new Error('TENCENT_TOKENHUB_API_KEY missing');
}

function expectedFromCard(card) {
  const strict = [...card.matchAll(/完成任务\s+(task-\d+)「[^」]*」：\s*([^\s,，]+)/g)];
  const loose = [...card.matchAll(/完成任务\s+(task-\d+)[^\n]*?：\s*([^\s,，]+)/g)];
  const match = (strict.length ? strict : loose).at(-1);
  if (!match) return null;
  return { taskId: match[1], path: match[2], answer: `${match[1]} ${match[2]}` };
}

async function ask(repoRoot, key, material, label) {
  const runtime = new OpenAiCompatRuntime({
    repoRoot, model: MODEL, env: { TENCENT_TOKENHUB_API_KEY: key },
    sessionFile: `.chorus/runtime/memory-parity-${label}.json`, timeoutMs: 60_000, maxTokens: 4096,
  });
  try {
    const turn = await runtime.runLeadTurn(`${material}\n\n[问题]\n${QUESTION_PREFIX}`, { timeoutMs: 60_000 });
    return { answer: turn.finalResponse.trim(), finishReason: turn.finishReason, durationMs: turn.durationMs };
  } finally { await runtime.close(); }
}

async function chorusAsk(repoRoot, key, roleId, packet, taskId) {
  const root = mkdtempSync(path.join(tmpdir(), `memory-matrix-${roleId}-`));
  try {
    const store = new TaskStore({ rootDir: root, now: () => Date.now() });
    store.create({ id: taskId, title: QUESTION_PREFIX, assigneeRole: roleId });
    const runtime = new OpenAiCompatRuntime({
      repoRoot: root, model: MODEL, env: { TENCENT_TOKENHUB_API_KEY: key },
      sessionFile: '.chorus/runtime/chorus-side.json', timeoutMs: 60_000, maxTokens: 4096,
    });
    let result = await runTaskWithRole({ rootDir: root, taskId, roleId, runtimeFactory: () => runtime, contextPacket: packet, timeoutMs: 60_000 });
    if (!result.ok || !result.turn?.finalResponse?.trim()) {
      const retryId = `${taskId}-R`;
      store.create({ id: retryId, title: QUESTION_PREFIX, assigneeRole: roleId });
      result = await runTaskWithRole({ rootDir: root, taskId: retryId, roleId, runtimeFactory: () => runtime, contextPacket: packet, timeoutMs: 60_000 });
    }
    await runtime.close();
    return { ok: result.ok, answer: result.turn?.finalResponse.trim() ?? '', finishReason: result.turn?.finishReason ?? null, code: result.code, detail: result.detail };
  } finally { rmSync(root, { recursive: true, force: true }); }
}

export async function runMemoryParityMatrix({ repoRoot = process.cwd() } = {}) {
  const key = readKey(repoRoot);
  const roster = JSON.parse(readFileSync(path.join(repoRoot, ROSTER), 'utf8'));
  const rows = [];
  for (const member of roster.members) {
    const roleId = member.id;
    const cardPath = inferMemoryCard(repoRoot, roleId);
    const cardFile = path.join(repoRoot, cardPath);
    if (!existsSync(cardFile)) { rows.push({ roleId, status: 'skipped', reason: 'memory-card-missing', memoryCard: cardPath }); continue; }
    const card = readFileSync(cardFile, 'utf8');
    if (!card.trim()) { rows.push({ roleId, status: 'skipped', reason: 'empty-memory-card', memoryCard: cardPath }); continue; }
    const expected = expectedFromCard(card);
    if (!expected) { rows.push({ roleId, status: 'skipped', reason: 'no-completed-task-record', memoryCard: cardPath }); continue; }
    const packet = buildRoleContextPacket({ repoRoot, memoryCardPath: cardPath, taskId: 'T-EXP-005' });
    const taskId = `T-EXP-005-${roleId.toUpperCase()}`;
    const [dshSide, chorusSide, noMemory] = await Promise.all([
      ask(repoRoot, key, `[DSH 记忆卡原文]\n${card}`, `dsh-${roleId}`),
      chorusAsk(repoRoot, key, roleId, packet.text, taskId),
      ask(repoRoot, key, '[资料]（未提供任何记忆或上下文）', `negative-${roleId}`),
    ]);
    const includesExpected = (value) => value.includes(expected.taskId) && value.includes(expected.path);
    rows.push({
      roleId, memoryCard: cardPath, question: QUESTION_PREFIX, expected: expected.answer,
      dshSide, chorusSide, noMemory,
      pass: includesExpected(dshSide.answer) && includesExpected(chorusSide.answer)
        && !includesExpected(noMemory.answer) && noMemory.answer.includes('信息不足'),
      packetSha256: packet.sha256,
      status: 'checked',
    });
  }
  const checked = rows.filter((row) => row.status === 'checked');
  return {
    schema: 'chorus/memory-parity-matrix/v1', experiment: 'EXP-005',
    question: QUESTION_PREFIX, rows,
    summary: { total: rows.length, checked: checked.length, passed: checked.filter((row) => row.pass).length, failed: checked.filter((row) => !row.pass).map((row) => row.roleId) },
    pass: checked.length > 0 && checked.every((row) => row.pass),
    note: 'sampled per-role question with negative control; not full memory equivalence',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await runMemoryParityMatrix();
  const out = process.argv[2] ?? 'artifacts/memory-parity-matrix-result.json';
  writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
}
