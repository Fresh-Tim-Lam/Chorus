/**
 * Sessions 纯数据模型（task-79 / UI-17..20）：runtime run 五状态、筛选、selection、context、阶段摘要。
 * 只映射现有 `/api/commands` + `/api/runtime/queue` + pending decisions；不建消息存储、不伪造实时阶段。
 */
import { formatTime } from './render-utils.js';

export const SESSION_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'waiting', label: 'Waiting' },
  { id: 'needs-decision', label: 'Needs decision' },
  { id: 'done', label: 'Done' },
  { id: 'failed', label: 'Failed' },
];

export const SESSION_STATE_LABELS = {
  active: 'Active',
  waiting: 'Waiting',
  'needs-decision': 'Needs decision',
  done: 'Done',
  failed: 'Failed',
};

const SESSION_ID_PATTERN = /^C-\d+$/;

export function normalizeSelectedId(value) {
  return typeof value === 'string' && SESSION_ID_PATTERN.test(value) ? value : null;
}

export function isRuntimeCommand(command) {
  return command?.channel === 'runtime';
}

export function pendingDecisionsFor(decisions, commandId) {
  return (Array.isArray(decisions) ? decisions : []).filter((decision) => decision?.status === 'pending' && decision?.requestedBy?.command === commandId);
}

export function queueInfo(queue, commandId) {
  const running = typeof queue?.running === 'string' && queue.running !== '' ? queue.running : null;
  const queued = Array.isArray(queue?.queued) ? queue.queued : [];
  const position = queued.indexOf(commandId);
  return {
    available: queue !== null && queue !== undefined,
    depth: typeof queue?.depth === 'number' ? queue.depth : 0,
    total: typeof queue?.total === 'number' ? queue.total : 0,
    running,
    queued,
    isRunning: running === commandId,
    isQueued: position >= 0,
    position: position >= 0 ? position + 1 : null,
  };
}

/** 五状态优先级：needs-decision > failed > active > done > waiting。 */
export function sessionState(command, queue, decisions) {
  const result = command?.result ?? null;
  if (pendingDecisionsFor(decisions, command?.id).length > 0) return 'needs-decision';
  if (result?.status === 'failed') return 'failed';
  if (result?.status === 'running' || queueInfo(queue, command?.id).isRunning) return 'active';
  if (result?.status === 'completed') return 'done';
  return 'waiting';
}

export function resultStatus(result) {
  return typeof result?.status === 'string' ? result.status : null;
}

export function toSession(command, queue, decisions) {
  const result = command?.result ?? null;
  const matched = pendingDecisionsFor(decisions, command.id);
  return {
    id: command.id,
    command,
    result,
    state: sessionState(command, queue, decisions),
    baseStatus: resultStatus(result) ?? 'pending',
    queue: queueInfo(queue, command.id),
    decisions: matched,
  };
}

export function buildSessions(commands, queue, decisions) {
  return (Array.isArray(commands) ? commands : [])
    .filter(isRuntimeCommand)
    .map((command) => toSession(command, queue, decisions))
    .sort((left, right) => (Number(right.command.ts) || 0) - (Number(left.command.ts) || 0));
}

export function filterSessions(sessions, filter) {
  return filter === 'all' ? sessions : sessions.filter((session) => session.state === filter);
}

export function filterCounts(sessions) {
  const counts = { all: sessions.length };
  for (const filter of SESSION_FILTERS) if (filter.id !== 'all') counts[filter.id] = 0;
  for (const session of sessions) counts[session.state] = (counts[session.state] ?? 0) + 1;
  return counts;
}

/** 深链优先；普通进入用上次选择，失效回退最新。 */
export function resolveSelectedId(sessions, preferred, fallback = true) {
  const normalized = normalizeSelectedId(preferred);
  if (normalized && sessions.some((session) => session.id === normalized)) return normalized;
  return fallback && sessions.length > 0 ? sessions[0].id : null;
}

export function selectSession(sessions, id) {
  return sessions.find((session) => session.id === normalizeSelectedId(id)) ?? null;
}

export function textPreview(text, max = 72) {
  const normalized = String(text ?? '').replace(/\s+/g, ' ').trim();
  return normalized.length > max ? `${normalized.slice(0, max - 1)}…` : normalized;
}

export function relativeTime(ts, now = Date.now()) {
  const value = Number(ts);
  if (!Number.isFinite(value)) return formatTime(ts);
  const delta = Math.max(0, now - value);
  if (delta < 60_000) return '刚刚';
  if (delta < 3_600_000) return `${Math.floor(delta / 60_000)} 分钟前`;
  if (delta < 86_400_000) return `${Math.floor(delta / 3_600_000)} 小时前`;
  return formatTime(ts);
}

