import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { protectMath, restoreMath } from '../../src/document/vendor/memoria-preview/b2/math-protect.js';
import { mathjaxConfig } from '../../src/document/vendor/memoria-preview/b2/mathjax-runtime.js';
import { mermaidThemeOptions } from '../../src/document/vendor/memoria-preview/b2/mermaid-theme.js';
import { normalizeMermaidMath } from '../../src/document/vendor/memoria-preview/b2/mermaid-runtime.js';
import { highlightCode } from '../../src/document/vendor/memoria-preview/b2/highlight.js';
import { normalizeMathMarkdown } from '../../src/document/vendor/memoria-preview/b2/math-normalize.js';
import { cacheKey, clearPreviewCache, getCachedPreview, previewCacheStats, setCachedPreview } from '../../src/desktop/renderer/reading/memoria-preview/cache.js';
import { renderMemoriaPreview } from '../../src/document/vendor/memoria-preview/index.js';
import { renderLanding } from '../../src/daemon/http/landing/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (relative: string): string => readFileSync(path.join(root, relative), 'utf8');

describe('EXP-002 B2 模块拆分/许可', () => {
  it('B2 模块 ≤300 行且保留来源头', () => {
    for (const file of ['math-protect.ts', 'mathjax-runtime.ts', 'mermaid-runtime.ts', 'mermaid-theme.ts', 'highlight.ts', 'math-normalize.ts', 'index.ts']) {
      const source = read(`src/document/vendor/memoria-preview/b2/${file}`);
      expect(source.split('\n').length - 1, file).toBeLessThanOrEqual(300);
      expect(source, file).toContain('Memoria');
      expect(source, file).toContain('AGPL-3.0');
    }
    const readme = read('src/document/vendor/memoria-preview/b2/README.md');
    for (const section of ['职责', '边界', '依赖', '设计取舍', '约束']) expect(readme).toContain(section);
  });

  it('MathJax/Mermaid 资产与许可存在（Apache-2.0/MIT）', () => {
    expect(read('src/desktop/assets/reading/vendor/mathjax/es5/tex-svg.js').length).toBeGreaterThan(1000);
    expect(read('src/desktop/assets/reading/vendor/mermaid.min.js')).toContain('version:"11.16.0"');
    expect(read('src/desktop/assets/reading/vendor/LICENSE-Apache-2.0.txt')).toContain('Apache License');
    expect(read('src/desktop/assets/reading/vendor/LICENSE-Mermaid-MIT.txt')).toContain('MIT License');
    expect(read('src/desktop/assets/reading/NOTICE.md')).toContain('MathJax 3.2.2');
    expect(read('src/desktop/assets/reading/NOTICE.md')).toContain('Mermaid 11.16.0');
  });
});

