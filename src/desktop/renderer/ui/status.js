/**
 * DTF-01 状态映射（S3-3f）：集中维护状态→tone/文案，屏幕不得内联 tone 判断。
 * 任务/命令与 Decisions 的映射按 frontend-inventory DTF-01。
 */
import { badge } from './primitives.js';

const STATUS_TONES = {
  pending: 'info',
  ready: 'info',
  queued: 'warn',
  running: 'warn',
  in_progress: 'warn',
  completed: 'ok',
  active: 'ok',
  resolved: 'ok',
  failed: 'bad',
  blocked: 'bad',
  expired: 'bad',
  cancelled: 'neutral',
  cancelled_by_user: 'neutral',
  unknown: 'neutral',
};

const DECISION_TONES = {
  pending: 'warn',
  resolved: 'ok',
  expired: 'bad',
  cancelled: 'neutral',
};

export function statusTone(status) {
  return STATUS_TONES[String(status ?? '')] ?? 'neutral';
}

export function decisionTone(status) {
  return DECISION_TONES[String(status ?? '')] ?? 'neutral';
}

export function statusLabel(status) {
  return String(status ?? 'unknown');
}

export function statusBadge(status, { label, size = 'sm', testid, attrs } = {}) {
  return badge({ label: label ?? statusLabel(status), tone: statusTone(status), size, ...(testid ? { testid } : {}), ...(attrs ? { attrs } : {}) });
}

/** Decisions 的 DTF-01 专用映射：pending=warn（任务/命令的 pending=info 不混用）。 */
export function decisionStatusBadge(status, { label, size = 'sm', testid, attrs } = {}) {
  return badge({ label: label ?? statusLabel(status), tone: decisionTone(status), size, ...(testid ? { testid } : {}), ...(attrs ? { attrs } : {}) });
}
