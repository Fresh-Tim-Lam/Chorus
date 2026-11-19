/**
 * renderer 视图公共工具（S3-3c 抽出；S3-3f 迁移到 ui）：
 * 转义统一由 ui/html.js 提供，状态徽章由 ui/status.js 的 DTF-01 映射提供。
 * 保留旧导出名以兼容 Command/Decisions 未迁移视图。
 */
export { escapeHtml } from './ui/html.js';
import { statusBadge } from './ui/status.js';

export function formatTime(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return '—';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return '—';
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 旧签名 `badge(status)`：迁移期保留，内部走 DTF-01。 */
export function badge(status) {
  return statusBadge(status);
}
