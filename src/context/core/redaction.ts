/** 密钥脱敏、控制字符清洗与相对路径规范化。 */
import { ContextHandoffError, HANDOFF_LIMITS } from './types.js';

const SECRET_PATTERNS: readonly RegExp[] = [
  /(DEEPSEEK_API_KEY\s*[=:]\s*)([^\s,;"']+)/gi,
  /\b(sk-[A-Za-z0-9_-]{16,})/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi,
  /\b(token|api[_-]?key|secret|password)\s*[=:]\s*([^\s,;"']+)/gi,
  /\bAKIA[0-9A-Z]{16}\b/g,
];

export function redactSecrets(value: string): string {
  let text = value;
  for (const pattern of SECRET_PATTERNS) text = text.replace(pattern, '[REDACTED]');
  return text;
}

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  const flattened = value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return redactSecrets(flattened).slice(0, maxLength);
}

export function isSanitizedText(value: unknown, maxLength: number): value is string {
  return typeof value === 'string'
    && value.length <= maxLength
    && !/[\u0000-\u001f\u007f]/.test(value)
    && value === value.trim()
    && redactSecrets(value) === value;
}

export function normalizeRelativePath(value: unknown): string {
  const raw = sanitizeText(value, HANDOFF_LIMITS.path);
  if (raw === '') throw new ContextHandoffError('invalid-path', 'empty path');
  const forward = raw.replace(/\\/g, '/');
  if (forward.startsWith('/') || /^[A-Za-z]:/.test(forward)) {
    throw new ContextHandoffError('invalid-path', 'absolute path is not allowed');
  }
  const parts: string[] = [];
  for (const segment of forward.split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') {
      if (parts.length === 0) throw new ContextHandoffError('invalid-path', 'path escapes root');
      parts.pop();
      continue;
    }
    parts.push(segment);
  }
  if (parts.length === 0) throw new ContextHandoffError('invalid-path', 'path resolves to root');
  return parts.join('/');
}
