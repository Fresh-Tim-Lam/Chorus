/**
 * Dev annotator 纯函数（task-78）：selector 生成、目标快照、localStorage outbox/cache 合并。
 * 不碰 DOM 全局、不发网络；overlay 只消费这些结果。测试用最小 fake element。
 */
export const OUTBOX_KEY = 'chorus.dev.annotator.outbox.v1';
export const CACHE_KEY = 'chorus.dev.annotator.cache.v1';
export const POS_KEY = 'chorus.dev.annotator.pos.v1';
export const ANNOTATIONS_API = '/api/dev/annotations';
export const MAX_OUTBOX = 100;

export function escapeSelector(value) {
  const text = String(value ?? '');
  const cssEscape = globalThis.CSS?.escape;
  if (typeof cssEscape === 'function') return cssEscape(text);
  return text.replace(/[^a-zA-Z0-9_-]/g, (char) => `\\${char}`);
}
export function buildSelector(element) {
  if (!element || typeof element !== 'object' || element.nodeType !== 1) return '';
  if (element.id) return `#${escapeSelector(element.id)}`;
  const parts = [];
  let current = element;
  while (current && current.nodeType === 1 && parts.length < 6) {
    const tag = String(current.tagName ?? '').toLowerCase();
    if (!tag) break;
    let part = tag;
    const classes = current.classList ? Array.from(current.classList).slice(0, 3) : [];
    if (classes.length > 0) part += `.${classes.map(escapeSelector).join('.')}`;
    const parent = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children ?? []).filter((child) => child.tagName === current.tagName);
      if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(current) + 1})`;
    }
    parts.unshift(part);
    current = parent;
  }
  return parts.join(' > ');
}
function rectOf(element) {
  const rect = element.getBoundingClientRect?.() ?? {};
  return {
    left: Number(rect.left) || 0,
    top: Number(rect.top) || 0,
    width: Number(rect.width) || 0,
    height: Number(rect.height) || 0,
  };
}
/** 采集点击目标：selector/tag/attrs/text/rect/viewport/route/url；不执行目标内容。 */
export function collectTarget(element, env = {}) {
  if (!element || typeof element !== 'object') return null;
  const attribute = (name) => (typeof element.getAttribute === 'function' ? element.getAttribute(name) : null);
  const text = String(element.innerText ?? element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 500);
  return {
    selector: buildSelector(element),
    tag: String(element.tagName ?? '').toLowerCase(),
    testid: attribute('data-testid'),
    dataPath: attribute('data-path'),
    dataNav: attribute('data-nav'),
    text,
    rect: rectOf(element),
    viewport: { width: Number(env.viewportWidth) || 0, height: Number(env.viewportHeight) || 0 },
    route: String(env.route ?? ''),
    url: String(env.url ?? ''),
  };
}
export function createLocalId(now = Date.now(), random = Math.random) {
  return `local-${now.toString(36)}-${Math.floor(random() * 1e9).toString(36)}`;
}

export function isLocalId(id) {
  return typeof id === 'string' && id.startsWith('local-');
}

export function readJsonStorage(storage, key, fallback) {
  try {
    const value = JSON.parse(storage?.getItem?.(key) ?? 'null');
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeJsonStorage(storage, key, value) {
  try {
    storage?.setItem?.(key, JSON.stringify(value));
  } catch {
    /* localStorage 不可用：继续会话，不阻塞批注 */
  }
}

export function readOutbox(storage) {
  const raw = readJsonStorage(storage, OUTBOX_KEY, []);
  return Array.isArray(raw) ? raw.filter((operation) => operation && typeof operation === 'object' && typeof operation.method === 'string' && typeof operation.body === 'object') : [];
}

export function writeOutbox(storage, operations) {
  writeJsonStorage(storage, OUTBOX_KEY, operations.slice(-MAX_OUTBOX));
}

export function enqueueOutbox(operations, operation) {
  return [...operations, { ...operation, key: operation.key ?? `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, createdAt: operation.createdAt ?? new Date().toISOString() }].slice(-MAX_OUTBOX);
}

export function removeOutbox(operations, key) {
  return operations.filter((operation) => operation.key !== key);
}

export function readCache(storage) {
  const raw = readJsonStorage(storage, CACHE_KEY, []);
  return Array.isArray(raw) ? raw : [];
}

export function writeCache(storage, annotations) {
  writeJsonStorage(storage, CACHE_KEY, annotations);
}

export function applyPatch(annotation, patch) {
  if (!patch || typeof patch !== 'object') return annotation;
  const next = { ...annotation };
  for (const key of ['selector', 'text', 'note', 'status']) if (typeof patch[key] === 'string') next[key] = patch[key];
  if (typeof patch.bugPoint === 'boolean') next.bugPoint = patch.bugPoint;
  return next;
}

/** GET 成功后合并：server 为真值，叠加 pending PATCH，并保留 pending POST 的本地行。 */
export function mergeAnnotations(serverAnnotations, cachedAnnotations, outbox) {
  const operations = Array.isArray(outbox) ? outbox : [];
  const server = Array.isArray(serverAnnotations) ? serverAnnotations : [];
  const merged = server.map((annotation) => {
    let next = annotation;
    for (const operation of operations) {
      if (operation.method === 'PATCH' && operation.id === annotation.id) next = applyPatch(next, operation.body);
    }
    return next;
  });
  const serverIds = new Set(server.map((annotation) => annotation.id));
  for (const annotation of Array.isArray(cachedAnnotations) ? cachedAnnotations : []) {
    if (!isLocalId(annotation.id) || serverIds.has(annotation.id)) continue;
    const pendingCreate = operations.some((operation) => operation.method === 'POST' && operation.localId === annotation.id);
    if (pendingCreate) merged.push(annotation);
  }
  return merged.filter((annotation) => annotation.status !== 'deleted').sort((left, right) => String(left.createdAt).localeCompare(String(right.createdAt)) || String(left.id).localeCompare(String(right.id)));
}

export function toCreateBody(target, { note = '', selector = null, text = null, bugPoint = false } = {}) {
  return {
    selector: selector ?? target?.selector ?? '',
    tag: target?.tag ?? '',
    testid: target?.testid ?? null,
    dataPath: target?.dataPath ?? null,
    dataNav: target?.dataNav ?? null,
    text: text ?? target?.text ?? '',
    note,
    rect: target?.rect ?? null,
    viewport: target?.viewport ?? null,
    route: target?.route ?? '',
    url: target?.url ?? '',
    traceId: target?.traceId ?? null,
    stepId: target?.stepId ?? null,
    bugPoint,
  };
}

export function formatSyncState(pendingCount) {
  return pendingCount > 0 ? `未同步：${pendingCount} 条本地暂存` : '已保存到工作区';
}
