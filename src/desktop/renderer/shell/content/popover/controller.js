/** T-0052 / D-247: thin event→manager adapter. The process-wide instance is owned by agent-tools-ui.js's popoverApp() guard. */

import { createWindowManager } from './manager.js';

/**
 * One manager per controller instance. Per-window DOM, gestures, focus and state live in the
 * popover modules; this layer only translates document/window intents into manager API calls.
 */
export function createPopoverController() {
  const manager = createWindowManager();

  const onDocumentClick = (event) => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('.cvn-win, [data-tool-group], [data-tool-id]')) return;
    manager.closeActiveIfCloseable();
  };
  const onKeydown = (event) => {
    if (event.key === 'Escape') manager.closeActiveIfCloseable();
  };
  const onViewport = (event) => {
    // The body scrolls independently (ADR §6): scrolling inside .cvn-body must not close a window.
    if (event?.type === 'scroll' && event.target instanceof Element && event.target.closest?.('.cvn-body')) return;
    // ADR §10.4: viewport resize only re-clamps every window; it never closes one.
    if (event?.type === 'resize') { manager.reclampAll(); return; }
    manager.closeActiveIfCloseable();
  };

  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('resize', onViewport);
  window.addEventListener('scroll', onViewport, true);

  const teardown = manager.teardown;
  return Object.assign(manager, {
    destroy() {
      document.removeEventListener('click', onDocumentClick);
      document.removeEventListener('keydown', onKeydown);
      window.removeEventListener('resize', onViewport);
      window.removeEventListener('scroll', onViewport, true);
      teardown();
    },
  });
}
