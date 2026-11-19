/**
 * 文档预览面板（S3-3e）：本地 Markdown 文件/粘贴文本 → `/document/index.js` 编译 →
 * 安全 HTML + 每块源码行范围。视觉遵循 task-60 规范的最小 token 用法，不接管全局布局。
 *
 * 浏览器侧只使用已构建的浏览器 ESM（dev-server `/document/*.js` 只读路由），
 * 不 import src/*.ts，也不绕过安全渲染。
 */
import { escapeHtml } from './render-utils.js';

const DOCUMENT_MODULE_URL = '/document/index.js';
const TYPE_LABELS = {
  heading: '标题',
  paragraph: '段落',
  codeBlock: '代码块',
  blockquote: '引用',
  list: '列表',
  thematicBreak: '分隔线',
};

const SAMPLE_MARKDOWN = `# Chorus 文档预览

这是 **MVP Markdown 预览**，支持*强调*、\`行内代码\` 与 [链接](docs/example.md)。

## 源码范围

每个块都能映射到源码行：

\`\`\`ts
export const capability = 'document';
\`\`\`

> 引用块也带 range。

- 列表项一
- 列表项二

---
`;

function panelHtml() {
  return `<section class="panel document-preview" data-document-preview data-testid="document-preview">
    <header class="document-preview-head">
      <div>
        <h2 class="panel-title">文档预览</h2>
        <p class="muted">Markdown 子集 · 安全 HTML · 每块源码行范围（MVP；视觉由设计组后续统一）</p>
      </div>
      <span class="badge" data-doc-status data-tone="neutral">等待输入</span>
    </header>
    <div class="document-preview-grid">
      <div class="document-preview-source">
        <label class="field"><span>选择本地 Markdown 文件</span><input type="file" accept=".md,.markdown,text/markdown,text/plain" data-doc-file /></label>
        <label class="field"><span>或粘贴 Markdown</span><textarea data-doc-input rows="12" spellcheck="false" placeholder="在这里粘贴 Markdown…"></textarea></label>
        <div class="document-preview-actions">
          <button class="btn btn-primary" type="button" data-doc-compile>编译并预览</button>
          <button class="btn" type="button" data-doc-sample>加载示例</button>
          <button class="btn" type="button" data-doc-clear>清空</button>
        </div>
        <div class="document-preview-meta muted" data-doc-meta></div>
        <ol class="document-preview-ranges" data-doc-ranges></ol>
      </div>
      <div class="document-preview-output">
        <div class="state state-loading" data-doc-state>选择文件或粘贴 Markdown 后编译。</div>
        <div class="document-preview-content" data-doc-content></div>
      </div>
    </div>
  </section>`;
}

function setStatus(panel, text, tone) {
  const node = panel.querySelector('[data-doc-status]');
  if (!node) return;
  node.textContent = text;
  node.dataset.tone = tone;
}

function setState(panel, html) {
  const node = panel.querySelector('[data-doc-state]');
  if (node) node.innerHTML = html;
}

function clearOutput(panel) {
  const content = panel.querySelector('[data-doc-content]');
  const ranges = panel.querySelector('[data-doc-ranges]');
  const meta = panel.querySelector('[data-doc-meta]');
  if (content) content.innerHTML = '';
  if (ranges) ranges.innerHTML = '';
  if (meta) meta.textContent = '';
}

function rangeLabel(entry) {
  return `行 ${entry.range.startLine}–${entry.range.endLine}`;
}

function renderRanges(panel, entries) {
  const list = panel.querySelector('[data-doc-ranges]');
  if (!list) return;
  if (entries.length === 0) {
    list.innerHTML = '<li class="muted">没有可映射的块。</li>';
    return;
  }
  list.innerHTML = entries
    .map((entry) => {
      const snippet = entry.text.replace(/\s+/g, ' ').trim().slice(0, 48);
      return `<li><button class="document-range" type="button" data-doc-block-id="${escapeHtml(entry.blockId)}" data-src-start="${entry.range.startLine}" data-src-end="${entry.range.endLine}">
        <span class="command-id">${escapeHtml(entry.blockId)}</span>
        <span>${escapeHtml(TYPE_LABELS[entry.type] ?? entry.type)} · ${rangeLabel(entry)}</span>
        <span class="muted">${escapeHtml(snippet)}</span>
      </button></li>`;
    })
    .join('');
}

