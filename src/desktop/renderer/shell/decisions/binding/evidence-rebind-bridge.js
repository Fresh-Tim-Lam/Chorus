/**
 * D-138：前端证据文件写入 hook 与重绑事件桥。
 * 当前 FilePage 只读，不伪造编辑；未来 editor 保存成功后调用 notifyEvidenceFileChanged 即可触发传播。
 */
export const EVIDENCE_FILE_CHANGED_EVENT = 'chorus:evidence-file-changed';

export function notifyEvidenceFileChanged(detail) {
  if (typeof window === 'undefined') return false;
  window.dispatchEvent(new CustomEvent(EVIDENCE_FILE_CHANGED_EVENT, { detail }));
  return true;
}

export function onEvidenceFileChanged(listener) {
  if (typeof window === 'undefined') return () => undefined;
  const handler = (event) => listener(event.detail);
  window.addEventListener(EVIDENCE_FILE_CHANGED_EVENT, handler);
  return () => window.removeEventListener(EVIDENCE_FILE_CHANGED_EVENT, handler);
}

/** renderer 通过 preload 白名单接收主进程转发的 chorus:evidence-rebound。 */
export function onEvidenceRebound(listener) {
  const bridge = typeof window === 'undefined' ? null : window.chorus;
  if (typeof bridge?.onEvidenceRebound !== 'function') return () => undefined;
  return bridge.onEvidenceRebound(listener);
}

/** D-139：证据变化导致消费方需重审；事件只表示需要重审，不表示已完成。 */
export function onEvidenceReviewRequired(listener) {
  const bridge = typeof window === 'undefined' ? null : window.chorus;
  if (typeof bridge?.onEvidenceReviewRequired !== 'function') return () => undefined;
  return bridge.onEvidenceReviewRequired(listener);
}
