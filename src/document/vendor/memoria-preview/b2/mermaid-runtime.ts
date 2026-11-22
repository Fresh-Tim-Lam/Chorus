/**
 * Memoria vendor B2 — Mermaid 运行时
 * 上游：Memoria markdown-preview.js 的 initMermaid/renderMermaidBlocks/错误处理
 * commit：bcb5df957e6ca63ad938e12de4647d165dc12680；原 sha256 见 UPSTREAM.md
 * 原行范围：185-275
 * 许可：AGPL-3.0（LICENSE-MEMORIA-AGPL.txt）；Mermaid 本体 MIT
 * 修改：TS 化；删除 Memoria 行号回写/视图缩放/缓存（B3）；增加统一错误降级。
 */
import { mermaidThemeOptions, type MermaidThemeVars } from './mermaid-theme.js';

export interface MermaidLike {
  initialize?: (options: Record<string, unknown>) => void;
  render?: (id: string, text: string) => Promise<{ svg?: string }>;
}
export interface MermaidRenderResult {
  rendered: number;
  failed: number;
  errors: string[];
}

const SUBSCRIPT: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ', L: 'ₗ',
};
const SUPERSCRIPT: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', i: 'ⁱ', n: 'ⁿ', T: 'ᵀ', L: 'ᴸ',
};
const MATH_SCRIPT_RE = /(?:\^\{([^{}]+)\}|\^([A-Za-z0-9+-]{1,4})|_\{([^{}]+)\}|_([A-Za-z0-9+-]{1,4}))/g;

function scriptText(value: string, isSuper: boolean): string | null {
  const map = isSuper ? SUPERSCRIPT : SUBSCRIPT;
  let out = '';
  for (const char of value) {
    if (char === ',' || char === '.') { out += char; continue; }
    const mapped = map[char];
    if (!mapped) return null;
    out += mapped;
  }
  return out || null;
}

/** Mermaid 无 MathJax：把标签里的简单 TeX 上下标转成 Unicode，避免 a_{i-1} 原样显示。 */
export function normalizeMermaidMath(source: string): string {
  return String(source ?? '').replace(MATH_SCRIPT_RE, (match: string, supBrace?: string, supPlain?: string, subBrace?: string, subPlain?: string) => {
    const isSuper = supBrace !== undefined || supPlain !== undefined;
    const value = supBrace ?? supPlain ?? subBrace ?? subPlain ?? '';
    return scriptText(value, isSuper) ?? match;
  });
}

/** 初始化 Mermaid（只做一次由调用方控制）；返回是否成功。 */
export function initMermaid(mermaid: MermaidLike, vars: MermaidThemeVars = {}): boolean {
  if (typeof mermaid.initialize !== 'function') return false;
  mermaid.initialize(mermaidThemeOptions(vars));
  return true;
}

/** 把容器内 pre.mermaid 逐块渲染为 SVG；失败保持源码并标 data-mermaid-error。 */
export async function renderMermaidBlocks(container: unknown, mermaid: MermaidLike): Promise<MermaidRenderResult> {
  const root = container as {
    querySelectorAll?: (selector: string) => ArrayLike<unknown>;
    ownerDocument?: { createElement?: (tag: string) => { className: string; innerHTML: string } };
  };
  const nodes = Array.from(root.querySelectorAll?.('pre.mermaid') ?? []);
  let rendered = 0;
  let failed = 0;
  const errors: string[] = [];
  if (typeof mermaid.render !== 'function') return { rendered, failed: nodes.length, errors: ['mermaid.render unavailable'] };
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index] as { textContent?: string | null; setAttribute?: (name: string, value: string) => void; outerHTML?: string; classList?: { add: (name: string) => void }; parentElement?: { replaceChild?: (next: unknown, old: unknown) => void } };
    const source = node.textContent ?? '';
    try {
      const result = await mermaid.render(`chorus-mermaid-${Date.now()}-${index}`, normalizeMermaidMath(source));
      if (result.svg) {
        const holder = root.ownerDocument?.createElement?.('div');
        if (holder) {
          holder.className = 'mermaid-rendered';
          holder.innerHTML = result.svg;
          node.parentElement?.replaceChild?.(holder, node);
        } else if (node.outerHTML) {
          node.outerHTML = `<div class="mermaid-rendered">${result.svg}</div>`;
        }
        rendered += 1;
      } else throw new Error('empty svg');
    } catch (error) {
      failed += 1;
      const message = error instanceof Error ? error.message : String(error);
      errors.push(message);
      node.setAttribute?.('data-mermaid-error', message.slice(0, 200));
      node.classList?.add('mermaid-error');
    }
  }
  return { rendered, failed, errors };
}
