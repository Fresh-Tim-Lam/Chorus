import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { computeWindowRange, selectVisibleBlockIndices, WINDOW_THRESHOLD } from '../../src/desktop/renderer/reading/memoria-preview/windowing.js';
import { blockFraction, blockToLine, lineFromBlockFraction, lineToBlock } from '../../src/desktop/renderer/reading/memoria-preview/split-anchors.js';
import { capturePreviewAnchor, captureSourceAnchor, createEchoGuard, createPaneEcho } from '../../src/desktop/renderer/reading/memoria-preview/split-sync.js';
import { prefersReducedMotion, smoothScrollProgress } from '../../src/desktop/renderer/reading/memoria-preview/split-scroll.js';
import { buildCitation, citationText, citationToken, isCitationStale, sha256Hex, sha256Prefix } from '../../src/desktop/renderer/reading/memoria-preview/citation.js';
import { READER_VIEWS, readerToolbarMarkup } from '../../src/desktop/renderer/reading/memoria-preview/b3/reader-toolbar.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (relative: string): string => readFileSync(path.join(root, relative), 'utf8');

describe('EXP-002 B3 窗口化', () => {
  it('computeWindowRange 只选择可视区 ± overscan 屏', () => {
    const heights = Array.from({ length: 10 }, () => 100);
    const range = computeWindowRange(heights, 300, 100, 1);
    expect(range.start).toBe(1);
    expect(range.end).toBe(5);
    expect(WINDOW_THRESHOLD).toBeGreaterThan(8);
    const empty = computeWindowRange([], 0, 100, 2);
    expect(empty.totalHeight).toBe(0);
  });

  it('真实 rect 几何判定可命中高 block 序号（不依赖累计高度估算）', () => {
    const rects = Array.from({ length: 360 }, (_, index) => ({ top: index * 100 - 35000, bottom: index * 100 - 34900 }));
    expect(selectVisibleBlockIndices(rects, -80, 800)).toEqual([349, 350, 351, 352, 353, 354, 355, 356, 357, 358]);
    expect(selectVisibleBlockIndices([], 0, 800)).toEqual([]);
    const windowing = read('src/desktop/renderer/reading/memoria-preview/windowing.js');
    expect(windowing).toContain('windowVisiblePlaceholders');
    expect(windowing).toContain('md-window-fallback');
    expect(windowing).toContain('getBoundingClientRect');
  });

  it('窗口控制器/大 fixture 存在且 FilePage 接入', () => {
    const filePage = read('src/desktop/renderer/shell/content/file-content.js');
    expect(filePage).toContain('mountB3ForFile');
    expect(read('src/desktop/renderer/reading/memoria-preview/windowing.js')).toContain('createWindowedPreview');
    expect(read('tests/fixtures/reading/window-large.md').split('\n').length).toBeGreaterThan(200);
    const huge = read('tests/unit/fixtures/window-335.md');
    expect((huge.match(/^## Block /gm) ?? []).length).toBe(180);
    expect(huge.split('\n').length).toBeGreaterThan(335);
  });
});

describe('EXP-002 B3 Split 同步', () => {
  const blocks = [
    { id: 'b1', start: 1, end: 3 },
    { id: 'b2', start: 5, end: 9 },
    { id: 'b3', start: 11, end: 11 },
  ];

  it('lineToBlock / blockToLine 使用 end-start+1 分母并夹取边界', () => {
    expect(lineToBlock(blocks, 6)).toMatchObject({ id: 'b2', fraction: 0.2 });
    expect(blockFraction(9, 5, 9)).toBe(0.8);
    expect(lineFromBlockFraction(5, 9, 0.8)).toBe(9);
    expect(lineFromBlockFraction(5, 9, 1)).toBe(9);
    expect(lineFromBlockFraction(5, 9, 0)).toBe(5);
    expect(lineToBlock(blocks, 2)).toMatchObject({ id: 'b1' });
    expect(blockToLine(blocks, 'b2', 0.5)).toBe(7);
    expect(blockToLine(blocks, 'b3')).toBe(11);
  });

  it('per-pane echo 只消费同 pane 的同位置 scroll，300ms 后失效', () => {
    let now = 0;
    const echo = createPaneEcho(() => now);
    echo.record('source', 120);
    expect(echo.consume('preview', 120)).toBe(false);
    expect(echo.consume('source', 122)).toBe(true);
    expect(echo.consume('source', 120)).toBe(false);
    echo.record('preview', 50);
    now = 301;
    expect(echo.consume('preview', 50)).toBe(false);
  });

  it('split 目录平滑滚动使用 easeOutCubic、可中断且尊重 reduced-motion', () => {
    expect(smoothScrollProgress(0)).toBe(0);
    expect(smoothScrollProgress(0.5)).toBeCloseTo(0.875);
    expect(smoothScrollProgress(1)).toBe(1);
    expect(prefersReducedMotion({ matchMedia: () => ({ matches: true }) })).toBe(true);
    expect(prefersReducedMotion({ matchMedia: () => ({ matches: false }) })).toBe(false);
    const sync = read('src/desktop/renderer/reading/memoria-preview/split-sync.js');
    expect(sync).toContain('smoothToAnchor');
    expect(sync).toContain('smoothToLine');
    expect(sync).toContain('cancelSmooth');
    expect(sync).toContain('animating');
    expect(sync).toContain('smoothFrames');
    expect(sync).toContain("article.dataset.smoothState = 'interrupted'");
    const scroller = read('src/desktop/renderer/reading/memoria-preview/split-scroll.js');
    expect(scroller).toContain('requestAnimationFrame');
    expect(scroller).toContain('cancelAnimationFrame');
    expect(scroller).toContain('onDone?.({ frames })');
    const views = read('src/desktop/renderer/reading/memoria-preview/b3/views.js');
    expect(views).toContain('splitController.smoothToLine(line)');
    expect(read('src/desktop/renderer/shell/content/file-content.js')).toContain("behavior: 'smooth'");
  });

  it('S1a bridge 写 canonical block/line 属性；vendor 保留 unmapped', () => {
    const reading = read('src/document/render/reading.ts');
    expect(reading).toContain('data-chorus-block-id');
    expect(reading).toContain('data-chorus-block-kind');
    expect(reading).toContain('data-src-start-line');
    expect(reading).toContain('data-src-end-line');
    const lineAttrs = read('src/document/vendor/memoria-preview/line-attrs.ts');
    expect(lineAttrs).toContain('data-chorus-unmapped');
    expect(typeof capturePreviewAnchor).toBe('function');
    expect(typeof captureSourceAnchor).toBe('function');
  });

  it('echo guard 可抑制程序化滚动回声并计数', () => {
    let now = 0;
    const guard = createEchoGuard(() => now);
    expect(guard.isSuppressed()).toBe(false);
    guard.suppress(100);
    expect(guard.isSuppressed()).toBe(true);
    guard.recordEcho('source');
    expect(guard.echoed).toBe(1);
    now = 101;
    expect(guard.isSuppressed()).toBe(false);
    expect(read('src/desktop/renderer/reading/memoria-preview/split-sync.js')).toContain('ResizeObserver');
  });
});

describe('EXP-002 B3 选区引用', () => {
  it('生成 block 级 token/原文/sha256 前缀，false-exact=0', async () => {
    const sha = await sha256Prefix('abc');
    expect(sha.length).toBe(16);
    const record = buildCitation({ path: 'docs/a.md', startLine: 3, endLine: 5, text: '  原文   片段  ', sha256Prefix: sha });
    expect(record.precision).toBe('block');
    expect(record.falseExact).toBe(0);
    expect(record.token).toBe('@docs/a.md#L3-L5');
    const text = citationText(record);
    expect(text).toContain('@docs/a.md#L3-L5');
    expect(text).toContain('> 原文 片段');
    expect(text).toContain(`sha256:${sha}`);
    expect(text).toContain('false-exact=0');
  });

  it('完整 fileSha256 与 stale 检测：修改内容后必须报 stale', async () => {
    const original = 'abc';
    const changed = 'abc-changed';
    const sha = await sha256Hex(original);
    expect(sha).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(await sha256Prefix(original)).toBe(sha.slice(0, 16));
    const record = buildCitation({ path: 'docs/a.md', startLine: 1, endLine: 1, text: 'abc', fileSha256: sha });
    expect(record.fileSha256).toBe(sha);
    expect(isCitationStale(record, sha)).toEqual({ stale: false, reason: 'file-sha256-match' });
    const changedSha = await sha256Hex(changed);
    expect(isCitationStale(record, changedSha)).toEqual({ stale: true, reason: 'file-sha256-mismatch' });
    const views = read('src/desktop/renderer/reading/memoria-preview/b3/views.js');
    expect(views).toContain('citation-stale');
    expect(views).toContain('fileSha256');
  });

  it('单行 token 与 file sha 前缀格式', () => {
    expect(citationToken({ path: 'a.md', startLine: 7, endLine: 7 })).toBe('@a.md#L7');
    const citation = read('src/desktop/renderer/reading/memoria-preview/citation.js');
    expect(citation).toContain('file-citation-button');
    expect(citation).toContain('__CHORUS_LAST_CITATION__');
    expect(citation).toContain("precision: 'block'");
    expect(citation).toContain('falseExact: 0');
  });
});

describe('EXP-002 B3 视图与门禁', () => {
  it('reader toolbar 顺序源码/预览/分栏、aria-pressed、data-tooltip 且无原生 title', () => {
    expect(READER_VIEWS.map((view) => view.id)).toEqual(['source', 'preview', 'split']);
    expect(READER_VIEWS.map((view) => view.label)).toEqual(['源码', '预览', '分栏']);
    const html = readerToolbarMarkup({ lines: 12, size: '1.2 KB' });
    expect(html.indexOf('data-file-view="source"')).toBeLessThan(html.indexOf('data-file-view="preview"'));
    expect(html.indexOf('data-file-view="preview"')).toBeLessThan(html.indexOf('data-file-view="split"'));
    expect(html).toContain('role="group" aria-label="阅读视图"');
    expect(html).toContain('data-file-view="preview" aria-label="Markdown 预览" aria-pressed="true" tabindex="0"');
    expect(html).toContain('data-file-view="source" aria-label="源码视图" aria-pressed="false" tabindex="-1"');
    expect(html).toContain('data-tooltip="分栏"');
    expect(html).not.toMatch(/\stitle="/);
    expect(html).toContain('data-testid="file-lines"');
    expect(html).not.toContain('data-file-toc-trigger');
    const withToc = readerToolbarMarkup({ lines: 5, size: '1 KB', tocBody: '<ul class="doc-toc-list"><li class="doc-toc-item"><a data-toc-link="h1">H1</a></li></ul>' });
    expect(withToc).toContain('data-file-toc-trigger');
    expect(withToc).toContain('aria-controls="file-doc-toc-menu"');
    expect(withToc).toContain('aria-haspopup="true"');
    expect(withToc).toContain('data-testid="file-toc"');
    expect(withToc).toContain('file-toc-popover');
    const toolbar = read('src/desktop/renderer/reading/memoria-preview/b3/reader-toolbar.js');
    expect(toolbar).toContain("const tocVisible = () => mode === 'preview' || mode === 'split'");
    expect(toolbar).toContain('tocControl.hidden = !tocVisible()');
    expect(toolbar).toContain("if (mode === 'source') setTocOpen(false)");
  });

  it('FilePage 顶部 toolbar + body，删除底部 details；三控件对 S1a 也可见', () => {
    const filePage = read('src/desktop/renderer/shell/content/file-content.js');
    expect(filePage).toContain('readerToolbarMarkup');
    expect(filePage).toContain('scrollToHeading');
    expect(filePage).toContain('data-file-reader-body');
    expect(filePage).not.toContain('file-doc-source');
    expect(filePage).not.toContain('查看源码');
    expect(filePage).toContain('vendor: previewEngine === \'memoria-vendor\'');
    expect(filePage).toContain('enhanceVendorPreview(article)');
    const views = read('src/desktop/renderer/reading/memoria-preview/b3/views.js');
    expect(views).toContain('mountReaderToolbar');
    expect(views).toContain('mountSplitSync');
    expect(views).toContain('scrollToHeading');
    expect(views).toContain('splitController.smoothToLine');
    expect(views).toContain('capturePreviewAnchor');
    expect(views).toContain('lastSplitAnchor');
    expect(views).not.toContain("insertAdjacentHTML('beforeend'");
    expect(views).toContain('largeFile');
    expect(views).toContain("'大文件请用预览/源码'");
    expect(views).toContain('min-width: 900px');
    expect(views).toContain('分栏（未同步：缺少映射）');
    expect(views).toContain('viewHost.prepend(sourcePane)');
    const css = read('src/desktop/renderer/shell/shell.css');
    expect(css).toContain('.file-reader-toolbar');
    expect(css).toContain('.file-toc-popover');
    expect(css).toContain('.file-view[data-view-mode="split"] > .file-source-pane');
    expect(css).toContain('.file-source-lines { white-space:pre-wrap');
    expect(css).toContain('.file-doc-source { display:none !important; }');
  });

  it('B3 模块 ≤300 行', () => {
    for (const file of ['windowing.js', 'split-sync.js', 'split-scroll.js', 'split-anchors.js', 'citation.js']) {
      expect(read(`src/desktop/renderer/reading/memoria-preview/${file}`).split('\n').length - 1, file).toBeLessThanOrEqual(300);
    }
    expect(read('src/desktop/renderer/reading/memoria-preview/b3/views.js').split('\n').length - 1).toBeLessThanOrEqual(300);
    expect(read('src/desktop/renderer/reading/memoria-preview/b3/reader-toolbar.js').split('\n').length - 1).toBeLessThanOrEqual(300);
    expect(read('src/desktop/renderer/shell/content/file-content.js').split('\n').length - 1).toBeLessThanOrEqual(300);
  });
});
