/**
 * Memoria vendor B2 — 代码块基础高亮
 * 上游：Memoria `src/memoria/ui/static/app/js/code-highlight.js`
 * commit：bcb5df957e6ca63ad938e12de4647d165dc12680
 * 原文件行数：约 260；本模块只保留零依赖 token 化的最小骨架
 * 许可：AGPL-3.0（LICENSE-MEMORIA-AGPL.txt）
 * 修改：TS 化；去掉 Memoria 全局对象/全部语言，只保留 js/py/cpp/bash 的关键字与字符串/注释着色。
 */
const KEYWORDS: Record<string, readonly string[]> = {
  js: ['const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'async', 'await', 'class', 'new', 'import', 'export', 'from', 'true', 'false', 'null', 'undefined'],
  python: ['def', 'return', 'if', 'else', 'elif', 'for', 'while', 'class', 'import', 'from', 'True', 'False', 'None', 'async', 'await'],
  cpp: ['int', 'char', 'float', 'double', 'void', 'return', 'if', 'else', 'for', 'while', 'class', 'struct', 'const', 'static', 'true', 'false', 'nullptr'],
  bash: ['if', 'then', 'else', 'fi', 'for', 'do', 'done', 'case', 'esac', 'function', 'export', 'local'],
};

export function normalizeLanguage(lang: string): string {
  const value = String(lang ?? '').toLowerCase();
  if (/^(js|javascript|jsx|ts|typescript|tsx|json)$/.test(value)) return 'js';
  if (/^(py|python|python3)$/.test(value)) return 'python';
  if (/^(c|cpp|cxx|cc|h|hpp)$/.test(value)) return 'cpp';
  if (/^(sh|bash|zsh|shell)$/.test(value)) return 'bash';
  return '';
}

export function highlightCode(code: string, lang: string): string {
  const language = normalizeLanguage(lang);
  if (!language) return escapeHtml(code);
  const keywords = new Set(KEYWORDS[language] ?? []);
  let out = '';
  let i = 0;
  while (i < code.length) {
    const ch = code[i]!;
    const rest = code.slice(i);
    if (ch === '"' || ch === "'" || ch === '`') {
      let j = i + 1;
      while (j < code.length && code[j] !== ch) j += 1;
      out += `<span class="tk-str">${escapeHtml(code.slice(i, Math.min(j + 1, code.length)))}</span>`;
      i = Math.min(j + 1, code.length);
      continue;
    }
    if (rest.startsWith('//') || (language === 'python' && ch === '#')) {
      const end = code.indexOf('\n', i);
      const stop = end < 0 ? code.length : end;
      out += `<span class="tk-com">${escapeHtml(code.slice(i, stop))}</span>`;
      i = stop;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < code.length && /[A-Za-z0-9_]/.test(code[j]!)) j += 1;
      const word = code.slice(i, j);
      out += keywords.has(word) ? `<span class="tk-kw">${escapeHtml(word)}</span>` : escapeHtml(word);
      i = j;
      continue;
    }
    out += escapeHtml(ch);
    i += 1;
  }
  return out;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
