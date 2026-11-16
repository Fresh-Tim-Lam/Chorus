/**
 * N1 指标计算：从事件日志重算 G02/G03/G05/G08/G28–G31。
 * 纯函数输入（events + tasks + workspaces），不读隐藏状态；便于复算与审计。
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { EventLog, ChorusEvent } from '../metrics/event-log.js';
import type { BenchmarkTask } from './tasks.js';

export interface MetricsInput {
  events: EventLog;
  tasks: BenchmarkTask[];
  workspaces: Record<string, string>;
  writeScopes: Record<string, string[]>;
}

export interface MetricResult {
  values: Record<string, number | null>;
  details: Record<string, unknown>;
}

function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[index] ?? null;
}

function timeOf(event: ChorusEvent): number {
  return typeof event.ts === 'number' ? event.ts : 0;
}

function pairLatency(events: ChorusEvent[], startKind: string, endKind: string): number[] {
  const starts = new Map<string, number>();
  const latencies: number[] = [];
  for (const event of events) {
    const task = typeof event.task === 'string' ? event.task : '';
    if (!task) continue;
    if (event.kind === startKind) starts.set(task, timeOf(event));
    if (event.kind === endKind) {
      const start = starts.get(task);
      if (start !== undefined) latencies.push(timeOf(event) - start);
    }
  }
  return latencies;
}

export function computeMetrics(input: MetricsInput): MetricResult {
  const events = input.events.events;
  const completed = events.filter((event) => event.kind === 'complete');
  const completedTasks = new Set(completed.map((event) => String(event.task)));
  const reopened = new Set(events.filter((event) => event.kind === 'reopen').map((event) => String(event.task)));

  const evidenceOk = completed.filter((event) => {
    const agent = String(event.agent ?? '');
    const workspace = input.workspaces[agent];
    const evidence = Array.isArray(event.evidence) ? (event.evidence as string[]) : [];
    if (!workspace || evidence.length === 0) return false;
    return evidence.every((file) => existsSync(path.join(workspace, file)));
  }).length;

  const wake = pairLatency(events, 'wake_request', 'step/start');
  const claim = pairLatency(events, 'task_ready', 'claim');
  const cycle = pairLatency(events, 'claim', 'complete');

  // G30：每任务预期事件类型覆盖率（按任务求均值）
  const coverage: number[] = [];
  for (const task of input.tasks) {
    const observed = new Set(
      events.filter((event) => event.task === task.id).map((event) => String(event.kind)),
    );
    const expected = task.expected_events;
    if (expected.length === 0) continue;
    const matched = expected.filter((kind) => observed.has(kind)).length;
    coverage.push(matched / expected.length);
  }
  const eventCoverage = coverage.length > 0 ? coverage.reduce((a, b) => a + b, 0) / coverage.length : null;

  // G31：任务板一致性（重复成功 claim / complete 后仍 claim / owner 变化）
  const violations: string[] = [];
  const byTask = new Map<string, ChorusEvent[]>();
  for (const event of events) {
    if (typeof event.task !== 'string') continue;
    const list = byTask.get(event.task) ?? [];
    list.push(event);
    byTask.set(event.task, list);
  }
  for (const [task, list] of byTask) {
    let owner: string | undefined;
    let inProgress = false;
    for (const event of list) {
      if (event.kind === 'claim') {
        if (inProgress) violations.push(`${task}:duplicate-claim`);
        if (owner !== undefined && owner !== event.agent) violations.push(`${task}:owner-changed`);
        owner = String(event.agent ?? '');
        inProgress = true;
      }
      if (event.kind === 'complete' || event.kind === 'reopen' || event.kind === 'task_skipped') {
        inProgress = false;
        owner = undefined;
      }
    }
  }

  // G05：真实并发写域重叠（按 claim→complete 区间）
  const windows = completedTasks.size > 0
    ? [...completedTasks].map((task) => {
        const taskEvents = byTask.get(task) ?? [];
        const claimEvent = taskEvents.find((event) => event.kind === 'claim');
        const completeEvent = taskEvents.find((event) => event.kind === 'complete');
        return { task, start: claimEvent ? timeOf(claimEvent) : 0, end: completeEvent ? timeOf(completeEvent) : 0 };
      })
    : [];
  let overlaps = 0;
  for (let i = 0; i < windows.length; i += 1) {
    for (let j = i + 1; j < windows.length; j += 1) {
      const a = windows[i];
      const b = windows[j];
      if (!a || !b) continue;
      const aScopes = input.writeScopes[a.task] ?? [];
      const bScopes = input.writeScopes[b.task] ?? [];
      const scopeOverlap = aScopes.some((scope) => bScopes.includes(scope));
      const timeOverlap = a.start < b.end && b.start < a.end;
      if (scopeOverlap && timeOverlap) overlaps += 1;
    }
  }

  return {
    values: {
      G02: completedTasks.size > 0 ? reopened.size / completedTasks.size : null,
      G03: completedTasks.size > 0 ? evidenceOk / completedTasks.size : null,
      G05: overlaps,
      G08: percentile(cycle, 50),
      G28: percentile(wake, 50),
      G29: percentile(claim, 50),
      G30: eventCoverage,
      G31: violations.length,
    },
    details: {
      completed: completedTasks.size,
      reopened: reopened.size,
      evidenceOk,
      duplicateClaims: violations,
      wakeSamples: wake.length,
      claimSamples: claim.length,
      cycleSamples: cycle.length,
      warnings: events.filter((event) => event.kind === 'write_scope_warning').length,
    },
  };
}
