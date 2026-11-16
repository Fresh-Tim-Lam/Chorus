/**
 * N1 基准任务加载与类型（benchmarks/n1/tasks.jsonl）。
 */
import { readFileSync } from 'node:fs';

export type BenchmarkScenario = 'success' | 'fail_once' | 'slow' | 'write_conflict' | 'deny';

export interface BenchmarkTask {
  id: string;
  class: string;
  title: string;
  difficulty: string;
  prompt: string;
  acceptance: Record<string, unknown>[];
  evidence: string[];
  max_output_tokens: number;
  timeout_ms: number;
  scenario: BenchmarkScenario;
  expected_events: string[];
  weight: number;
}

const SCENARIOS: BenchmarkScenario[] = ['success', 'fail_once', 'slow', 'write_conflict', 'deny'];

/** 读取并校验任务集；未知 scenario/空字段 fail loud。 */
export function loadBenchmarkTasks(file = 'benchmarks/n1/tasks.jsonl'): BenchmarkTask[] {
  const tasks = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line, index) => {
      const raw = JSON.parse(line) as BenchmarkTask;
      if (!raw.id || !raw.class || !Array.isArray(raw.evidence)) {
        throw new Error(`tasks.jsonl:${index + 1} missing id/class/evidence`);
      }
      if (!SCENARIOS.includes(raw.scenario)) {
        throw new Error(`tasks.jsonl:${index + 1} unknown scenario ${String(raw.scenario)}`);
      }
      return raw;
    });
  const ids = new Set<string>();
  for (const task of tasks) {
    if (ids.has(task.id)) throw new Error(`tasks.jsonl: duplicate id ${task.id}`);
    ids.add(task.id);
  }
  return tasks;
}
