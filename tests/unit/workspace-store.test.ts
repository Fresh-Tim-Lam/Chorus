import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  CommandStore,
  CommandValidationError,
  DEFAULT_COMMAND_ACTOR,
  MAX_COMMAND_TEXT_LENGTH,
} from '../../src/runtime/dispatch/command-store';
import { MAX_EVENT_LIMIT, SNAPSHOT_EVENT_LIMIT, WorkspaceStore } from '../../src/daemon/workspace/workspace-store';
import { SNAPSHOT_SCHEMA } from '../../src/contracts/daemon-api';

const createdRoots: string[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-daemon-'));
  createdRoots.push(root);
  return root;
}

function writeFile(root: string, relativePath: string, content: string): void {
  const file = path.join(root, relativePath);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function writeJsonl(root: string, relativePath: string, lines: string[]): void {
  writeFile(root, relativePath, `${lines.join('\n')}${lines.length > 0 ? '\n' : ''}`);
}

interface SeedOptions {
  memberCount?: number;
  commands?: boolean;
}

function seedWorkspace(root: string, options: SeedOptions = {}): void {
  const memberCount = options.memberCount ?? 2;
  const members = [
    { id: 'lead', name: 'Lead', role: 'Lead', domain: 'coordination', status: 'active' },
    { id: 'dev-implementer', name: 'dev-implementer', role: 'Implementer', domain: 'core', status: 'active' },
  ].slice(0, memberCount);
  writeFile(
    root,
    '.chorus/workspace.json',
    JSON.stringify({ schema: 'chorus/workspace/v1', id: 'chorus', name: 'Chorus', root: '.', status: 'active', developmentTeam: members, taskTeams: [], notes: ['seed'] }, null, 2),
  );
  writeJsonl(root, '.chorus/tasks/board.jsonl', [
    JSON.stringify({ schema: 'chorus/task-record/v1', seq: 1, ts: 100, type: 'created', task: { id: 'T-0001', title: 'one', writeScopes: [], evidence: [], status: 'ready', revision: 0, attempts: 0, createdAt: 100, readyAt: 100 } }),
    JSON.stringify({ schema: 'chorus/task-record/v1', seq: 2, ts: 110, type: 'claimed', task: { id: 'T-0001', title: 'one', writeScopes: [], evidence: [], status: 'in_progress', revision: 1, attempts: 1, createdAt: 100, ownerId: 'agent-a', claimedAt: 110 } }),
    JSON.stringify({ schema: 'chorus/task-record/v1', seq: 3, ts: 120, type: 'completed', task: { id: 'T-0001', title: 'one', writeScopes: [], evidence: ['a.md'], status: 'completed', revision: 2, attempts: 1, createdAt: 100, ownerId: 'agent-a', completedAt: 120 } }),
    JSON.stringify({ schema: 'chorus/task-record/v1', seq: 4, ts: 130, type: 'completion_rejected', task: { id: 'T-0001', title: 'one', writeScopes: [], evidence: [], status: 'in_progress', revision: 1, attempts: 1, createdAt: 100, ownerId: 'agent-a' } }),
    JSON.stringify({ schema: 'chorus/task-record/v1', seq: 5, ts: 140, type: 'created', task: { id: 'T-0002', title: 'two', writeScopes: ['src'], evidence: [], status: 'ready', revision: 0, attempts: 0, createdAt: 140, readyAt: 140 } }),
  ]);
  writeJsonl(root, '.chorus/metrics/events.jsonl', [
    JSON.stringify({ ts: 100, kind: 'task.created', task: 'T-0001' }),
    JSON.stringify({ ts: 200, kind: 'task.claimed', task: 'T-0001' }),
    JSON.stringify({ ts: 300, kind: 'task.completed', task: 'T-0001' }),
  ]);
  if (options.commands) {
    writeJsonl(root, '.chorus/commands.jsonl', [
      JSON.stringify({ id: 'C-0001', text: 'first', actor: 'lead', status: 'pending', ts: 1000 }),
      JSON.stringify({ id: 'C-0002', text: 'second', actor: 'lead', status: 'pending', ts: 1001 }),
    ]);
  }
}

afterEach(() => {
  for (const root of createdRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('WorkspaceStore', () => {
  it('replays the task board and exposes team/events/commands/snapshot', () => {
    const root = newRoot();
    seedWorkspace(root, { memberCount: 2, commands: true });
    const store = new WorkspaceStore({ rootDir: root, now: () => 999 });

    const tasks = store.listTasks();
    expect(tasks.map((task) => task.id)).toEqual(['T-0001', 'T-0002']);
    expect(tasks[0]).toMatchObject({ status: 'completed', revision: 2, ownerId: 'agent-a' });
    expect(tasks[1]).toMatchObject({ status: 'ready', writeScopes: ['src'] });
    expect(store.getTask('T-0001')?.title).toBe('one');
    expect(store.getTask('  T-0002  ')?.id).toBe('T-0002');
    expect(store.getTask('T-9999')).toBeUndefined();

    const team = store.getTeam();
    expect(team.developmentTeam.map((member) => member.id)).toEqual(['lead', 'dev-implementer']);
    expect(team.taskTeams).toEqual([]);

    expect(store.listEvents(2).map((event) => event.ts)).toEqual([300, 200]);
    expect(store.listEvents().length).toBe(3);
    expect(store.listEvents(MAX_EVENT_LIMIT + 100).length).toBe(3);

    expect(store.listCommands().map((command) => command.id)).toEqual(['C-0001', 'C-0002']);

    const snapshot = store.getSnapshot();
    expect(snapshot.schema).toBe(SNAPSHOT_SCHEMA);
    expect(snapshot.generatedAt).toBe(999);
    expect(snapshot.workspace).toMatchObject({ id: 'chorus', name: 'Chorus', status: 'active' });
    expect(snapshot.team.developmentTeam).toHaveLength(2);
    expect(snapshot.counts).toMatchObject({ tasks: 2, events: 3, commands: 2, commandsPending: 2 });
    expect(snapshot.counts.byStatus).toEqual({ completed: 1, ready: 1 });
    expect(snapshot.recentEvents.map((event) => event.ts)).toEqual([300, 200, 100]);
    expect(snapshot.recentCommands.map((command) => command.id)).toEqual(['C-0002', 'C-0001']);
    expect(snapshot.warnings).toEqual({ corruptJsonLines: 0, missingFiles: [], invalidWorkspaceJson: false });
  });

  it('tolerates corrupt JSONL lines and invalid workspace.json', () => {
    const root = newRoot();
    seedWorkspace(root);
    writeFile(root, '.chorus/workspace.json', '{ this is not json');
    // 追加坏行 / 非对象行 / 非任务行
    writeJsonl(root, '.chorus/tasks/board.jsonl', [
      'not-json-at-all',
      '42',
      JSON.stringify({ schema: 'chorus/task-record/v1', seq: 99, type: 'created', task: { id: 'T-0001', title: 'kept', status: 'ready', revision: 0, attempts: 0, createdAt: 100, writeScopes: [], evidence: [] } }),
      JSON.stringify({ schema: 'chorus/task-record/v1', seq: 100, type: 'created', task: { title: 'no-id' } }),
      JSON.stringify({ schema: 'chorus/task-record/v1', seq: 101, type: 'weird-kind', task: { id: 'T-0003' } }),
    ]);
    writeJsonl(root, '.chorus/metrics/events.jsonl', [
      'broken',
      JSON.stringify({ ts: 1, kind: 'task.created' }),
      JSON.stringify({ kind: 'missing-ts' }),
      'null',
    ]);
    writeJsonl(root, '.chorus/commands.jsonl', [
      'broken',
      JSON.stringify({ id: 'C-0001', text: 'ok', actor: 'lead', status: 'pending', ts: 1 }),
      JSON.stringify({ id: 'X-1', text: 'bad id', actor: 'lead', status: 'pending', ts: 2 }),
    ]);

    const store = new WorkspaceStore({ rootDir: root });
    expect(store.listTasks().map((task) => task.id)).toEqual(['T-0001']);
    expect(store.readTasks().skippedLines).toBe(4);
    expect(store.listEvents()).toHaveLength(1);
    expect(store.readEvents().skippedLines).toBe(3);
    expect(store.listCommands()).toHaveLength(1);
    expect(store.commands.read().skippedLines).toBe(2);

    const snapshot = store.getSnapshot();
    expect(snapshot.warnings.invalidWorkspaceJson).toBe(true);
    expect(snapshot.workspace).toMatchObject({ id: 'chorus', status: 'unknown', developmentTeam: [] });
    expect(snapshot.warnings.corruptJsonLines).toBe(4 + 3 + 2);
  });

  it('tolerates missing data files', () => {
    const root = newRoot();
    const store = new WorkspaceStore({ rootDir: root });
    expect(store.listTasks()).toEqual([]);
    expect(store.listEvents()).toEqual([]);
    expect(store.getTeam()).toEqual({ developmentTeam: [], taskTeams: [] });
    const snapshot = store.getSnapshot();
    expect(snapshot.counts).toMatchObject({ tasks: 0, events: 0, commands: 0, commandsPending: 0 });
    expect(snapshot.warnings.missingFiles).toEqual([
      '.chorus/tasks/board.jsonl',
      '.chorus/metrics/events.jsonl',
      '.chorus/commands.jsonl',
    ]);
  });

  it('limits snapshot recent events/commands', () => {
    const root = newRoot();
    seedWorkspace(root);
    const events = Array.from({ length: 15 }, (_, index) => JSON.stringify({ ts: index + 1, kind: 'probe' }));
    writeJsonl(root, '.chorus/metrics/events.jsonl', events);
    const commands = Array.from({ length: 7 }, (_, index) => JSON.stringify({ id: `C-${String(index + 1).padStart(4, '0')}`, text: `c${index}`, actor: 'lead', status: 'pending', ts: index }));
    writeJsonl(root, '.chorus/commands.jsonl', commands);
    const snapshot = new WorkspaceStore({ rootDir: root }).getSnapshot();
    expect(snapshot.recentEvents).toHaveLength(SNAPSHOT_EVENT_LIMIT);
    expect(snapshot.recentEvents[0]?.ts).toBe(15);
    expect(snapshot.recentCommands).toHaveLength(5);
    expect(snapshot.recentCommands[0]?.id).toBe('C-0007');
  });
});

describe('CommandStore', () => {
  it('appends C-0001..C-000N pending commands with validation', () => {
    const root = newRoot();
    const store = new CommandStore({ rootDir: root, now: () => 1234 });
    const first = store.appendCommand('  hello lead  ', 'alice');
    expect(first).toMatchObject({ id: 'C-0001', text: 'hello lead', actor: 'alice', status: 'pending', ts: 1234 });
    const second = store.appendCommand('second');
    expect(second.id).toBe('C-0002');
    expect(second.actor).toBe(DEFAULT_COMMAND_ACTOR);

    const reopened = new CommandStore({ rootDir: root });
    expect(reopened.listCommands().map((command) => command.id)).toEqual(['C-0001', 'C-0002']);
    const lines = readFileSync(path.join(root, '.chorus', 'commands.jsonl'), 'utf8').split('\n').filter(Boolean);
    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0] ?? '{}')).toMatchObject({ id: 'C-0001', status: 'pending' });

    expect(() => store.appendCommand('   ')).toThrow(CommandValidationError);
    expect(() => store.appendCommand('x'.repeat(MAX_COMMAND_TEXT_LENGTH + 1))).toThrow(CommandValidationError);
    expect(store.listCommands()).toHaveLength(2);
  });

  it('skips malformed command lines and keeps ids increasing past them', () => {
    const root = newRoot();
    writeJsonl(root, '.chorus/commands.jsonl', [
      'not-json',
      JSON.stringify({ id: 'C-0005', text: 'valid', actor: 'lead', status: 'pending', ts: 1 }),
      JSON.stringify({ id: 'C-0006', text: 'wrong status', actor: 'lead', status: 'done', ts: 2 }),
    ]);
    const store = new CommandStore({ rootDir: root, now: () => 5000 });
    const read = store.read();
    expect(read.commands.map((command) => command.id)).toEqual(['C-0005']);
    expect(read.skippedLines).toBe(2);
    expect(store.appendCommand('next').id).toBe('C-0006');
    expect(store.read().skippedLines).toBe(2);
  });
});