export function durationLabel(result) {
  return typeof result?.durationMs === 'number' ? `${result.durationMs}ms` : '—';
}

export function queueLabel(queue, commandId) {
  const info = queueInfo(queue, commandId);
  if (!info.available) return '队列不可用';
  if (info.isRunning) return `运行中 · 队列 depth ${info.depth}`;
  if (info.isQueued) return `排队第 ${info.position} 位 · depth ${info.depth}`;
  return '等待中 · 未在队列中';
}

export function routeSummary(result) {
  if (result?.route !== 'answer' && result?.route !== 'delegate') return null;
  return {
    route: result.route,
    label: result.route === 'delegate' ? 'delegate · 交给 worker 执行' : 'answer · 直接回答',
  };
}

export function slowSummary(result) {
  const status = result?.slowLeaderStatus;
  if (result?.slowReview !== true && !status) return null;
  if (result?.slowLeaderDissent === true) {
    return { status: 'dissent', tone: 'warn', title: '慢 leader 有异议', detail: '非审批、不阻塞 worker；仅提示需要复核。' };
  }
  if (status === 'completed') return { status: 'reviewed', tone: 'ok', title: '慢 leader 已审查', detail: '完成后摘要；非审批门。' };
  if (status === 'failed') return { status: 'failed', tone: 'bad', title: '慢 leader 审查失败', detail: '审查未完成，worker 结果仍可能存在。' };
  if (status === 'skipped') return { status: 'skipped', tone: 'neutral', title: '慢 leader 未触发', detail: '本轮未请求慢审查。' };
  return { status: 'requested', tone: 'neutral', title: '慢 leader 已请求', detail: '完成后摘要；无实时阶段。' };
}

export function workerSummary(result) {
  if (result?.route !== 'delegate') return null;
  if (result?.status === 'completed') return { status: 'completed', tone: 'ok', title: 'Worker 结果已返回', detail: '完成后摘要；无实时 worker 进度。' };
  if (result?.status === 'failed') return { status: 'failed', tone: 'bad', title: 'Worker 执行失败', detail: '失败摘要；详见错误卡。' };
  return null;
}

export function errorSummary(result) {
  if (result?.status !== 'failed') return null;
  return {
    category: String(result.error?.category ?? 'unknown'),
    message: String(result.error?.message ?? ''),
    attempt: typeof result.attempt === 'number' ? result.attempt : null,
  };
}

export function contextItems(session, options = {}) {
  const result = session?.result ?? null;
  const queue = options.queue ?? null;
  const info = session?.queue ?? queueInfo(queue, session?.id);
  return [
    { key: 'state', label: '状态', value: SESSION_STATE_LABELS[session?.state] ?? '—' },
    { key: 'command', label: 'commandId', value: session?.id ?? '—' },
    { key: 'channel', label: '渠道', value: session?.command?.channel ?? '—' },
    { key: 'run-time', label: 'run 时间', value: session?.command?.ts ? formatTime(session.command.ts) : '—' },
    { key: 'duration', label: '耗时', value: durationLabel(result) },
    { key: 'queue', label: '队列', value: info.available ? `depth ${info.depth} · queued ${info.queued.length} · running ${info.running ?? '—'} · total ${info.total}` : '—' },
    { key: 'session-id', label: 'sessionId', value: result?.sessionId ?? '—' },
    { key: 'attempt', label: 'attempt', value: typeof result?.attempt === 'number' ? String(result.attempt) : '—' },
    { key: 'route', label: 'route', value: result?.route ?? '—' },
    { key: 'slow', label: 'slow leader', value: result?.slowLeaderStatus ?? (result?.slowReview === true ? 'requested' : '—') },
    { key: 'dissent', label: 'dissent', value: result?.slowLeaderDissent === true ? 'true' : '—' },
    { key: 'truncated', label: 'truncated', value: result?.truncated === true ? 'true' : '—' },
    { key: 'finish', label: 'finishReason', value: result?.finishReason ?? '—' },
    { key: 'resumed', label: 'resumed', value: typeof result?.resumed === 'boolean' ? String(result.resumed) : '—' },
    { key: 'resume-reason', label: 'resumeReason', value: result?.resumeReason ?? '—' },
    { key: 'model', label: 'model', value: '—（API 未暴露）' },
  ];
}

export function resultMeta(result) {
  if (!result) return [];
  const items = [];
  if (typeof result.durationMs === 'number') items.push(`${result.durationMs}ms`);
  if (result.finishReason) items.push(`finish=${result.finishReason}`);
  if (typeof result.attempt === 'number') items.push(`attempt=${result.attempt}`);
  if (result.resumed === true) items.push('resumed');
  return items;
}
