/**
 * 研发事件最小协议（D-148 / B0-3）。
 * 只定义“谁在何时做了什么”的可核对事实，不是验收结论。
 */
export const DEV_EVENT_SCHEMA = 'chorus/dev-event/v1' as const;

export const DEV_EVENT_KINDS = [
  'dev.task.created',
  'dev.task.claimed',
  'dev.task.completed',
  'dev.commit',
  'dev.review',
  'dev.context.handoff',
  'dev.context.restore',
] as const;

export type DevEventKind = (typeof DEV_EVENT_KINDS)[number];

export interface DevEvent {
  schema?: typeof DEV_EVENT_SCHEMA;
  ts: number;
  kind: DevEventKind;
  actor: string;
  task?: string;
  id?: string;
  ref?: string;
  reason?: string;
  evidence?: string[];
}

export const DEV_EVENT_LIMITS = {
  actor: 200,
  task: 200,
  id: 200,
  ref: 500,
  reason: 2000,
  evidenceItems: 20,
  evidenceItem: 500,
} as const;

export type DevEventStatus = 'valid' | 'unknown' | 'invalid';

export interface DevEventParseResult {
  status: DevEventStatus;
  event?: DevEvent;
  kind?: string;
  errors: string[];
}
