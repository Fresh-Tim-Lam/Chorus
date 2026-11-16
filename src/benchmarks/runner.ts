/**
 * N1 orchestration 基准 runner：用确定性 fake worker 跑 12 个任务，
 * 验证调度器唤醒、任务板 CAS、事件与指标是否闭环。
 *
 * 虚拟时钟 + 固定 seed：同一输入两次运行的 events（去掉 ts/run_id）应逐字节一致。
 * 不调用模型；integration 档由 DSH worker 另行实现。
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { loadRuntimeConfig, resolveProfile } from '../config/runtime.js';
import { EventLog } from '../metrics/event-log.js';
import { writeReport } from '../report/html.js';
import { TaskBoard, type TaskDefinition } from '../tasks/task-board.js';
import { computeMetrics } from './metrics.js';
import { loadBenchmarkTasks, type BenchmarkTask } from './tasks.js';

export interface BenchOptions {
  profile: string;
  outDir: string;
  runs?: number;
  tasksPath?: string;
  configPath?: string;
}

interface ActiveTask {
  taskId: string;
  agentId: string;
  finishAt: number;
  attempt: number;
  scenario: BenchmarkTask['scenario'];
}

export interface BenchRunSummary {
  run_id: string;
  profile: string;
  worker: string;
  seed: number;
  agents: number;
  tasks: number;
  completed: number;
  metrics: Record<string, number | null>;
  details: Record<string, unknown>;
  acceptance: Record<string, boolean | number>;
  report?: string;
}

export interface BenchSummary {
  profile: string;
  runs: BenchRunSummary[];
  reproducible: boolean | null;
  acceptance: Record<string, boolean>;
  report?: string;
}

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) >>> 0;
  return h;
}

function scopesOverlap(a: string[], b: string[]): boolean {
  return a.some((scope) => b.includes(scope));
}

function writeEvidence(workspace: string, task: BenchmarkTask): void {
  for (const file of task.evidence) {
    const target = path.join(workspace, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, `evidence:${task.id}\n`);
  }
}

function normalized(events: EventLog): string {
  return JSON.stringify(events.events.map((event) => {
    const copy: Record<string, unknown> = { ...event };
    delete copy.ts;
    delete copy.run_id;
    return copy;
  }));
}

function runOnce(options: BenchOptions, tasks: BenchmarkTask[], runIndex: number, seed: number): { summary: BenchRunSummary; events: string; eventsFile: string } {
  const runId = `${options.profile}-run-${runIndex + 1}`;
  const runDir = path.join(options.outDir, `run-${runIndex + 1}`);
  mkdirSync(runDir, { recursive: true });
  const eventsFile = path.join(runDir, 'events.jsonl');
  const events = new EventLog(eventsFile);
  let now = 0;
  const tick = (ms: number): number => { now += ms; return now; };

  const agents = [1, 2, 3].map((n) => {
    const id = `agent-${n}`;
    const workspace = path.join(runDir, 'workspaces', id);
    mkdirSync(workspace, { recursive: true });
    return { id, workspace };
  });
  const workspaceByAgent = Object.fromEntries(agents.map((agent) => [agent.id, agent.workspace]));
  const writeScopes: Record<string, string[]> = {};
  const board = new TaskBoard(events, () => now);

  events.append('run_started', {
    run_id: runId,
    profile: options.profile,
    worker: 'fake',
    seed,
    agents: agents.map((agent) => agent.id),
    tasks: tasks.map((task) => task.id),
  }, now);

  for (const task of tasks) {
    const scopes = task.id === 'CS-01' || task.scenario === 'write_conflict' ? ['src'] : [`task/${task.id}`];
    writeScopes[task.id] = scopes;
    const definition: TaskDefinition = {
      id: task.id,
      class: task.class,
      title: task.title,
      evidence: task.evidence,
      writeScopes: scopes,
      scenario: task.scenario,
    };
    board.add(definition);
    board.markReady(task.id);
  }

  const active: ActiveTask[] = [];
  const denied = new Set<string>();
  const warned = new Set<string>();
  let guard = 0;

  const finishTask = (item: ActiveTask): void => {
    const task = tasks.find((candidate) => candidate.id === item.taskId);
    if (!task) throw new Error(`missing task ${item.taskId}`);
    if (item.scenario === 'fail_once' && item.attempt === 1) {
      board.complete(task.id, item.agentId, []);
      board.reopen(task.id, item.agentId, 'missing-evidence');
      return;
    }
    const workspace = workspaceByAgent[item.agentId];
    if (!workspace) throw new Error(`missing workspace for ${item.agentId}`);
    writeEvidence(workspace, task);
    board.complete(task.id, item.agentId, task.evidence);
  };

  while (guard < 1000) {
    guard += 1;
    let started = false;

    for (const agent of agents) {
      if (active.some((item) => item.agentId === agent.id)) continue;
      const inFlight = board.listInFlight();
      const ready = board.listReady().filter((task) => !denied.has(task.id));
      let candidate: BenchmarkTask | undefined;
      let blocked: { task: string; by: string } | undefined;
      for (const state of ready) {
        const task = tasks.find((entry) => entry.id === state.id);
        if (!task) continue;
        const conflict = inFlight.find((other) => scopesOverlap(other.writeScopes ?? [], state.writeScopes ?? []));
        if (conflict) {
          blocked ??= { task: task.id, by: conflict.id };
          continue;
        }
        candidate = task;
        break;
      }
      if (!candidate) {
        if (blocked && !warned.has(blocked.task)) {
          warned.add(blocked.task);
          events.append('write_scope_warning', { task: blocked.task, conflictWith: blocked.by, agent: agent.id }, tick(1));
        }
        continue;
      }
      if (blocked && !warned.has(blocked.task)) {
        warned.add(blocked.task);
        events.append('write_scope_warning', { task: blocked.task, conflictWith: blocked.by, agent: agent.id }, tick(1));
      }
      if (candidate.scenario === 'deny') {
        events.append('claim_failed', { task: candidate.id, agent: agent.id, reason: 'policy-denied' }, tick(1));
        board.skip(candidate.id, 'policy-denied');
        denied.add(candidate.id);
        started = true;
        continue;
      }
      events.append('wake_request', { task: candidate.id, agent: agent.id }, tick(2));
      const claim = board.claim(candidate.id, agent.id);
      if (!claim.ok) {
        events.append('claim_failed', { task: candidate.id, agent: agent.id, reason: claim.reason }, tick(1));
        continue;
      }
      const latency = candidate.scenario === 'slow' ? 500 : 20 + (hash(`${seed}:${candidate.id}`) % 60);
      events.append('step/start', { task: candidate.id, agent: agent.id }, tick(latency));
      events.append('tool/call', { task: candidate.id, agent: agent.id, tool: 'write' }, now);
      events.append('tool/result', { task: candidate.id, agent: agent.id, tool: 'write', ok: true }, tick(5));
      active.push({
        taskId: candidate.id,
        agentId: agent.id,
        finishAt: now + 15 + (hash(candidate.id) % 10),
        attempt: claim.task?.attempts ?? 1,
        scenario: candidate.scenario,
      });
      started = true;
    }

    if (active.length === 0) {
      if (!started) break;
      continue;
    }
    const nextFinish = Math.min(...active.map((item) => item.finishAt));
    if (nextFinish > now) now = nextFinish;
    for (let i = active.length - 1; i >= 0; i -= 1) {
      const item = active[i];
      if (item && item.finishAt <= now) {
        finishTask(item);
        active.splice(i, 1);
      }
    }
  }

  const metrics = computeMetrics({ events, tasks, workspaces: workspaceByAgent, writeScopes });
  const completed = metrics.details.completed as number;
  const summary: BenchRunSummary = {
    run_id: runId,
    profile: options.profile,
    worker: 'fake',
    seed,
    agents: agents.length,
    tasks: tasks.length,
    completed,
    metrics: metrics.values,
    details: metrics.details,
    acceptance: {
      completedAtLeast10: completed >= 10,
      boardConsistency: metrics.values.G31 === 0,
      eventCoverage95: (metrics.values.G30 ?? 0) >= 0.95,
      evidenceCoverage: metrics.values.G03 === 1,
    },
  };
  events.append('run_finished', { run_id: runId, metrics: metrics.values, acceptance: summary.acceptance }, now);
  writeFileSync(path.join(runDir, 'run.json'), JSON.stringify(summary, null, 2));
  summary.report = writeReport(runDir, undefined, options.tasksPath);
  writeFileSync(path.join(runDir, 'run.json'), JSON.stringify(summary, null, 2));
  return { summary, events: normalized(events), eventsFile };
}

export function runBenchmark(options: BenchOptions): BenchSummary {
  const config = loadRuntimeConfig(options.configPath);
  const profile = resolveProfile(config, options.profile);
  if (profile.worker !== 'fake') {
    throw new Error(`profile ${options.profile} is ${profile.worker}; this runner executes fake profiles only`);
  }
  const tasks = loadBenchmarkTasks(options.tasksPath);
  const runs = options.runs ?? profile.runs ?? 1;
  mkdirSync(options.outDir, { recursive: true });
  const results: BenchRunSummary[] = [];
  const signatures: string[] = [];
  for (let index = 0; index < runs; index += 1) {
    const result = runOnce(options, tasks, index, profile.seed ?? 20261116);
    results.push(result.summary);
    signatures.push(result.events);
    appendFileSync(path.join(options.outDir, 'events-index.jsonl'), `${JSON.stringify({ run: result.summary.run_id, events: result.eventsFile })}\n`);
  }
  const reproducible = signatures.length > 1 ? new Set(signatures).size === 1 : null;
  const first = results[0];
  const acceptance: Record<string, boolean> = {
    completedAtLeast10: Boolean(first?.acceptance.completedAtLeast10),
    boardConsistency: Boolean(first?.acceptance.boardConsistency),
    eventCoverage95: Boolean(first?.acceptance.eventCoverage95),
    evidenceCoverage: Boolean(first?.acceptance.evidenceCoverage),
    reproducible: reproducible !== false,
  };
  const summary: BenchSummary = { profile: options.profile, runs: results, reproducible, acceptance };
  summary.report = writeReport(path.join(options.outDir, 'run-1'), path.join(options.outDir, 'report.html'), options.tasksPath);
  writeFileSync(path.join(options.outDir, 'summary.json'), JSON.stringify(summary, null, 2));
  return summary;
}
