/** D-144: append-only signal journal for decision execution advancement. */
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { DecisionExecutionStateValue } from '../../contracts/decision/amendment.js';
import type { DecisionExecutionSignalKind } from '../../contracts/decision/execution-signal.js';

export const EXECUTION_SIGNAL_SCHEMA = 'chorus/decision-execution-signal/v1';

export interface ExecutionSignalRecord {
  schema: typeof EXECUTION_SIGNAL_SCHEMA;
  signalId: string;
  decisionId: string;
  kind: DecisionExecutionSignalKind;
  ref: string;
  workspaceId?: string;
  at: number;
  status: 'applied' | 'skipped' | 'failed';
  previousState?: DecisionExecutionStateValue;
  nextState?: DecisionExecutionStateValue;
  code?: string;
  detail?: string;
}

export function executionSignalsFile(rootDir: string): string {
  return path.join(path.resolve(rootDir), '.chorus', 'decision-execution-signals.jsonl');
}

export function readExecutionSignalIds(rootDir: string): Set<string> {
  let text: string;
  try { text = readFileSync(executionSignalsFile(rootDir), 'utf8'); } catch { return new Set(); }
  const ids = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === '') continue;
    try {
      const value: unknown = JSON.parse(line);
      if (typeof value !== 'object' || value === null) continue;
      const record = value as Record<string, unknown>;
      if (record.schema === EXECUTION_SIGNAL_SCHEMA && typeof record.signalId === 'string') ids.add(record.signalId);
    } catch { /* skip malformed audit line */ }
  }
  return ids;
}

export function appendExecutionSignalRecord(rootDir: string, record: ExecutionSignalRecord): void {
  const file = executionSignalsFile(rootDir);
  mkdirSync(path.dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify(record)}\n`);
}
