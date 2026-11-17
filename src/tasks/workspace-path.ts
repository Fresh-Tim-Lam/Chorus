/**
 * workspace 相对路径校验与归一化：任务 evidence / write-scope 共用（B0-1）。
 *
 * 规则：拒绝空路径、POSIX/Windows 绝对路径、逃逸根目录的 `..` 穿越；
 * 反斜杠统一归一化为 `/`，`..` 在校验通过后按段消解。
 */

/** evidence 必须是 workspace 相对路径。 */
export function isWorkspaceRelativePath(candidate: string): boolean {
  if (typeof candidate !== 'string') return false;
  const raw = candidate.trim();
  if (raw.length === 0 || raw.includes('\0')) return false;
  const normalized = raw.replace(/\\/g, '/');
  if (normalized.startsWith('/')) return false;
  if (/^[A-Za-z]:/.test(normalized)) return false;
  let depth = 0;
  for (const segment of normalized.split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') {
      if (depth === 0) return false;
      depth -= 1;
    } else {
      depth += 1;
    }
  }
  return depth > 0;
}

/** 归一化为 workspace 相对 POSIX 路径；调用前须先通过 isWorkspaceRelativePath。 */
export function normalizeWorkspacePath(candidate: string): string {
  const segments: string[] = [];
  for (const segment of candidate.trim().replace(/\\/g, '/').split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') segments.pop();
    else segments.push(segment);
  }
  return segments.join('/');
}

/** 校验并归一化任务写域前缀；非法项抛错（CLI 在调用前已按用法错误拦截）。 */
export function normalizeWriteScopes(scopes: string[]): string[] {
  const normalized: string[] = [];
  for (const scope of scopes) {
    if (!isWorkspaceRelativePath(scope)) {
      throw new Error(`task create: write-scope must be a workspace-relative path: ${String(scope)}`);
    }
    normalized.push(normalizeWorkspacePath(scope));
  }
  return normalized;
}
