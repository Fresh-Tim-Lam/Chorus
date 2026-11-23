import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { renderMemoriaPreview, type MarkedLike } from '../../src/document/vendor/memoria-preview/index.js';
import { safeHref } from '../../src/document/vendor/memoria-preview/dom-utils.js';
import { DEFAULT_READING_ENGINE, resolveReadingEngine } from '../../src/desktop/renderer/reading/memoria-preview/flag.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (relative: string): string => readFileSync(path.join(root, relative), 'utf8');
const markedSource = read('.refs/memoria/src/memoria/ui/static/vendor/marked.min.js');
const fixture = (name: string): string => read(`tests/fixtures/reading/${name}`);

function loadMarked(): MarkedLike {
  const context: Record<string, unknown> = { window: {}, self: {}, console };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(markedSource, context);
  const marked = (context.marked ?? (context.window as { marked?: MarkedLike }).marked) as MarkedLike | undefined;
  if (!marked) throw new Error('marked not loaded');
  return marked;
}

const vendorFiles = [
  'dom-utils.ts', 'safety.ts', 'block-scan.ts', 'line-attrs.ts', 'render-block.ts', 'index.ts',
];

describe('EXP-002 B1 vendor 拆分与来源', () => {
  it('每个模块 ≤300 行且保留上游 sha/行范围/许可头', () => {
    for (const file of vendorFiles) {
      const source = read(`src/document/vendor/memoria-preview/${file}`);
      expect(source.split('\n').length - 1, file).toBeLessThanOrEqual(300);
      expect(source, file).toContain('80b1bff6f2ec80e83d1576ac94dbf9f75b5e716c10bbe49ea76ee060293cabd6');
      expect(source, file).toContain('AGPL-3.0');
      expect(source, file).toContain('原行范围');
    }
    expect(read('src/document/vendor/memoria-preview/UPSTREAM.md')).toContain('bcb5df957e6ca63ad938e12de4647d165dc12680');
    expect(read('src/document/vendor/memoria-preview/LICENSE-MEMORIA-AGPL.txt')).toContain('GNU AFFERO GENERAL PUBLIC LICENSE');
  });

  it('marked v15.0.12 原字节 + MIT 许可留痕', () => {
    expect(read('src/desktop/assets/reading/vendor/marked.min.js')).toContain('marked v15.0.12');
    expect(read('src/desktop/assets/reading/vendor/LICENSE-marked.txt')).toContain('MIT License');
    expect(read('src/desktop/assets/reading/NOTICE.md')).toContain('742ee84b0d5a1f6376aeda1bb495c3bf35ddfc7e332f20d3698e9e676b99f714');
  });
});

describe('EXP-002 B1 基础渲染 / bridge', () => {
  const marked = loadMarked();
  const render = (name: string) => renderMemoriaPreview({
    markdown: fixture(name),
    marked,
    headingIds: ['fixture-title', 'fixture-list'],
    sourceMap: [
      { id: 'b1', range: { startLine: 1, endLine: 6 } },
      { id: 'b2', range: { startLine: 8, endLine: 8 } },
    ],
  });

  it('渲染标题/段落/代码/列表/任务/frontmatter，并打 block bridge 属性', () => {
    const result = render('rich.md');
    expect(result.engine).toBe('memoria-vendor');
    expect(result.html).toContain('id="fixture-title"');
    expect(result.html).toContain('id="fixture-list"');
    expect(result.html).toMatch(/<p\b[^>]*>普通段落/);
    expect(result.html).toMatch(/<pre\b[^>]*class="md-code"><code class="language-js">/);
    expect(result.html).toMatch(/<ul\b/);
    expect(result.html).toContain('type="checkbox"');
    expect(result.html).toContain('md-frontmatter');
    expect(result.html).toContain('data-chorus-block-id="b1"');
    expect(result.html).toContain('data-src-start-line="1"');
    expect(result.mappedBlocks).toBeGreaterThan(0);
    expect(result.blockCount).toBeGreaterThan(4);
  });

  it('MathJax/Mermaid 本切片不加载：公式/Mermaid 只按文本/代码降级', () => {
    const result = render('math-mermaid.md');
    expect(result.html).not.toContain('mjx-container');
    expect(result.html).not.toContain('class="mermaid');
    expect(result.html).toContain('language-mermaid');
    expect(result.html).toContain('E = mc^2');
  });

  it('图片降级为文本，不产生 img/src 或外链自动打开', () => {
    const result = render('images.md');
    expect(result.html).toContain('[image: local]');
    expect(result.html).not.toContain('<img');
    expect(result.html).not.toContain('src=');
  });
});

