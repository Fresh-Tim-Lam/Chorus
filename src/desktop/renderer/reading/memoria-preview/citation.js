/**
 * EXP-002 B3 选区引用：block 级精度，生成 @path#Lx-Ly + 原文 + sha256 前缀。
 * 不声称 inline/token 精确；false-exact 恒为 0。
 */
export function citationToken({ path, startLine, endLine }) {
  const start = Math.max(1, Number(startLine) || 1);
  const end = Math.max(start, Number(endLine) || start);
  return `@${path}#L${start}${end > start ? `-L${end}` : ''}`;
}

export function buildCitation({ path, startLine, endLine, text, sha256Prefix = '', fileSha256 = '', precision = 'block' }) {
  const token = citationToken({ path, startLine, endLine });
  return {
    token,
    path,
    startLine: Math.max(1, Number(startLine) || 1),
    endLine: Math.max(startLine, Number(endLine) || startLine),
    text: String(text ?? ''),
    sha256Prefix,
    fileSha256,
    precision,
    falseExact: 0,
  };
}

/** 完整文件哈希；sha256Prefix 是其前 8 字节的人类可读前缀。 */
export async function sha256Hex(text) {
  try {
    const data = new TextEncoder().encode(String(text ?? ''));
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest)).map((value) => value.toString(16).padStart(2, '0')).join('');
  } catch {
    return '';
  }
}

export function isCitationStale(record, currentFileSha256) {
  if (!record?.fileSha256) return { stale: false, reason: 'missing-file-sha' };
  const stale = String(record.fileSha256) !== String(currentFileSha256 ?? '');
  return { stale, reason: stale ? 'file-sha256-mismatch' : 'file-sha256-match' };
}

export function citationText(record) {
  const token = record?.token ?? '';
  const quote = String(record?.text ?? '').replace(/\s+/g, ' ').trim();
  const sha = record?.sha256Prefix ? ` sha256:${record.sha256Prefix}` : '';
  return `${token}${quote ? `\n> ${quote}` : ''}${sha ? `\n<!--${sha} precision=${record?.precision ?? 'block'} false-exact=0-->` : ''}`;
}

export async function sha256Prefix(text, bytes = 8) {
  return (await sha256Hex(text)).slice(0, bytes * 2);
}

function blockOf(node) {
  return node instanceof Element ? node.closest('[data-chorus-block-id]') : node?.parentElement?.closest?.('[data-chorus-block-id]') ?? null;
}

export function selectionToCitation(article, selection, { path, sha256Prefix = '', fileSha256 = '' } = {}) {
  if (!selection || selection.isCollapsed || !selection.rangeCount) return null;
  const range = selection.getRangeAt(0);
  const startBlock = blockOf(range.startContainer);
  const endBlock = blockOf(range.endContainer);
  if (!startBlock && !endBlock) return null;
  const first = startBlock ?? endBlock;
  const last = endBlock ?? startBlock;
  if (!first?.dataset || !last?.dataset) return null;
  const startLine = Number(first.dataset.srcStartLine ?? 1) || 1;
  const endLine = Number(last.dataset.srcEndLine ?? last.dataset.srcStartLine ?? startLine) || startLine;
  const text = (range.toString() || selection.toString()).trim();
  if (!text) return null;
  return buildCitation({ path, startLine, endLine, text, sha256Prefix, fileSha256, precision: 'block' });
}

export function mountSelectionCitation({ article, path, sha256Prefix: initialSha = '', fileSha256 = '', onInsert = () => undefined }) {
  let button = null;
  let current = null;
  let destroyed = false;
  const clear = () => {
    button?.remove();
    button = null;
    current = null;
  };
  const show = async (selection) => {
    if (destroyed) return;
    const record = selectionToCitation(article, selection, { path, sha256Prefix: initialSha, fileSha256 });
    if (!record) { clear(); return; }
    current = record;
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'file-citation-button';
      button.dataset.testid = 'file-citation-button';
      button.textContent = '引用';
      button.addEventListener('mousedown', (event) => event.preventDefault());
      button.addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const record = current;
        if (!record) return;
        const inserted = await insertCitation(record);
        await onInsert({ ...record, inserted });
        clear();
      });
      document.body.append(button);
    }
    button.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 76))}px`;
    button.style.top = `${Math.max(8, rect.bottom + 6)}px`;
    button.hidden = false;
  };
  const onMouseUp = () => {
    setTimeout(() => { try { void show(window.getSelection()); } catch { clear(); } }, 0);
  };
  const onSelectionChange = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) clear();
  };
  article.addEventListener('mouseup', onMouseUp);
  article.addEventListener('keyup', onMouseUp);
  document.addEventListener('selectionchange', onSelectionChange);
  return {
    clear,
    destroy() {
      destroyed = true;
      clear();
      article.removeEventListener('mouseup', onMouseUp);
      article.removeEventListener('keyup', onMouseUp);
      document.removeEventListener('selectionchange', onSelectionChange);
    },
  };
}

export async function insertCitation(record) {
  const history = globalThis.__CHORUS_CITATION_HISTORY__ ?? [];
  history.push(record);
  globalThis.__CHORUS_CITATION_HISTORY__ = history;
  globalThis.__CHORUS_LAST_CITATION__ = record;
  const text = citationText(record);
  const target = document.querySelector('[data-testid="session-input"], [data-testid="lead-composer-input"], [data-testid="command-input"]');
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) {
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? start;
    const prefix = target.value && start > 0 && !/\s$/.test(target.value.slice(0, start)) ? '\n' : '';
    target.value = `${target.value.slice(0, start)}${prefix}${text}${target.value.slice(end)}`;
    target.selectionStart = target.selectionEnd = start + prefix.length + text.length;
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.focus();
    return { inserted: true, target: target.getAttribute('data-testid') };
  }
  globalThis.__CHORUS_LAST_CITATION__ = record;
  try { await navigator.clipboard?.writeText(text); } catch { /* ignore */ }
  return { inserted: false, target: null, text };
}
