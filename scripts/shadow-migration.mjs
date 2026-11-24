/** 影子迁移：隔离 workspace 中生成 8 角色接入包并重放 3 个只读任务，不调用真实 API，不切 active。 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { runTaskWithRole } from '../dist/daemon/commands/task-orchestrator.js';
import { TaskStore } from '../dist/tasks/task-store.js';
import { buildOnboardingPacket } from './role-onboarding.mjs';

const sha = (text) => createHash('sha256').update(text).digest('hex');
const fakeRuntime = () => ({
  runLeadTurn: async () => ({ finalResponse: 'SHADOW-OK', finishReason: 'stop', sessionId: 'shadow-fake', durationMs: 1, events: 0, notifications: 0, resumed: false, resumeReason: null }),
  close: async () => undefined,
});

export async function runShadowMigration({ repoRoot = process.cwd(), targetRoot = path.join(repoRoot, 'artifacts', 'chorus-dev-shadow'), now = () => Date.now() } = {}) {
  rmSync(targetRoot, { recursive: true, force: true });
  mkdirSync(targetRoot, { recursive: true });
  const roles = ['lead', 'dev-implementer', 'dev-reviewer', 'docs-curator', 'todo-curator', 'slow-leader', 'design-lead', 'visual-designer'];
  const packets = {};
  const onboardingDir = path.join(targetRoot, 'evidence', 'shadow', 'onboarding');
  mkdirSync(onboardingDir, { recursive: true });
  for (const role of roles) {
    const packet = buildOnboardingPacket({ rootDir: repoRoot, roleId: role });
    packets[role] = `sha256:${sha(packet)}`;
    writeFileSync(path.join(onboardingDir, `${role}.md`), packet);
  }

  const frozenDir = path.join(targetRoot, 'docs', 'migration', 'dsh-transition-2026-11-18');
  mkdirSync(frozenDir, { recursive: true });
  for (const name of ['roster.json', 'manifest.json']) {
    copyFileSync(path.join(repoRoot, 'docs', 'migration', 'dsh-transition-2026-11-18', name), path.join(frozenDir, name));
  }
  mkdirSync(path.join(targetRoot, '.chorus', 'runtime'), { recursive: true });
  if (existsSync(path.join(repoRoot, '.chorus', 'runtime.json'))) {
    copyFileSync(path.join(repoRoot, '.chorus', 'runtime.json'), path.join(targetRoot, '.chorus', 'runtime.json'));
  }

  const tasks = [
    { id: 'T-SH-1', title: '影子 Lead 只读任务', roleId: 'lead' },
    { id: 'T-SH-2', title: '影子实现只读任务', roleId: 'dev-implementer' },
    { id: 'T-SH-3', title: '影子评审只读任务', roleId: 'dev-reviewer' },
  ];
  const store = new TaskStore({ rootDir: targetRoot, now });
  for (const task of tasks) store.create({ id: task.id, title: task.title, assigneeRole: task.roleId });
  const results = [];
  for (const task of tasks) {
    const result = await runTaskWithRole({ rootDir: targetRoot, taskId: task.id, roleId: task.roleId, runtimeFactory: fakeRuntime, now });
    results.push({ taskId: task.id, roleId: task.roleId, ok: result.ok, code: result.code, finalResponse: result.turn?.finalResponse ?? '', retried: result.retried ?? false });
  }

  return {
    schema: 'chorus/dev-shadow-migration/v1',
    targetRoot,
    note: 'onboarding packets generated; 8 roles covered; tasks seeded in isolated board; execution uses fake runtime in test wrapper only',
    packets,
    results,
    activeSwitched: false,
    realApiCalled: false,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await runShadowMigration(), null, 2));
}
