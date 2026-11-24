/** D-194：模型结果的共享 Markdown 渲染入口；失败降级纯文本，不伪造内容。 */
const DOCUMENT_MODULE_URL = '/document/index.js';
let documentModule = null;

export async function renderMarkdownInto(element, text) {
  if (!element) return;
  const source = text ?? element.textContent ?? '';
  try {
    documentModule ??= await import(DOCUMENT_MODULE_URL);
    const result = documentModule.compileDocument(source, { sourcePath: 'agent-result.md' });
    element.innerHTML = result?.html || '';
    element.classList.add('is-markdown', 'file-markdown', 'doc-reading');
    element.dataset.rendered = 'markdown';
  } catch {
    element.textContent = source;
    element.classList.remove('is-markdown');
    element.dataset.rendered = 'plain';
  }
}
