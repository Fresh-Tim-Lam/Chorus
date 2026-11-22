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
      const result = await mermaid.render(`chorus-mermaid-${Date.now()}-${index}`, source);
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
