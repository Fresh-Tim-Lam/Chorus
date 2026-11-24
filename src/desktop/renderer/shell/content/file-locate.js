/**
 * FilePage 证据定位的结果上报：把一次定位结果落到可见状态行 + dataset，并在 view 未 ready 时排队。
 * 从 file-content 抽出，避免文件页继续膨胀；不新增任何滚动/定位算法。
 */
const LOCATE_UNAVAILABLE = { located: false, message: '该文件不支持内容定位（非 Markdown 或无内容视图）。', tone: 'neutral' };

/** 兼容三种输入：tab.locate 包装（{location,excerpt}）、裸 location（{startLine|endLine|blockId}）、空。 */
export function normalizeLocateRequest(value) {
  const source = value && typeof value === 'object' ? value : {};
  const inner = source.location && typeof source.location === 'object' ? source.location : null;
  const location = inner ?? (source.startLine !== undefined || source.endLine !== undefined || source.blockId !== undefined ? source : null);
  return {
    location: location ?? null,
    excerpt: typeof source.excerpt === 'string' ? source.excerpt : '',
    section: typeof source.section === 'string' ? source.section : '',
    ...(typeof source.label === 'string' ? { label: source.label } : {}),
    ...(source.binding && typeof source.binding === 'object' ? { binding: source.binding } : {}),
  };
}

export function createFileLocate({ element, status = () => undefined, getController = () => null, initial = null, initialExcerpt = '', initialSection = '' }) {
  let pending = normalizeLocateRequest(initial);
  if (!pending.excerpt && typeof initialExcerpt === 'string') pending = { ...pending, excerpt: initialExcerpt };
  if (!pending.section && typeof initialSection === 'string') pending = { ...pending, section: initialSection };
  /** 结果落到 dataset，供验收与 UI 提示读取（pending 只表示已排队，不下结论）。 */
  const apply = (result) => {
    if (!result || result.pending === true) return result;
    element.dataset.locateCount = String(Number(element.dataset.locateCount || 0) + 1);
    if (result.located) {
      status(result.message, 'ok');
      element.dataset.locateState = 'located';
      element.dataset.locateLine = String(result.line ?? '');
      delete element.dataset.locateNotice;
    } else {
      status(result.message ?? '未定位', result.tone ?? 'warn');
      element.dataset.locateState = 'missing';
      element.dataset.locateNotice = String(result.message ?? '');
      // 失败时必须清掉上次成功的行号：dataset 消费者不能把旧行号误当作本次定位结果。
      // 可见状态行与 locateState/locateNotice 不受影响，仍如实呈现本次失败原因。
      delete element.dataset.locateLine;
    }
    element.dataset.locateMode = String(result.mode ?? element.dataset.viewMode ?? '');
    return result;
  };
  const run = (request) => {
    const controller = getController();
    const locate = controller?.locateByReference ?? controller?.locateEvidence;
    if (typeof locate !== 'function') { pending = { ...pending, ...normalizeLocateRequest(request) }; return { located: false, pending: true }; }
    return apply(locate.call(controller, request));
  };
  const locateByReference = (request = {}) => run(normalizeLocateRequest(request));
  return {
    get pending() { return pending; },
    takePending() {
      const request = pending;
      pending = { location: null, excerpt: '', section: '' };
      return request;
    },
    hasPending() { return Boolean(pending.location || pending.excerpt || pending.section || pending.binding); },
    apply,
    run,
    locateByReference,
    locateEvidence: locateByReference,
    unavailable: () => apply(LOCATE_UNAVAILABLE),
  };
}
