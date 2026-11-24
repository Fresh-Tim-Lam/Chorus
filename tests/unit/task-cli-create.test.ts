import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createTaskFromArgs } from '../../src/cli/task/create.js';
import { UsageError } from '../../src/cli/task/args.js';
import { TaskStore } from '../../src/tasks/task-store.js';

const dirs: string[] = [];
const root = (): string => { const dir = mkdtempSync(path.join(os.tmpdir(), 'task-cli-create-')); dirs.push(dir); return dir; };
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }); });
function seed(rootDir: string): void {
  const frozen = path.join(rootDir, 'docs', 'migration', 'dsh-transition-2026-11-18');
  mkdirSync(frozen, { recursive: true });
  for (const name of ['roster.json', 'manifest.json']) copyFileSync(path.join(process.cwd(), 'docs', 'migration', 'dsh-transition-2026-11-18', name), path.join(frozen, name));
}

describe('D-157 CLI explicit role assignment', () => {
  it('creates a task with a frozen roster assigneeRole', () => {
    const rootDir = root(); seed(rootDir);
    const store = new TaskStore({ rootDir, now: () => 1 });
    createTaskFromArgs(store, ['--title', '角色任务', '--assignee-role', 'design-lead']);
    expect(store.list()[0]?.assigneeRole).toBe('design-lead');
  });

  it('rejects roles outside the frozen roster', () => {
    const rootDir = root(); seed(rootDir);
    const store = new TaskStore({ rootDir, now: () => 1 });
    expect(() => createTaskFromArgs(store, ['--title', '非法角色', '--assignee-role', 'ghost'])).toThrow(UsageError);
    expect(store.list()).toHaveLength(0);
  });
});
