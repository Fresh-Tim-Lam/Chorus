/**
 * EXP-002 v0.7 C0-math 实验臂：S1a 阅读 + 与 C1 同版本/同配置 MathJax + v0.7 公式方言。
 * 仅当实验 profile 显式开启（localStorage.chorus.reading.mathBaseline=s1a-math 或全局同值）才增强；
 * 默认关；不加载 vendor preview renderer/bridge，不改 S1a 默认阅读路径。
 */
import { loadMathJax } from './memoria-preview/loader.js';

const FLAG_KEY = 'chorus.reading.mathBaseline';
const DIALECT_VERSION = 'v0.7';
const seen = new WeakSet();

function enabled() {
  return globalThis.__CHORUS_MATH_BASELINE__ === 's1a-math' || globalThis.localStorage?.getItem(FLAG_KEY) === 's1a-math';
}

function escaped(text, index) {
  let count = 0;
  for (let cursor = index - 1; cursor >= 0 && text[cursor] === '\\'; cursor -= 1) count += 1;
  return count % 2 === 1;
}

/** 与 math-protect 同一方言：code span 整体是 $...$/$$...$$ 才转。 */
function codeSpanMath(inner) {
  const text = String(inner ?? '').trim();
  const doubled = text.startsWith('$$');
  if (!text || (!doubled && !text.startsWith('$'))) return null;
  const token = doubled ? '$$' : '$';
  if (!text.endsWith(token) || text.length <= token.length * 2) return null;
  const body = text.slice(token.length, -token.length);
  for (let index = 0; index < body.length; index += 1) {
    if (body[index] === '$' && !escaped(body, index)) return null;
  }
  return { doubled, body };
}

function rewriteCodeMath(article) {
  let count = 0;
  for (const code of article.querySelectorAll('code')) {
    if (code.closest('pre')) continue;
    const math = codeSpanMath(code.textContent ?? '');
    if (!math) continue;
    const span = document.createElement('span');
    span.className = `math ${math.doubled ? 'math-display' : 'math-inline'}`;
    span.dataset.mathKind = math.doubled ? 'block' : 'inline';
    span.textContent = math.doubled ? `\\[${math.body}\\]` : `\\(${math.body}\\)`;
    code.replaceWith(span);
    count += 1;
  }
  return count;
}

async function enhance(article, content) {
  if (!article || seen.has(content)) return;
  seen.add(content);
  content.dataset.mathBaseline = 's1a-math';
  content.dataset.mathDialect = DIALECT_VERSION;
  content.dataset.mathCodeSpans = String(rewriteCodeMath(article));
  try {
    const mathjax = await loadMathJax();
    if (mathjax.typesetPromise) {
      const timeout = new Promise((resolve) => setTimeout(() => resolve('timeout'), 8000));
      const result = await Promise.race([mathjax.typesetPromise([article]), timeout]);
      if (result === 'timeout') content.dataset.mathBaselineError = 'typeset-timeout';
    }
    const meta = globalThis.__CHORUS_MATHJAX_META__ ?? { version: String(mathjax.version ?? '3.2.2'), configSha: '', dialectVersion: DIALECT_VERSION };
    content.dataset.mathJaxVersion = meta.version;
    content.dataset.mathJaxConfigSha = meta.configSha;
    content.dataset.mathDialect = meta.dialectVersion ?? DIALECT_VERSION;
    content.dataset.mathBaselineReady = 'true';
    article.dataset.mathBaselineReady = 'true';
  } catch (error) {
    content.dataset.mathBaselineError = String(error);
  }
}

function scan() {
  if (!enabled()) return;
  for (const content of document.querySelectorAll('[data-testid="file-content"]')) {
    if (seen.has(content) || content.dataset.rendered !== 'markdown' || content.dataset.previewEngine !== 's1a') continue;
    enhance(content.querySelector('[data-testid="file-markdown"]'), content);
  }
}

const observer = new MutationObserver(scan);
observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-rendered', 'data-preview-engine'] });
scan();
