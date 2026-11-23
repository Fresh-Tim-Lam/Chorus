/** split 目录定位的平滑滚动原语：两 pane 同帧、可中断、尊重 reduced-motion。 */
export function smoothScrollProgress(progress) {
  const value = Math.max(0, Math.min(1, Number(progress) || 0));
  return 1 - ((1 - value) ** 3);
}

export function prefersReducedMotion(win = globalThis) {
  try { return Boolean(win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches); } catch { return false; }
}

const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * 同帧驱动 source/preview 两个 pane；返回值只负责 cancel 与统计。
 * onDone 在最终帧（精确目标）后同步调用；cancel 之后不会调用 onDone。
 */
export function animatePaneScroll({ sourcePane, previewPane, sourceTarget, previewTarget, durationMs, onDone, onCancel }) {
  let raf = null;
  let token = 0;
  let frames = 0;
  let finished = false;
  const sourceStart = sourcePane.scrollTop;
  const previewStart = previewPane.scrollTop;
  const startedAt = nowMs();
  const step = () => {
    if (finished) return;
    const progress = Math.min(1, (nowMs() - startedAt) / Math.max(1, durationMs));
    const eased = smoothScrollProgress(progress);
    sourcePane.scrollTop = sourceStart + (sourceTarget - sourceStart) * eased;
    previewPane.scrollTop = previewStart + (previewTarget - previewStart) * eased;
    frames += 1;
    if (progress < 1) { raf = requestAnimationFrame(step); return; }
    raf = null;
    finished = true;
    sourcePane.scrollTop = sourceTarget;
    previewPane.scrollTop = previewTarget;
    onDone?.({ frames });
  };
  token += 1;
  raf = requestAnimationFrame(step);
  return {
    cancel() {
      if (finished) return;
      finished = true;
      token += 1;
      if (raf !== null) cancelAnimationFrame(raf);
      raf = null;
      onCancel?.({ frames });
    },
    get frames() { return frames; },
    get finished() { return finished; },
    get token() { return token; },
  };
}
