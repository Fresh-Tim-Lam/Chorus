/**
 * 报告数据装配：从一个 run 目录（run.json / events.jsonl / workspaces/）构造
 * 「任务 / 协作过程 / 产出」三视图所需的只读数据。
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { loadBenchmarkTasks, type BenchmarkTask } from '../benchmarks/tasks.js';

export interface ReportEvent {
  ts: number;
  kind: string;
  task?: string;
  agent?: string;
  [key: string]: unknown;
}

export interface ReportTask {
  id: string;
  title: string;
  class: string;
  status: string;
  owner: string;
  attempts: number;
  readyAt: number | null;
  completedAt: number | null;
  evidence: string[];
  events: ReportEvent[];
}

export interface ReportOutput {
  agent: string;
  file: string;
  bytes: number;
  preview: string | null;
}

export interface ReportData {
  runId: string;
  profile: string;
  worker: string;
  seed: number;
  completed: number;
  tasks: ReportTask[];
  agents: string[];
  events: ReportEvent[];
  metrics: Record<string, number | null>;
  details: Record<string, unknown>;
  acceptance: Record<string, boolean | number>;
  outputs: ReportOutput[];
  meta: Record<string, unknown>;
}

const STATUS_BY_KIND: Record<string, string> = {
  task_created: 'pending',
  task_ready: 'ready',
  claim: 'in_progress',
  claim_failed: 'ready',
  reopen: 'ready',
  complete: 'completed',
  task_skipped: 'skipped',
};

function readEvents(file: string): ReportEvent[] {
  return readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line) as ReportEvent);
}

function taskFromEvents(definition: BenchmarkTask, events: ReportEvent[]): ReportTask {
  const own = events.filter((event) => event.task === definition.id);
  let status = 'pending';
  let owner = '';
  let attempts = 0;
  let readyAt: number | null = null;
  let completedAt: number | null = null;
  const evidence: string[] = [];
  for (const event of own) {
    const next = STATUS_BY_KIND[event.kind];
    if (next) status = next;
    if (event.kind === 'claim') {
      attempts += 1;
      owner = String(event.agent ?? owner);
    }
    if (event.kind === 'task_ready') readyAt = event.ts;
    if (event.kind === 'complete') {
      completedAt = event.ts;
      if (Array.isArray(event.evidence)) evidence.push(...(event.evidence as string[]));
    }
  }
  return {
    id: definition.id,
    title: definition.title,
    class: definition.class,
    status,
    owner,
    attempts,
    readyAt,
    completedAt,
    evidence: evidence.length > 0 ? evidence : definition.evidence,
    events: own,
  };
}

function walkFiles(root: string, base: string, agent: string): ReportOutput[] {
  if (!existsSync(root)) return [];
  const files: ReportOutput[] = [];
  const visit = (dir: string): void => {
    for (const entry of readdirSync(dir)) {
      const full = path.join(dir, entry);
      const stat = statSync(full);
      if (stat.isDirectory()) {
        visit(full);
        continue;
      }
      const relative = path.relative(base, full).replace(/\\/g, '/');
      let preview: string | null = null;
      if (stat.size <= 8192) {
        const text = readFileSync(full, 'utf8');
        if (!text.includes('\u0000')) preview = text;
      }
      files.push({ agent, file: relative, bytes: stat.size, preview });
    }
  };
  visit(root);
  return files.sort((a, b) => a.file.localeCompare(b.file));
}

/** 读取一个 run 目录，返回三视图数据；缺 run.json / events.jsonl 时 fail loud。 */
export function buildReportData(runDir: string, tasksPath = 'benchmarks/n1/tasks.jsonl'): ReportData {
  const runFile = path.join(runDir, 'run.json');
  const eventsFile = path.join(runDir, 'events.jsonl');
  if (!existsSync(runFile) || !existsSync(eventsFile)) {
    throw new Error(`report: missing run.json or events.jsonl under ${runDir}`);
  }
  const run = JSON.parse(readFileSync(runFile, 'utf8')) as Record<string, unknown>;
  const events = readEvents(eventsFile);
  const tasks = loadBenchmarkTasks(tasksPath).map((task) => taskFromEvents(task, events));
  const agentIds = new Set<string>();
  for (const event of events) if (event.agent) agentIds.add(String(event.agent));
  const outputs: ReportOutput[] = [];
  const workspaces = path.join(runDir, 'workspaces');
  if (existsSync(workspaces)) {
    for (const agent of readdirSync(workspaces)) {
      const dir = path.join(workspaces, agent);
      if (statSync(dir).isDirectory()) outputs.push(...walkFiles(dir, runDir, agent));
    }
  }
  return {
    runId: String(run.run_id ?? path.basename(runDir)),
    profile: String(run.profile ?? ''),
    worker: String(run.worker ?? ''),
    seed: Number(run.seed ?? 0),
    completed: Number(run.completed ?? tasks.filter((task) => task.status === 'completed').length),
    tasks,
    agents: [...agentIds].sort(),
    events,
    metrics: (run.metrics as Record<string, number | null>) ?? {},
    details: (run.details as Record<string, unknown>) ?? {},
    acceptance: (run.acceptance as Record<string, boolean | number>) ?? {},
    outputs,
    meta: run,
  };
}