async function compileAndRender(panel, source, filename) {
  if (source.trim() === '') {
    clearOutput(panel);
    setState(panel, '<strong>空文档</strong><p>没有可预览内容。</p>');
    setStatus(panel, '空文档', 'neutral');
    return;
  }
  setStatus(panel, '编译中…', 'pending');
  setState(panel, '<strong>正在编译…</strong>');
  try {
    const module = await import(DOCUMENT_MODULE_URL);
    const compiled = module.compileDocument(source, { format: 'markdown' });
    const content = panel.querySelector('[data-doc-content]');
    if (content) content.innerHTML = compiled.html || '';
    setState(panel, compiled.html === '' ? '<strong>空文档</strong><p>没有可预览内容。</p>' : '');
    renderRanges(panel, compiled.sourceMap.blocks);
    const meta = panel.querySelector('[data-doc-meta]');
    if (meta) meta.textContent = `${filename || '粘贴内容'} · ${compiled.stats.lines} 行 · ${compiled.stats.blocks} 个顶层块 · ${compiled.stats.bytes} bytes`;
    setStatus(panel, `已编译 · ${compiled.sourceMap.blocks.length} 块`, 'ok');
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? `[${String(error.code)}] ` : '';
    const message = error instanceof Error ? error.message : String(error);
    clearOutput(panel);
    setState(panel, `<div class="state state-error" data-testid="document-preview-error"><strong>编译失败</strong><p>${escapeHtml(code + message)}</p></div>`);
    setStatus(panel, '编译失败', 'bad');
  }
}

function readFile(panel, file) {
  if (!file) return;
  setStatus(panel, '读取文件…', 'pending');
  file
    .text()
    .then((text) => {
      const field = panel.querySelector('[data-doc-input]');
      if (field) field.value = text;
      return compileAndRender(panel, text, file.name);
    })
    .catch((error) => {
      setStatus(panel, '读取失败', 'bad');
      setState(panel, `<div class="state state-error"><strong>读取失败</strong><p>${escapeHtml(error instanceof Error ? error.message : String(error))}</p></div>`);
    });
}

/** 在 Workspace screen root 末尾挂载；重复调用不会重复插入。 */
export function mountDocumentPreview(root) {
  if (!root || root.querySelector('[data-document-preview]')) return;
  root.insertAdjacentHTML('beforeend', panelHtml());
  const panel = root.querySelector('[data-document-preview]');
  if (!panel) return;
  panel.querySelector('[data-doc-compile]')?.addEventListener('click', () => {
    const input = panel.querySelector('[data-doc-input]');
    void compileAndRender(panel, input?.value ?? '', '粘贴内容');
  });
  panel.querySelector('[data-doc-sample]')?.addEventListener('click', () => {
    const input = panel.querySelector('[data-doc-input]');
    if (input) input.value = SAMPLE_MARKDOWN;
    void compileAndRender(panel, SAMPLE_MARKDOWN, '示例.md');
  });
  panel.querySelector('[data-doc-clear]')?.addEventListener('click', () => {
    const input = panel.querySelector('[data-doc-input]');
    if (input) input.value = '';
    clearOutput(panel);
    setState(panel, '选择文件或粘贴 Markdown 后编译。');
    setStatus(panel, '等待输入', 'neutral');
  });
  panel.querySelector('[data-doc-file]')?.addEventListener('change', (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.files?.[0]) readFile(panel, target.files[0]);
  });
  panel.querySelector('[data-doc-ranges]')?.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest('[data-doc-block-id]');
    if (!button) return;
    const blockId = button.getAttribute('data-doc-block-id') ?? '';
    const block = panel.querySelector(`[data-block-id="${CSS.escape(blockId)}"]`);
    if (block) {
      block.classList.add('is-source-active');
      block.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    setStatus(panel, `已定位 ${blockId} · 行 ${button.getAttribute('data-src-start')}–${button.getAttribute('data-src-end')}`, 'ok');
  });
}

export { SAMPLE_MARKDOWN, DOCUMENT_MODULE_URL };
