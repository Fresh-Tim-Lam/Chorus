/**
 * EXP-002 B1 按需加载器：只允许本地白名单脚本 + 动态 import；不用内联脚本/eval。
 * CSP 目标：script-src 'self' 即可覆盖；不新增 unsafe-inline / unsafe-eval。
 */
const MARKED_URL = '/assets/reading/vendor/marked.min.js';
const VENDOR_ENGINE_URL = '/document/vendor/memoria-preview/index.js';
const ALLOWED_PREFIXES = ['/assets/reading/', '/document/vendor/memoria-preview/'];
const LOAD_TIMEOUT_MS = 10000;
let markedPromise = null;
let enginePromise = null;

export function isAllowedReadingAsset(url) {
  if (typeof url !== 'string' || !url.startsWith('/') || url.startsWith('//')) return false;
  return ALLOWED_PREFIXES.some((prefix) => url.startsWith(prefix));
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

/** FilePage 唯一入口：按需加载 marked + vendor 模块，返回 B1 基础预览结果。 */
export async function renderMemoriaVendorPreview(input) {
  const [marked, engine] = await Promise.all([loadMarked(), loadVendorEngine()]);
  return engine.renderMemoriaPreview({ ...input, marked });
}
