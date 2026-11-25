/**
 * DESKTOP-IME-001 / T-0003 — opt-in IME event probe (NOT a fix, NOT shipped code).
 *
 * Paste the WHOLE contents into the Chorus desktop renderer DevTools console.
 * It is INERT until you call `__imeProbe.start()`. It installs no listeners on
 * import, changes no product behavior, and stores records only in memory.
 *
 *   __imeProbe.start()          // begin capture
 *   ... focus a textarea, type Chinese with the real Windows IME, twice ...
 *   __imeProbe.dump()           // copy the printed JSON into evidence/
 *   __imeProbe.stop()           // remove listeners (optional)
 *
 * Recommended identical test text for every attempt/browser: 测试中文输入法
 *
 * Composition/input events are `composed`, so a document-level capture listener
 * also sees textareas inside the dev annotator's open shadow root. `composedPath()[0]`
 * preserves the real element even though `event.target` is retargeted to the host.
 *
 * The dump contains the text you typed; treat it as user data.
 */
(() => {
  'use strict';

  const MAX_EVENTS = 500;
  const RECOMMENDED_TEXT = '测试中文输入法';
  const WATCHED = [
    'compositionstart', 'compositionupdate', 'compositionend',
    'beforeinput', 'input', 'keydown',
    'focusin', 'focusout',
  ];
  const immersive = new WeakMap();
  let nextNodeId = 1;
  let events = [];
  let listeners = [];
  let startedAt = 0;
  let observer = null;

  const nodeId = (node) => {
    if (!node || typeof node !== 'object') return null;
    if (!immersive.has(node)) immersive.set(node, nextNodeId++);
    return immersive.get(node);
  };

  const label = (node) => {
    if (!(node instanceof Element)) return null;
    const testid = node.getAttribute?.('data-testid');
    const field = node.getAttribute?.('data-field');
    const id = node.id ? `#${node.id}` : '';
    const cls = node.classList?.length ? `.${[...node.classList].join('.')}` : '';
    return testid ? `[data-testid="${testid}"]`
      : field ? `[data-field="${field}"]`
        : `${node.tagName.toLowerCase()}${id}${cls}`;
  };

  const describeTarget = (event) => {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    const actual = path[0] ?? event.target;
    const shadowHost = path.find((node) => node instanceof Element && node.shadowRoot) ?? null;
    const hostPart = shadowHost ? `${label(shadowHost)} >>> ` : '';
    const value = actual instanceof HTMLTextAreaElement || actual instanceof HTMLInputElement
      ? String(actual.value ?? '') : null;
    return {
      nodeId: nodeId(actual),
      selector: `${hostPart}${label(actual) ?? 'unknown'}`,
      valueLength: value === null ? null : value.length,
      valueTail: value === null ? null : value.slice(-60),
      activeElement: label(document.activeElement),
    };
  };

  const record = (event) => {
    const base = {
      tMs: Math.round(performance.now() - startedAt),
      type: event.type,
      isComposing: typeof event.isComposing === 'boolean' ? event.isComposing : null,
      ...describeTarget(event),
    };
    if (event.type === 'compositionstart' || event.type === 'compositionupdate' || event.type === 'compositionend') {
      base.data = event.data ?? null;
    }
    if (event.type === 'beforeinput' || event.type === 'input') {
      base.inputType = event.inputType ?? null;
      base.data = event.data ?? null;
      base.cancelable = event.cancelable;
      base.defaultPrevented = event.defaultPrevented;
    }
    if (event.type === 'keydown') {
      base.key = event.key;
      base.code = event.code;
      base.ctrlKey = event.ctrlKey;
      base.metaKey = event.metaKey;
      base.altKey = event.altKey;
      base.shiftKey = event.shiftKey;
    }
    if (events.length >= MAX_EVENTS) events.shift();
    events.push(base);
  };

  const start = () => {
    if (listeners.length > 0) return 'already started';
    events = [];
    nextNodeId = 1;
    startedAt = performance.now();
    for (const type of WATCHED) {
      const handler = (event) => record(event);
      document.addEventListener(type, handler, true);
      listeners.push([type, handler]);
    }
    // Detect node replacement (e.g. innerHTML re-render during composition).
    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.removedNodes) {
          if (!(node instanceof HTMLTextAreaElement)) continue;
          if (events.length >= MAX_EVENTS) events.shift();
          events.push({
            tMs: Math.round(performance.now() - startedAt),
            type: 'dom-removed-textarea',
            nodeId: nodeId(node),
            selector: label(node),
            valueLength: String(node.value ?? '').length,
            isComposing: null,
          });
        }
      }
    });
    observer.observe(document.body ?? document.documentElement, { childList: true, subtree: true });
    return `started; test text: ${RECOMMENDED_TEXT}`;
  };

  const stop = () => {
    for (const [type, handler] of listeners) document.removeEventListener(type, handler, true);
    listeners = [];
    observer?.disconnect();
    observer = null;
    return 'stopped; records retained in memory';
  };

  const clear = () => { events = []; return 'cleared'; };

  const dump = () => {
    const payload = {
      schema: 'chorus/desktop-ime-probe/v1',
      task: 'T-0003',
      collectedAt: new Date().toISOString(),
      recommendedText: RECOMMENDED_TEXT,
      location: location.href,
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      hardwareConcurrency: navigator.hardwareConcurrency,
      started: listeners.length > 0,
      eventCount: events.length,
      truncated: events.length >= MAX_EVENTS,
      events,
    };
    const text = JSON.stringify(payload, null, 2);
    console.log(text);
    return text;
  };

  globalThis.__imeProbe = { start, stop, clear, dump, recommendedText: RECOMMENDED_TEXT };
  console.info('[ime-probe] inert; call __imeProbe.start() to capture, __imeProbe.dump() to export. NOT shipped code.');
})();