describe('EXP-002 B2 math 保护/归一化', () => {
  it('保护并恢复块级/行内公式，保留可识别的 TeX', () => {
    const input = [
      '# 标题',
      '',
      '行内 $a^2+b^2=c^2$ 与',
      '',
      '$$',
      'E = mc^2',
      '$$',
      '',
    ].join('\n');
    const protectedDoc = protectMath(input);
    expect(protectedDoc.blocks.length).toBe(2);
    const inlineToken = protectedDoc.markdown.match(/\uE000MI\d+\uE001/)?.[0] ?? '';
    const blockToken = protectedDoc.markdown.match(/MEMORIA_MATH_BLOCK_\d+/)?.[0] ?? '';
    expect(inlineToken).not.toBe('');
    expect(blockToken).not.toBe('');
    const html = restoreMath(`<p>行内 ${inlineToken} 与</p><p>${blockToken}</p>`, protectedDoc.blocks);
    expect(html).toContain('\\(');
    expect(html).toContain('\\[');
    expect(html).toContain('E = mc^2');
    expect(html).toContain('math-inline');
  });

  it('反引号整体包裹的 $...$/$$...$$ 按项目方言转公式，转义与 fence 不处理', () => {
    const source = [
      '行内 code math：`$x^2$` 与 `$$y$$`。',
      '不是整体：`x $z$`；字面美元：`\\$5`；转义优先：`$a\\$b$`。',
      '',
      '```js',
      'const literal = `$not-math$`;',
      '```',
    ].join('\n');
    const protectedDoc = protectMath(source);
    expect(protectedDoc.blocks.length).toBe(3);
    expect(protectedDoc.markdown).toContain('\uE000MI0');
    expect(protectedDoc.markdown).toContain('MEMORIA_MATH_BLOCK_1');
    expect(protectedDoc.markdown).toContain('\uE000MI2');
    expect(protectedDoc.markdown).toContain('`x $z$`');
    expect(protectedDoc.markdown).toContain('`\\$5`');
    expect(protectedDoc.markdown).toContain('`$not-math$`');
    const html = restoreMath(protectedDoc.markdown, protectedDoc.blocks);
    expect(html).toContain('\\(x^2\\)');
    expect(html).toContain('\\[y\\]');
    expect(html).toContain('a\\$b');
    expect(html).toContain('`$not-math$`');
  });

  it('v0.7 方言负例：fence/缩进代码不处理、货币 code 不误转、奇偶反斜杠转义优先', () => {
    const source = [
      '```md',
      '`$fenced$` 与 $bare$',
      '```',
      '',
      '    `$indented$` 与 $bare-indented$',
      '',
      '`price $5.00` 与 `$5` 与 `\\$5`',
      '正常裸公式 $x$。',
      '单个反斜杠 \\$y$。',
      '两个反斜杠 \\\\$z$。',
    ].join('\n');
    const protectedDoc = protectMath(source);
    expect(protectedDoc.markdown).toContain('`$fenced$`');
    expect(protectedDoc.markdown).toContain('$bare$');
    expect(protectedDoc.markdown).toContain('`$indented$`');
    expect(protectedDoc.markdown).toContain('`price $5.00`');
    expect(protectedDoc.markdown).toContain('`$5`');
    expect(protectedDoc.blocks.length).toBe(2);
    const html = restoreMath(protectedDoc.markdown, protectedDoc.blocks);
    expect(html).toContain('\\(x\\)');
    expect(html).toContain('\\(z\\)');
    expect(html).toContain('\\$y$');
    const commented = protectMath('<!-- $hidden$ -->\n\n`$visible$`');
    expect(commented.markdown).toContain('<!-- $hidden$ -->');
    expect(commented.blocks.length).toBe(1);
    const literalDollar = protectMath('\\$y$');
    expect(literalDollar.blocks.length).toBe(0);
    expect(restoreMath(literalDollar.markdown, literalDollar.blocks)).toContain('\\$y$');
  });

  it('复合公式保护/恢复不破坏 frac、嵌套根号、sum/int、cases、aligned、矩阵、left-right、tag', () => {
    const tex = '\\frac{a}{b}+\\sqrt{1+\\sqrt{x}}+\\sum_{i=1}^{n}i+\\int_0^1 f(x)\\,dx';
    const cases = '\\begin{cases}x+y=1,&x>0\\\\x-y=0,&x\\le0\\end{cases}';
    const aligned = '\\begin{aligned}a&=b+c\\\\d&=e+f\\end{aligned}';
    const matrix = '\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}';
    const tagged = '\\tag{8.7.3} E = mc^2';
    const protectedDoc = protectMath([
      '$$', tex, '$$', '',
      '$$', cases, '$$', '',
      '$$', aligned, '$$', '',
      '$$', matrix, '$$', '',
      '$$', tagged, '$$', '',
      '行内 $\\left(\\frac{x}{y}\\right)$',
    ].join('\n'));
    expect(protectedDoc.blocks.length).toBe(6);
    const html = restoreMath(protectedDoc.markdown, protectedDoc.blocks);
    for (const fragment of [tex, '\\begin{cases}', '\\begin{aligned}', '\\begin{bmatrix}', '\\tag{8.7.3}', '\\left(', '\\right)']) expect(html).toContain(fragment);
    expect(html).not.toContain('MEMORIA_MATH_BLOCK_');
  });

  it('MathJax 配置具备 ams/autoload 与核心 option', () => {
    const config = mathjaxConfig() as { tex: { packages: { '[+]': string[] }; macros: Record<string, unknown> }; options: { skipHtmlTags: string[] } };
    expect(config.tex.packages['[+]']).toEqual(['ams', 'mathtools', 'physics', 'unicode', 'noerrors', 'noundefined']);
    expect(config.tex.macros).toHaveProperty('boldsymbol');
    expect(config.options.skipHtmlTags).toContain('pre');
  });

  it('Math normalize 只包裹 legacy 公式行，不动已有 $ 行', () => {
    expect(normalizeMathMarkdown('α ∈ Σ')).toContain('$');
    expect(normalizeMathMarkdown('已有 $x$')).toBe('已有 $x$');
    expect(normalizeMathMarkdown('# 标题 α')).toBe('# 标题 α');
  });
});

describe('EXP-002 B2 rich 渲染', () => {
  it('F8 rich：块级公式可恢复、Mermaid 变 pre.mermaid、code 不被数学化', () => {
    const markedSource = read('.refs/memoria/src/memoria/ui/static/vendor/marked.min.js');
    const context: Record<string, unknown> = { window: {}, self: {}, console };
    context.globalThis = context;
    vm.createContext(context);
    vm.runInContext(markedSource, context);
    const html = renderMemoriaPreview({
      markdown: read('tests/fixtures/reading/math-mermaid.md'),
      marked: context.marked as never,
      rich: true,
    }).html;
    expect(html).toContain('math math-display');
    expect(html).toContain('\\[E = mc^2\\]');
    expect(html).toContain('class="mermaid"');
    expect(html).toContain('data-mermaid-src');
    expect(html).not.toContain('MEMORIA_MATH_BLOCK');
    expect(html).not.toContain('math-display">\\[' + '$' + '$');
    const codeBlock = html.slice(html.indexOf('language-js'));
    expect(codeBlock).toContain('$z$');
    expect(codeBlock).not.toContain('math-inline');
  });
});

