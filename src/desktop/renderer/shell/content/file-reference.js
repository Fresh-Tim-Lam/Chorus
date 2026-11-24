/**
 * 全程序唯一的文件引用打开入口。
 * 调用方只给 ref；这里产出统一 item，是否附带定位锚点由 ref 决定。
 */
const text = (value) => (typeof value === 'string' ? value.trim() : '');

export function openFileReference(onOpenFile, ref = {}) {
  if (typeof onOpenFile !== 'function') return { ok: false, reason: 'no-opener' };
  const path = text(ref.path);
  if (!path) return { ok: false, reason: 'empty-path' };

  const locate = ref.locate && typeof ref.locate === 'object' ? ref.locate : null;
  const excerpt = text(ref.excerpt);
  const section = text(ref.section);
  const label = text(ref.label);
  const binding = ref.binding && typeof ref.binding === 'object' ? ref.binding : null;
  const hasAnchor = Boolean(locate || excerpt || section || label || binding);
  const title = text(ref.title) || path.split('/').pop() || path;

  onOpenFile({
    kind: 'file',
    workspaceId: text(ref.workspaceId),
    path,
    title,
    ...(hasAnchor ? { locate: locate ?? {}, excerpt, section, label } : {}),
    ...(binding ? { binding } : {}),
  });
  return { ok: true, hasAnchor };
}
