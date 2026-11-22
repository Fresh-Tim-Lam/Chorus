/**
 * EXP-002 B2 按需加载器：marked + vendor ESM + MathJax/Mermaid 只在富渲染时按需加载。
 * 只允许本地白名单脚本 + 动态 import；不用内联脚本/eval；不新增 CSP unsafe-inline。
 */
const MARKED_URL = '/assets/reading/vendor/marked.min.js';
const VENDOR_ENGINE_URL = '/document/vendor/memoria-preview/index.js';
const MATHJAX_URL = '/assets/reading/vendor/mathjax/es5/tex-svg.js';
const MERMAID_URL = '/assets/reading/vendor/mermaid.min.js';
const B2_INDEX_URL = '/document/vendor/memoria-preview/b2/index.js';
const ALLOWED_PREFIXES = ['/assets/reading/', '/document/vendor/memoria-preview/'];
const LOAD_TIMEOUT_MS = 10000;
let markedPromise = null;
let enginePromise = null;
let b2Promise = null;
let mathJaxPromise = null;
let mermaidPromise = null;

export function isAllowedReadingAsset(url) {
  if (typeof url !== 'string' || !url.startsWith('/') || url.startsWith('//')) return false;
  return ALLOWED_PREFIXES.some((prefix) => url.startsWith(prefix));
}

function hashText(value) {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) hash = ((hash << 5) + hash + value.charCodeAt(index)) >>> 0;
  return hash.toString(36);
}

function loadScript(url, doc = document) {
  if (!isAllowedReadingAsset(url)) return Promise.reject(new Error(`reading asset not allowed: ${url}`));
  const existing = doc.querySelector(`script[data-reading-asset="${url}"]`);
  if (existing) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = doc.createElement('script');
    script.src = url;
    script.async = true;
    script.dataset.readingAsset = url;
    const timer = setTimeout(() => {
      script.remove();
      reject(new Error(`reading asset timeout: ${url}`));
    }, LOAD_TIMEOUT_MS);
    script.addEventListener('load', () => { clearTimeout(timer); resolve(); }, { once: true });
    script.addEventListener('error', () => { clearTimeout(timer); reject(new Error(`reading asset failed: ${url}`)); }, { once: true });
    doc.head.append(script);
  });
}

export async function loadMarked() {
  if (!markedPromise) {
    markedPromise = loadScript(MARKED_URL).then(() => {
      const marked = globalThis.marked;
      if (!marked || typeof marked.parse !== 'function' || typeof marked.Renderer !== 'function') {
        throw new Error('marked unavailable after load');
      }
      return marked;
    }).catch((error) => { markedPromise = null; throw error; });
  }
  return markedPromise;
}

export async function loadVendorEngine() {
  if (!enginePromise) {
    enginePromise = import(VENDOR_ENGINE_URL).then((mod) => {
      if (typeof mod.renderMemoriaPreview !== 'function') throw new Error('vendor preview entry missing');
      return mod;
    }).catch((error) => { enginePromise = null; throw error; });
  }
  return enginePromise;
}

export async function loadB2Modules() {
  if (!b2Promise) {
    b2Promise = import(B2_INDEX_URL).catch((error) => { b2Promise = null; throw error; });
  }
  return b2Promise;
}

export async function loadMathJax() {
  if (!mathJaxPromise) {
    mathJaxPromise = (async () => {
      const b2 = await loadB2Modules();
      b2.installMathJaxConfig(globalThis);
      await loadScript(MATHJAX_URL);
      const mathjax = globalThis.MathJax;
      if (!mathjax) throw new Error('MathJax unavailable after load');
      if (mathjax.startup?.promise) await mathjax.startup.promise;
      globalThis.__CHORUS_MATHJAX_META__ = { version: String(mathjax.version ?? '3.2.2'), configSha: hashText(JSON.stringify(b2.mathjaxConfig())), dialectVersion: 'v0.7' };
      return mathjax;
    })().catch((error) => { mathJaxPromise = null; throw error; });
  }
  return mathJaxPromise;
}

function readThemeVars() {
  const style = typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement) : null;
  const read = (name, fallback) => style?.getPropertyValue(name).trim() || fallback;
  return {
    background: read('--color-bg-deep', '#1e1e1e'),
    panel: read('--color-bg-raised', '#333333'),
    panel2: read('--color-bg-panel', '#252526'),
    nodeBorder: read('--color-border', '#4c4c4c'),
    nodeText: read('--color-text-primary', '#cccccc'),
    line: read('--color-text-tertiary', '#9a9a9a'),
    clusterBorder: read('--color-border', '#3c3c3c'),
    dark: true,
  };
}

export async function loadMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = loadScript(MERMAID_URL).then(async () => {
      const mermaid = globalThis.mermaid;
      if (!mermaid) throw new Error('Mermaid unavailable after load');
      const b2 = await loadB2Modules();
      b2.initMermaid(mermaid, readThemeVars());
      return mermaid;
    }).catch((error) => { mermaidPromise = null; throw error; });
  }
  return mermaidPromise;
}

/** B2 后处理：MathJax 排版、Mermaid 渲染、代码高亮；失败不阻塞正文。 */
export async function enhanceVendorPreview(article) {
  const result = { math: 0, mermaid: { rendered: 0, failed: 0, errors: [] }, highlight: 0, errors: [] };
  const html = article?.innerHTML ?? '';
  const b2 = await loadB2Modules();
  if (b2.hasMathMarkup(html)) {
    try {
      const mathjax = await loadMathJax();
      result.math = await b2.typesetMath(article, mathjax);
      mathjax.typesetClear?.([article]);
      for (const assistive of article?.querySelectorAll?.('mjx-assistive-mml') ?? []) assistive.remove();
    } catch (error) { result.errors.push(`math:${String(error)}`); }
  }
  if (article?.querySelector?.('pre.mermaid')) {
    try {
      const mermaid = await loadMermaid();
      result.mermaid = await b2.renderMermaidBlocks(article, mermaid);
    } catch (error) { result.errors.push(`mermaid:${String(error)}`); }
  }
  try {
    for (const code of article?.querySelectorAll?.('pre.md-code > code') ?? []) {
      const language = /language-([a-z0-9_+-]+)/i.exec(code.className)?.[1] ?? '';
      const text = code.textContent ?? '';
      const highlighted = b2.highlightCode(text, language);
      if (highlighted !== text) { code.innerHTML = highlighted; result.highlight += 1; }
    }
  } catch (error) { result.errors.push(`highlight:${String(error)}`); }
  return result;
}

/** FilePage 唯一入口：按需加载 marked + vendor 模块，返回 B1/B2 预览结果。 */
export async function renderMemoriaVendorPreview(input) {
  const [marked, engine] = await Promise.all([loadMarked(), loadVendorEngine()]);
  return engine.renderMemoriaPreview({ ...input, marked });
}