describe('EXP-002 B2 Mermaid/高亮/cache', () => {
  it('Mermaid theme 使用 strict securityLevel、HTML labels 关闭', () => {
    const options = mermaidThemeOptions({ background: '#000000', nodeText: '#ffffff' }) as { securityLevel: string; flowchart: { htmlLabels: boolean }; themeVariables: { background: string; textColor: string } };
    expect(options.securityLevel).toBe('strict');
    expect(options.flowchart.htmlLabels).toBe(false);
    expect(options.themeVariables.background).toBe('#000000');
    expect(options.themeVariables.textColor).toBe('#ffffff');
  });

  it('Mermaid 标签中的简单 TeX 上下标转为 Unicode，避免复合公式原样泄露', () => {
    expect(normalizeMermaidMath('A["a_{i-1}"] --> B["G^{-1}(X)"]')).toBe('A["aᵢ₋₁"] --> B["G⁻¹(X)"]');
    expect(normalizeMermaidMath('C["c_{i,0}"] --> D["R_{i+L-2}"]')).toBe('C["cᵢ,₀"] --> D["Rᵢ₊ₗ₋₂"]');
    expect(normalizeMermaidMath('A["a_{\\alpha}"]')).toBe('A["a_{\\alpha}"]');
  });

  it('highlight 输出安全 span 且转义原始 HTML', () => {
    const html = highlightCode('const x = "<script>";', 'js');
    expect(html).toContain('<span class="tk-kw">const</span>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
  });

  it('preview cache 命中/未命中/LRU 上限/清空', () => {
    clearPreviewCache();
    const key = cacheKey('a.md', 'content');
    expect(getCachedPreview(key)).toBeNull();
    setCachedPreview(key, { html: '<p>x</p>' });
    expect(getCachedPreview(key)).toEqual({ html: '<p>x</p>' });
    for (let index = 0; index < 20; index += 1) setCachedPreview(`k${index}`, { html: String(index) });
    expect(previewCacheStats().size).toBe(12);
    expect(previewCacheStats().evictions).toBeGreaterThan(0);
    clearPreviewCache();
    expect(previewCacheStats().size).toBe(0);
  });
});

describe('EXP-002 B2 CSP / 按需加载', () => {
  it('shell CSP 用 nonce 替换 script unsafe-inline，style 可暂留', () => {
    const html = read('src/desktop/renderer/index.html');
    expect(html).toContain("script-src 'self' 'nonce-__CHORUS_CSP_NONCE__'");
    expect(html).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(html).not.toContain('unsafe-eval');
    expect(html).toContain("style-src 'self' 'unsafe-inline'");
    const server = read('src/daemon/http/server.ts');
    expect(server).toContain('./landing/index.js');
    const landing = read('src/daemon/http/landing/index.ts');
    expect(landing).toContain('randomBytes(16)');
    expect(landing).toContain('__CHORUS_CSP_NONCE__');
    expect(landing).toContain('<script nonce=');
    const first = renderLanding('<meta content="nonce-__CHORUS_CSP_NONCE__"><script>window.x=1</script><script src="/app.js"></script>', { port: 1234 } as never);
    const second = renderLanding('<meta content="nonce-__CHORUS_CSP_NONCE__"><script>window.x=1</script><script src="/app.js"></script>', { port: 1234 } as never);
    const nonce = /nonce-([^"']+)/.exec(first)?.[1] ?? '';
    expect(nonce.length).toBeGreaterThan(10);
    expect(first).toContain(`<script nonce="${nonce}">window.x=1</script>`);
    expect(first).toContain('<script src="/app.js"></script>');
    expect(first).not.toBe(second);
  });

  it('loader 只在富渲染时按需加载 MathJax/Mermaid，且无 eval', () => {
    const loader = read('src/desktop/renderer/reading/memoria-preview/loader.js');
    expect(loader).toContain('/assets/reading/vendor/mathjax/es5/tex-svg.js');
    expect(loader).toContain('/assets/reading/vendor/mermaid.min.js');
    expect(loader).toContain('hasMathMarkup');
    expect(loader).toContain('pre.mermaid');
    expect(loader).not.toContain('eval(');
    expect(loader).toContain('__CHORUS_MATHJAX_META__');
  });

  it('v0.7 C0-math 仅实验 flag 开启，不加载 vendor preview/缓存', () => {
    const source = read('src/desktop/renderer/reading/s1a-math-baseline.js');
    expect(source.split('\n').length - 1).toBeLessThanOrEqual(300);
    expect(source).toContain('chorus.reading.mathBaseline');
    expect(source).toContain("'s1a-math'");
    expect(source).toContain('mathJaxConfigSha');
    expect(source).toContain("DIALECT_VERSION = 'v0.7'");
    expect(source).not.toContain('renderMemoriaPreview');
    expect(source).not.toContain('setCachedPreview');
  });
});
