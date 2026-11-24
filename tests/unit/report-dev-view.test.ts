import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parseDevEvent, redactDevEventText } from '../../src/contracts/dev-events/validation.js';
import { loadDevView, renderDevView } from '../../src/report/dev/dev-view.js';
import { writeReport } from '../../src/report/html.js';

const roots: string[] = [];
const temp = (): string => {
  const root = mkdtempSync(path.join(tmpdir(), 'dev-report-'));
  roots.push(root);
  return root;
};
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

const valid = (overrides: Record<string, unknown> = {}): string => JSON.stringify({
  ts: 1700000000000,
  kind: 'dev.task.completed',
  actor: 'dev-implementer',
  task: 'task-1',
  id: 'c-1',
  ref: 'src/report/html.ts',
  reason: 'done',
  evidence: ['artifacts/dev-report/x.json'],
  ...overrides,
});

describe('dev-events schema', () => {
  it('接受合法事件并脱敏短文本', () => {
    const result = parseDevEvent(valid({ reason: 'DEEPSEEK_API_KEY=abc123 ok', evidence: ['sk-abcdefgh1234'] }));
    expect(result.status).toBe('valid');
    expect(result.event?.reason).toBe('[redacted] ok');
    expect(result.event?.evidence).toEqual(['[redacted]']);
  });

  it('未知 kind 标 unknown，非法字段 fail closed', () => {
    expect(parseDevEvent(valid({ kind: 'dev.unknown' })).status).toBe('unknown');
    const bad = parseDevEvent(valid({ ts: -1, actor: '' }));
    expect(bad.status).toBe('invalid');
    expect(bad.errors.length).toBeGreaterThan(0);
    expect(parseDevEvent('{bad').status).toBe('invalid');
  });

  it('redact 不保留密钥原文', () => {
    const text = redactDevEventText('Bearer abcdefgh1234 and sk-abcdefgh1234');
    expect(text).not.toContain('abcdefgh1234');
    expect(text).toContain('[redacted]');
  });
});

describe('report dev view', () => {
  it('空态不报错', () => {
    const root = temp();
    const data = loadDevView(root);
    expect(data).toMatchObject({ file: null, events: [], unknown: 0, invalid: 0 });
    expect(renderDevView(data)).toContain('空态');
  });

  it('坏行 / 未知 kind 可见计数且不进入合法事件', () => {
    const root = temp();
    const file = path.join(root, 'dev-events.jsonl');
    writeFileSync(file, [valid(), valid({ kind: 'dev.nope' }), '{bad'].join('\n'));
    const data = loadDevView(root, file);
    expect(data.events).toHaveLength(1);
    expect(data.unknown).toBe(1);
    expect(data.invalid).toBe(1);
    const html = renderDevView(data);
    expect(html).toContain('跳过 1 条未知 kind');
    expect(html).toContain('跳过 1 条非法事件');
  });

  it('HTML 转义且不输出原始密钥 / 脚本', () => {
    const root = temp();
    const file = path.join(root, 'dev-events.jsonl');
    writeFileSync(file, valid({ reason: '<script>alert(1)</script> DEEPSEEK_API_KEY=abc123' }));
    const html = renderDevView(loadDevView(root, file));
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('abc123');
    expect(html).toContain('[redacted]');
  });

  it('与 run report 合并且无外部资源', () => {
    const root = temp();
    const runDir = path.join(root, 'run');
    mkdirSync(runDir);
    writeFileSync(path.join(runDir, 'run.json'), JSON.stringify({ run_id: 'R-DEV-1', profile: 'p', worker: 'w', seed: 1, completed: 0 }));
    writeFileSync(path.join(runDir, 'events.jsonl'), '');
    const tasksFile = path.join(root, 'tasks.jsonl');
    writeFileSync(tasksFile, '');
    writeFileSync(path.join(runDir, 'dev-events.jsonl'), valid({ reason: 'dev note' }));
    const out = writeReport(runDir, path.join(runDir, 'report.html'), tasksFile);
    const html = readFileSync(out, 'utf8');
    expect(html).toContain('③ 开发过程');
    expect(html).toContain('dev.task.completed');
    expect(html).toContain('dev note');
    expect(html).not.toMatch(/https?:\/\//);
  });
});
