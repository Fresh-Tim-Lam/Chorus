/**
 * URL 白名单：只允许 http(s)/mailto/相对路径/fragment；其余返回 null（调用方不渲染 <a>）。
 */
export function sanitizeHref(rawHref: string): string | null {
  const href = rawHref.trim();
  if (href === '') return null;
  if (/[\u0000-\u001f\u007f]/.test(href)) return null;
  if (/^(?:javascript|data|vbscript):/i.test(href)) return null;
  if (/^(?:https?:\/\/|mailto:)/i.test(href)) return href;
  if (href.startsWith('#') || href.startsWith('/') || href.startsWith('./') || href.startsWith('../')) return href;
  // 裸相对路径（如 docs/readme.md）允许；带未知 scheme 的拒绝。
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(href)) return null;
  return href;
}
