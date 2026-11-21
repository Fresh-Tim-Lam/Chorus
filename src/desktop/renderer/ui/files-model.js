/**
 * Files 纯函数（UI-10/11）：排序、树可见行、文件类型/大小、错误映射。
 * 不碰 DOM/网络；Explorer/Viewer 只消费这些结果。
 */
export const MARKDOWN_PREVIEW_LIMIT = 256 * 1024;
export const FILE_API_LIMIT = 512 * 1024;
export const FILE_TREE_LIMIT = 500;

const CODE_EXTENSIONS = new Set(['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'json', 'css', 'html', 'htm', 'yaml', 'yml', 'toml', 'py', 'rs', 'go', 'sh', 'bash', 'sql', 'xml', 'ini', 'conf']);
const BINARY_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'ico', 'bmp', 'pdf', 'zip', 'gz', 'tar', '7z', 'rar', 'exe', 'dll', 'so', 'dylib', 'bin', 'dat', 'wasm', 'woff', 'woff2', 'ttf', 'otf', 'mp3', 'mp4', 'mov', 'wav', 'sqlite', 'db']);

export function extensionOf(name) {
  const index = String(name ?? '').lastIndexOf('.');
  return index <= 0 ? '' : String(name).slice(index + 1).toLowerCase();
}

export function isMarkdownPath(name) {
  const extension = extensionOf(name);
  return extension === 'md' || extension === 'markdown';
}

export function fileKind(name) {
  if (isMarkdownPath(name)) return 'markdown';
  return CODE_EXTENSIONS.has(extensionOf(name)) ? 'code' : 'text';
}

/** Tree 图标映射：目录由调用方处理；这里只映射文件（P0-E 8 图标）。 */
export function fileIconName(name) {
  const extension = extensionOf(name);
  if (isMarkdownPath(name)) return 'file-markdown';
  if (CODE_EXTENSIONS.has(extension)) return 'file-code';
  if (BINARY_EXTENSIONS.has(extension)) return 'file-binary';
  return 'file';
}

export function fileTypeLabel(name, encoding = 'utf8') {
  if (encoding === 'binary') return '二进制';
  const kind = fileKind(name);
  return kind === 'markdown' ? 'Markdown' : kind === 'code' ? '代码' : '文本';
}

/** 目录优先、名称稳定；前端不改服务端顺序，但刷新/合并时保持稳定。 */
export function sortEntries(entries) {
  return [...(Array.isArray(entries) ? entries : [])].sort((left, right) => {
    if (left.type !== right.type) return left.type === 'dir' ? -1 : 1;
    return String(left.name).localeCompare(String(right.name), 'en');
  });
}

/** 按 expanded 集合生成可见行；root 行由调用方提供；hideRoot 只隐藏展示行，加载仍以 root.path='' 为锚。 */
export function buildVisibleRows(childrenByPath, expandedPaths, root = { path: '', name: 'workspace', type: 'dir' }, { hideRoot = false } = {}) {
  const rows = hideRoot ? [] : [root];
  const expanded = expandedPaths instanceof Set ? expandedPaths : new Set(expandedPaths ?? []);
  const visit = (path, depth) => {
    if (!expanded.has(path)) return;
    for (const entry of sortEntries(childrenByPath instanceof Map ? childrenByPath.get(path) : childrenByPath?.[path])) {
      rows.push({ ...entry, depth });
      if (entry.type === 'dir' && expanded.has(entry.path)) visit(entry.path, depth + 1);
    }
  };
  visit(root.path, hideRoot ? 0 : 1);
  return rows;
}

/** 由扁平 path 构造子节点索引（tree API 返回扁平 entries 时使用）。 */
export function groupEntriesByParent(entries) {
  const groups = {};
  for (const entry of Array.isArray(entries) ? entries : []) {
    const parent = entry.path.includes('/') ? entry.path.slice(0, entry.path.lastIndexOf('/')) : '';
    (groups[parent] ??= []).push(entry);
  }
  for (const key of Object.keys(groups)) groups[key] = sortEntries(groups[key]);
  return groups;
}

export function formatFileSize(bytes) {
  const value = typeof bytes === 'number' && Number.isFinite(bytes) ? bytes : 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KiB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MiB`;
}

export function formatBreadcrumb(pathname) {
  const parts = String(pathname ?? '').split('/').filter(Boolean);
  return parts.length === 0 ? ['workspace'] : ['workspace', ...parts];
}

/** API 错误 → 明确 Viewer/Explorer 状态；不展示宿主路径/堆栈。 */
export function mapFileError(error) {
  const status = typeof error === 'object' && error !== null && 'status' in error ? Number(error.status) : 0;
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  if (status === 413 || code === 'file-too-large') return { kind: 'too-large', title: '文件超过 512 KiB 预览上限', message: '只读 API 不下载超限文件；请使用本地工具查看。' };
  if (status === 403 || code === 'forbidden' || code === 'sensitive path') return { kind: 'protected', title: '该文件受保护，无法查看', message: '只读 API 拒绝敏感文件或工作区外路径。' };
  if (status === 404 || code === 'not-found') return { kind: 'not-found', title: '文件不存在或已移动', message: '请刷新 Explorer 后重试。' };
  if (status === 400 || code === 'invalid-path' || code === 'not-a-file') return { kind: 'error', title: '路径无效', message: '无法读取该路径。' };
  return { kind: 'error', title: '读取失败', message: '请刷新后重试。' };
}

export function mapTreeError(error) {
  const mapped = mapFileError(error);
  if (mapped.kind === 'too-large') return { kind: 'error', title: '目录读取失败', message: '目录过大或读取超限。' };
  return { ...mapped, title: mapped.kind === 'not-found' ? '目录不存在或已移动' : mapped.title };
}
