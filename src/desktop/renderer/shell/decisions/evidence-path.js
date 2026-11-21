/** 证据文件的安全 workspace-relative path；拒绝 URL/绝对路径/.. 穿越/反斜杠。 */
export function normalizeEvidencePath(value) {
  if (typeof value !== 'string') return null;
  const raw = value.trim();
  if (!raw || raw.length > 512 || raw.includes('\0') || raw.includes('\\')) return null;
  if (raw.startsWith('/') || raw.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(raw) || /^[a-z]:/i.test(raw)) return null;
  const clean = raw.replace(/^\.\//, '');
  if (!clean || clean.endsWith('/')) return null;
  const segments = clean.split('/');
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) return null;
  return clean;
}
