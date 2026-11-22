/**
 * Memoria vendor B2 — MathJax 3 运行时/配置
 * 上游：Memoria `src/memoria/ui/static/app/index.html` 的 window.MathJax 配置
 * commit：bcb5df957e6ca63ad938e12de4647d165dc12680；许可 Apache-2.0（vendor/mathjax）
 * 修改：TS 化；拆出配置/安装/typeset；不自动加载脚本（由 renderer loader 按需加载）。
 * 许可：AGPL-3.0（Memoria 上游来源）；MathJax 本体 Apache-2.0（vendor/mathjax）
 */
export interface MathJaxLike {
  startup?: { promise?: Promise<unknown> };
  typesetPromise?: (elements: unknown[]) => Promise<unknown>;
  typesetClear?: (elements: unknown[]) => void;
}

/** Memoria v0.4.18 的 MathJax 配置（B2 只保留基础能力，扩展/宏与上游一致）。 */
export function mathjaxConfig(): Record<string, unknown> {
  return {
    tex: {
      packages: { '[+]': ['ams', 'mathtools', 'physics', 'unicode', 'noerrors', 'noundefined'] },
      macros: { boldsymbol: ['\\mathbf{#1}', 1], bm: ['\\mathbf{#1}', 1] },
      inlineMath: [['$', '$'], ['\\(', '\\)']],
      displayMath: [['$$', '$$'], ['\\[', '\\]']],
      processEscapes: true,
      processEnvironments: true,
      processRefs: true,
      tags: 'ams',
    },
    options: {
      skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
      renderActions: { addMenu: [0, '', ''] },
      enableAssistiveMml: false,
    },
    startup: { typeset: false },
    svg: { fontCache: 'local' },
  };
}

export function installMathJaxConfig(target: Record<string, unknown>): void {
  target.MathJax = mathjaxConfig();
}

export function hasMathMarkup(html: string): boolean {
  return /class="math (math-inline|math-display)"/.test(html) || /\\\(|\\\[/.test(html);
}

/** 等待 MathJax startup 并排版容器；返回 mjx-container 数量。 */
export async function typesetMath(container: unknown, mathjax: MathJaxLike): Promise<number> {
  if (mathjax.startup?.promise) await mathjax.startup.promise;
  const elements = [container];
  mathjax.typesetClear?.(elements);
  if (!mathjax.typesetPromise) return 0;
  await mathjax.typesetPromise(elements);
  const root = container as { querySelectorAll?: (selector: string) => ArrayLike<unknown> };
  return root.querySelectorAll?.('mjx-container').length ?? 0;
}
