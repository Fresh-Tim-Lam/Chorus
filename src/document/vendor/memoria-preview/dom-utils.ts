/**
 * Memoria vendor — DOM/字符串工具（B1 基础骨架）
 * 上游：.refs/memoria/src/memoria/ui/static/app/js/markdown-preview.js
 * 上游 commit：bcb5df957e6ca63ad938e12de4647d165dc12680（Memoria v0.4.18）
 * 原文件 sha256：80b1bff6f2ec80e83d1576ac94dbf9f75b5e716c10bbe49ea76ee060293cabd6
 * 原行范围：873-907（escAttr / isBlankLine / isAtxHeading / isFenceLine / isHrLine / isUlItem / isOlItem / isBlockquoteLine）
 * 许可：AGPL-3.0，见 ../LICENSE-MEMORIA-AGPL.txt
 * 修改：TS 化；新增 escapeHtml/safeUrl；删除 Memoria 私有命名。
 */

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escAttr(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

/** 只允许相对/fragment/http(s)/mailto；禁止 javascript:/data:/vbscript: 及控制字符绕过。 */
export function safeHref(value: unknown): string {
  const raw = String(value ?? '').trim();
  if (raw === '' || raw.startsWith('//')) return '';
  const compact = raw.replace(/[\u0000-\u001F\u007F\s]+/g, '');
  const match = /^([a-z][a-z0-9+.-]*):/i.exec(compact);
  if (!match) return raw;
  const scheme = (match[1] ?? '').toLowerCase();
  return scheme === 'http' || scheme === 'https' || scheme === 'mailto' ? raw : '';
}

export function isBlankLine(line: string): boolean {
  return line.trim() === '';
}

export function isAtxHeading(line: string): boolean {
  return /^#{1,6}(?:\s|$)/.test(line);
}

export function isFenceLine(line: string): boolean {
  return /^(`{3,}|~{3,})/.test(line.trim());
}

export function isHrLine(line: string): boolean {
  return /^(\*{3,}|-{3,}|_{3,})\s*$/.test(line.trim());
}

export function isUlItem(line: string): boolean {
  return /^(\s*)[-*+]\s+/.test(line);
}

export function isOlItem(line: string): boolean {
  return /^(\s*)\d+\.\s+/.test(line);
}

export function isBlockquoteLine(line: string): boolean {
  return /^>\s?/.test(line);
}