describe('EXP-002 B1 XSS / 安全清洗', () => {
  const marked = loadMarked();
  it('script/事件属性/javascript:/data:/iframe/SVG 全部不可执行', () => {
    const result = renderMemoriaPreview({ markdown: fixture('xss.md'), marked });
    expect(result.html).not.toMatch(/<script\b/i);
    expect(result.html).not.toMatch(/<[^>]*\son[a-z]+\s*=/i);
    expect(result.html).not.toMatch(/<[^>]*\b(?:href|src)\s*=\s*["']?(?:javascript|data|vbscript):/i);
    expect(result.html).not.toMatch(/<(?:iframe|svg|img)\b/i);
    expect(result.html).toContain('&lt;script&gt;');
  });

  it('URL 白名单：javascript/data/vbscript 拒绝，相对/http(s)/mailto 保留', () => {
    expect(safeHref('javascript:alert(1)')).toBe('');
    expect(safeHref('//evil.test/x')).toBe('');
    expect(safeHref('data:text/html,x')).toBe('');
    expect(safeHref('vbscript:msgbox(1)')).toBe('');
    expect(safeHref('https://example.test/a')).toBe('https://example.test/a');
    expect(safeHref('../a.md#L1')).toBe('../a.md#L1');
    expect(safeHref('#anchor')).toBe('#anchor');
    expect(safeHref('mailto:a@b.test')).toBe('mailto:a@b.test');
  });
});

describe('EXP-002 B1 feature flag / 按需加载约束', () => {
  it('默认 memoria-vendor；query/global/localStorage/env bridge 可显式回退 s1a', () => {
    expect(DEFAULT_READING_ENGINE).toBe('memoria-vendor');
    expect(resolveReadingEngine({ location: { href: 'http://localhost/' } })).toBe('memoria-vendor');
    expect(resolveReadingEngine({ location: { href: 'http://localhost/?reading.engine=s1a' } })).toBe('s1a');
    expect(resolveReadingEngine({ location: { href: 'http://localhost/?readingEngine=s1a' } })).toBe('s1a');
    expect(resolveReadingEngine({ __CHORUS_READING_ENGINE__: 's1a', location: { href: 'http://localhost/' } })).toBe('s1a');
    expect(resolveReadingEngine({ location: { href: 'http://localhost/' }, localStorage: { getItem: () => 's1a' } })).toBe('s1a');
    expect(resolveReadingEngine({ chorus: { desktop: { readingEngine: 's1a' } }, location: { href: 'http://localhost/' } })).toBe('s1a');
    expect(resolveReadingEngine({ chorus: { desktop: { readingEngine: 'memoria-vendor' } }, localStorage: { getItem: () => 's1a' }, location: { href: 'http://localhost/' } })).toBe('s1a');
    expect(resolveReadingEngine({ location: { href: 'http://localhost/' }, localStorage: { getItem: () => 'bogus' } })).toBe('memoria-vendor');
  });

  it('loader 只允许本地白名单，不写内联/eval', () => {
    const loader = read('src/desktop/renderer/reading/memoria-preview/loader.js');
    expect(loader).toContain("const MARKED_URL = '/assets/reading/vendor/marked.min.js'");
    expect(loader).toContain("const VENDOR_ENGINE_URL = '/document/vendor/memoria-preview/index.js'");
    expect(loader).toContain("script.src = url");
    expect(loader).not.toContain('eval(');
    expect(loader).not.toContain('document.write(');
    expect(loader).toContain('highlightCode');
    expect(loader).toContain('ALLOWED_PREFIXES');
    const preload = read('src/desktop/control-plane/preload-bridge.ts');
    expect(preload).toContain('CHORUS_READING_ENGINE');
    expect(preload).toContain("CHORUS_READING_ENGINE === 's1a' ? 's1a' : 'memoria-vendor'");
    expect(preload).not.toContain("CHORUS_READING_ENGINE === 'memoria-vendor' ? 'memoria-vendor' : 's1a'");
  });

  it('FilePage 仅显式 flag 才调用 vendor；失败回退 S1a', () => {
    const filePage = read('src/desktop/renderer/shell/content/file-content.js');
    expect(filePage).toContain('resolveReadingEngine() === READING_ENGINE_MEMORIA');
    expect(filePage).toContain('renderMemoriaVendorPreview');
    expect(filePage).toContain("element.dataset.previewEngine = previewEngine");
    expect(filePage).toContain("previewEngineFallback = 's1a'");
    expect(filePage).toContain('data-preview-engine="${previewEngine}"');
    expect(filePage).toContain('sourceMap: result.sourceMap?.blocks ?? []');
  });

  it('CSP 基线与 vendor 样式：不放宽 unsafe-eval/外链，只本地脚本', () => {
    const html = read('src/desktop/renderer/index.html');
    expect(html).not.toContain('unsafe-eval');
    expect(html).toContain("script-src 'self' 'nonce-__CHORUS_CSP_NONCE__'");
    const css = read('src/desktop/renderer/shell/shell.css');
    expect(css).toContain('.md-code');
    expect(css).toContain('.md-raw-html');
    expect(css).toContain('.md-frontmatter');
  });

  it('F7–F10 fixtures 存在且 XSS fixture 不参与视觉验收', () => {
    for (const name of ['rich.md', 'math-mermaid.md', 'images.md', 'xss.md']) expect(fixture(name).length).toBeGreaterThan(0);
    expect(fixture('xss.md')).toContain('仅安全测试');
  });
});
