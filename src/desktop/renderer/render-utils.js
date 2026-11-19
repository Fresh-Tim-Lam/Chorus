/**
 * renderer 视图公共工具（S3-3c 抽出）：转义/时间/状态徽章。
 * 无 DOM/无 fetch；被 views.js 与 command-view.js 共用，避免循环 import。
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const STATUS_TONE = {
  completed: 'ok',
  active: 'ok',
  in_progress: 'warn',
  pending: 'warn',
  queued: 'info',
  ready: 'info',
  blocked: 'bad',
  failed: 'bad',
};

export function formatTime(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return '—';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return '—';
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function badge(status) {
  const tone = STATUS_TONE[status] ?? 'neutral';
  return `<span class="badge badge-${tone}">${escapeHtml(status ?? 'unknown')}</span>`;
}
