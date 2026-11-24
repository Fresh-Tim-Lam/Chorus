import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { BRIEF_MAX_BYTES, buildLeadDispatchPrompt, buildWorkspaceBrief } from '../../src/daemon/workspace/workspace-brief';

const roots: string[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-brief-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus', 'tasks'), { recursive: true });
  mkdirSync(path.join(root, '.chorus', 'metrics'), { recursive: true });
  return root;
}

function writeWorkspace(root: string, workspace: Record<string, unknown>): void {
  writeFileSync(path.join(root, '.chorus', 'workspace.json'), JSON.stringify(workspace, null, 2));
}

function baseWorkspace(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schema: 'chorus/workspace/v1',
    id: 'chorus',
    name: 'Chorus',
    root: '.',
    status: 'active',
    developmentTeam: [
      { id: 'lead', name: 'Lead', role: 'Lead', domain: 'coordination', status: 'active' },
      { id: 'dev-implementer', name: 'dev-implementer', role: 'Implementer', domain: 'core', status: 'active' },
    ],
    taskTeams: [{ id: 'chorus-dev', name: 'chorus-dev', status: 'migrating', claimMode: 'autonomous', members: ['lead', 'dev-implementer'] }],
    notes: [],
    ...overrides,
  };
}

function taskRecord(seq: number, type: string, task: Record<string, unknown>): string {
  return JSON.stringify({ schema: 'chorus/task-record/v1', seq, ts: 1794921524588 + seq, type, task });
}

function writeBoard(root: string, lines: string[]): void {
  writeFileSync(path.join(root, '.chorus', 'tasks', 'board.jsonl'), `${lines.join('\n')}\n`);
}

function writeEvents(root: string, count: number): void {
  const lines: string[] = [];
  for (let index = 0; index < count; index += 1) {
    lines.push(JSON.stringify({ ts: 1794921524588 + index, kind: `task.created`, task: `T-${String(index + 1).padStart(4, '0')}` }));
  }
  writeFileSync(path.join(root, '.chorus', 'metrics', 'events.jsonl'), `${lines.join('\n')}\n`);
}

