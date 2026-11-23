import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ContextHandoffError,
  ContextHandoffStore,
  createHandoffPacket,
  evaluateBudget,
  normalizeRelativePath,
  validateHandoffPacket,
  type HandoffPacketInput,
} from '../../src/context/index.js';

const roots: string[] = [];
const root = (): string => {
  const dir = mkdtempSync(path.join(tmpdir(), 'context-handoff-'));
  roots.push(dir);
  return dir;
};
afterEach(() => { for (const dir of roots.splice(0)) rmSync(dir, { recursive: true, force: true }); });

const input = (overrides: Partial<HandoffPacketInput> = {}): HandoffPacketInput => ({
  createdAt: 1_700_000_000_000,
  triggerReason: 'bytes-threshold',
  sourceSessionId: 'session-1',
  activeTasks: [{ id: 'task-1', subject: '实现 handoff', status: 'in_progress', owner: 'lead' }],
  recentDecisions: [{ id: 'D-1', status: 'resolved', title: '记录契约' }],
  nextSteps: ['确认恢复包', '继续实现'],
  sourcePaths: ['./docs\\architecture\\agent\\pre-read-gate.md', 'docs/../AGENTS.md'],
  memoryCardPaths: ['team/memory/lead.md'],
  ...overrides,
});

describe('D-147 上下文 handoff 基础设施', () => {
  it('bytes 优先触发；tokens 只在 bytes 未超限时作为 P1 参考', () => {
    expect(evaluateBudget({ bytes: 1000, tokens: 100 }, { maxBytes: 1000, maxTokens: 50 })).toMatchObject({
      triggered: true, reason: 'bytes-threshold', authority: 'bytes',
    });
    expect(evaluateBudget({ bytes: 10, tokens: 50 }, { maxBytes: 1000, maxTokens: 50 })).toMatchObject({
      triggered: true, reason: 'tokens-threshold-p1', authority: 'tokens-p1',
    });
    expect(evaluateBudget({ bytes: 10, tokens: 1 }, { maxBytes: 1000, maxTokens: 50 })).toMatchObject({ triggered: false });
    expect(() => evaluateBudget({ bytes: -1 }, { maxBytes: 1000 })).toThrow(ContextHandoffError);
  });

  it('packet 构建脱敏密钥、规范化路径、不含正文全文', () => {
    const packet = createHandoffPacket(input({
      nextSteps: ['DEEPSEEK_API_KEY=sk-abcdefghijklmnop 继续', 'token=abc123456789 继续'],
    }));
    const json = JSON.stringify(packet);
    expect(json).not.toContain('DEEPSEEK_API_KEY');
    expect(json).not.toContain('sk-abcdefghijklmnop');
    expect(json).not.toContain('abc123456789');
    expect(packet.sourcePaths).toEqual(['docs/architecture/agent/pre-read-gate.md', 'AGENTS.md']);
    expect(packet.memoryCardPaths).toEqual(['team/memory/lead.md']);
    expect(Object.keys(packet).sort()).toEqual([
      'activeTasks', 'createdAt', 'digest', 'memoryCardPaths', 'nextSteps',
      'recentDecisions', 'sourcePaths', 'sourceSessionId', 'triggerReason', 'version',
    ]);
  });

  it('路径逃逸与空路径 fail closed', () => {
    expect(() => normalizeRelativePath('../secret.md')).toThrow(ContextHandoffError);
    expect(() => normalizeRelativePath('')).toThrow(ContextHandoffError);
    expect(() => createHandoffPacket(input({ sourcePaths: ['../secret.md'] }))).toThrow(ContextHandoffError);
  });

  it('append-only 追加并恢复最新有效 packet', () => {
    const dir = root();
    const store = new ContextHandoffStore({ rootDir: dir });
    const first = createHandoffPacket(input({ sourceSessionId: 'first' }));
    const second = createHandoffPacket(input({ sourceSessionId: 'second', createdAt: 1_700_000_001_000 }));
    store.append(first);
    store.append(second);
    expect(readFileSync(store.file, 'utf8').trim().split(/\r?\n/)).toHaveLength(2);
    expect(store.readLatest()).toEqual(second);
  });

  it('坏 JSON / digest 篡改 / 版本不支持都 fail closed', () => {
    const dir = root();
    const file = path.join(dir, 'handoffs.jsonl');
    writeFileSync(file, 'not-json\n', 'utf8');
    expect(() => new ContextHandoffStore({ rootDir: dir, handoffsFile: file }).readLatest())
      .toThrowError(/invalid-json/);

    const packet = createHandoffPacket(input());
    const tampered = { ...packet, sourceSessionId: 'attacker' };
    writeFileSync(file, `${JSON.stringify(tampered)}\n`, 'utf8');
    expect(() => validateHandoffPacket(tampered)).toThrowError(/digest-mismatch/);

    const future = { ...packet, version: 'chorus/context-handoff/v9' };
    expect(() => validateHandoffPacket(future)).toThrowError(/unsupported-version/);
  });

  it('空任务/决策可生成有效 packet', () => {
    const packet = createHandoffPacket(input({ activeTasks: [], recentDecisions: [] }));
    expect(packet.activeTasks).toEqual([]);
    expect(packet.recentDecisions).toEqual([]);
    expect(validateHandoffPacket(packet)).toEqual(packet);
  });

  it('集成式：阈值触发一次 handoff 后成功恢复', () => {
    const dir = root();
    const decision = evaluateBudget({ bytes: 2048, tokens: 2000 }, { maxBytes: 1024, maxTokens: 1700 });
    expect(decision.triggered).toBe(true);
    const packet = createHandoffPacket(input({ triggerReason: decision.reason ?? 'manual' }));
    const store = new ContextHandoffStore({ rootDir: dir });
    store.append(packet);
    expect(store.readLatest()).toEqual(packet);
  });
});