function writeCommands(root: string, count: number): void {
  const lines: string[] = [];
  for (let index = 0; index < count; index += 1) {
    lines.push(JSON.stringify({ id: `C-${String(index + 1).padStart(4, '0')}`, text: `命令 ${index + 1}`, actor: 'user', status: 'pending', ts: 1794921524588 + index }));
  }
  writeFileSync(path.join(root, '.chorus', 'commands.jsonl'), `${lines.join('\n')}\n`);
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('buildWorkspaceBrief', () => {
  it('renders metadata/counts/tasks/team/taskTeams/recent events+commands with snapshot warning', () => {
    const root = newRoot();
    writeWorkspace(root, baseWorkspace());
    writeBoard(root, [
      taskRecord(1, 'created', { id: 'T-0001', title: 'B0 smoke task', writeScopes: [], evidence: [], status: 'ready', revision: 0, attempts: 0, createdAt: 1794921524588, readyAt: 1794921524588 }),
      taskRecord(2, 'completed', { id: 'T-0001', title: 'B0 smoke task', writeScopes: [], evidence: [], status: 'completed', revision: 2, attempts: 1, createdAt: 1794921524588, completedAt: 1794921529000, ownerId: 'dev-implementer' }),
      taskRecord(3, 'created', { id: 'T-0002', title: '第二个任务', writeScopes: [], evidence: [], status: 'ready', revision: 0, attempts: 0, createdAt: 1794921524588, readyAt: 1794921524588 }),
    ]);
    writeEvents(root, 3);
    writeCommands(root, 2);
    const brief = buildWorkspaceBrief({ rootDir: root, now: () => 1794973207009 });
    expect(brief.bytes).toBeLessThanOrEqual(BRIEF_MAX_BYTES);
    expect(brief.truncated).toBe(false);
    const text = brief.text;
    expect(text).toContain('Chorus 只读工作区简报');
    expect(text).toContain('派发时快照');
    expect(text).toContain('id=chorus');
    expect(text).toContain('tasks=2');
    expect(text).toContain('completed=1');
    expect(text).toContain('开发团队(2)');
    expect(text).toContain('Lead(Lead/coordination/active)');
    expect(text).toContain('任务团队(1)');
    expect(text).toContain('chorus-dev'); expect(text).toContain('claim=autonomous');
    expect(text).toContain('T-0001');
    expect(text).toContain('最近事件(3)');
    expect(text).toContain('最近命令(2)');
    expect(text).toContain('禁止修改文件');
  });

  it('cleans control characters/newlines and truncates long titles', () => {
    const root = newRoot();
    writeWorkspace(root, baseWorkspace());
    const longTitle = `line1\nline2\u0000\t${'x'.repeat(300)}`;
    writeBoard(root, [taskRecord(1, 'created', { id: 'T-0001', title: longTitle, writeScopes: [], evidence: [], status: 'ready', revision: 0, attempts: 0, createdAt: 1794921524588 })]);
    const brief = buildWorkspaceBrief({ rootDir: root });
    expect(brief.text).toContain('line1 line2');
    expect(brief.text).not.toContain('line1\nline2');
    expect(brief.text).not.toContain('\u0000');
    expect(brief.text.length).toBeLessThan(longTitle.length + 500);
  });

  it('stays within maxBytes for large workspaces and tiny budgets', () => {
    const root = newRoot();
    writeWorkspace(root, baseWorkspace());
    const board: string[] = [];
    for (let index = 1; index <= 40; index += 1) {
      board.push(taskRecord(index, 'created', { id: `T-${String(index).padStart(4, '0')}`, title: `任务标题 ${index} ${'很长的标题'.repeat(10)}`, writeScopes: [], evidence: [], status: 'ready', revision: 0, attempts: 0, createdAt: 1794921524588 }));
    }
    writeBoard(root, board);
    writeEvents(root, 30);
    writeCommands(root, 30);
    const brief = buildWorkspaceBrief({ rootDir: root });
    expect(brief.bytes).toBeLessThanOrEqual(BRIEF_MAX_BYTES);
    expect(brief.truncated).toBe(true);
    expect(brief.text).toContain('[简报已截断]');
    const tiny = buildWorkspaceBrief({ rootDir: root, maxBytes: 300 });
    expect(tiny.bytes).toBeLessThanOrEqual(300);
    expect(tiny.bytes).toBeGreaterThan(0);
    expect(tiny.truncated).toBe(true);
  });

  it('handles empty/missing workspace data without throwing', () => {
    const root = newRoot();
    const brief = buildWorkspaceBrief({ rootDir: root });
    expect(brief.bytes).toBeGreaterThan(0);
    expect(brief.bytes).toBeLessThanOrEqual(BRIEF_MAX_BYTES);
    expect(brief.text).toContain('tasks=0');
    expect(brief.text).toContain('任务简表: —');
    expect(brief.text).toContain('派发时快照');
  });
});

describe('buildLeadDispatchPrompt', () => {
  it('wraps the command with read-only single-turn instructions and no key', () => {
    const root = newRoot();
    writeWorkspace(root, baseWorkspace());
    writeBoard(root, []);
    writeFileSync(path.join(root, '.env'), 'DEEPSEEK_API_KEY=sk-brief-secret-value\n');
    const prompt = buildLeadDispatchPrompt({ rootDir: root, commandText: '总结当前工作区的任务和团队状态' });
    expect(prompt.briefBytes).toBeLessThanOrEqual(BRIEF_MAX_BYTES);
    expect(prompt.prompt).toContain('你是 Chorus Lead（只读单轮');
    expect(prompt.prompt).toContain('[只读工作区简报 | 派发时快照，可能不是最新]');
    expect(prompt.prompt).toContain('<workspace-brief>');
    expect(prompt.prompt).toContain('[用户命令]');
    expect(prompt.prompt).toContain('总结当前工作区的任务和团队状态');
    expect(prompt.prompt).toContain('不要调用工具');
    expect(prompt.prompt).toContain('不要修改任何文件');
    expect(prompt.prompt).toContain('read-only');
    expect(prompt.prompt).not.toContain('sk-brief-secret-value');
  });
});
