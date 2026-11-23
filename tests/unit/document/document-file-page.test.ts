import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const viewer = readFileSync(path.join(root, 'src/desktop/renderer/shell/content/file-content.js'), 'utf8');
const contentView = readFileSync(path.join(root, 'src/desktop/renderer/shell/content/content-view.js'), 'utf8');
const shellCss = readFileSync(path.join(root, 'src/desktop/renderer/shell/shell.css'), 'utf8');

describe('FilePage Markdown 阅读接线', () => {
  it('renders markdown via /document with sourcePath and keeps source fallback', () => {
    expect(viewer).toContain("const DOCUMENT_MODULE_URL = '/document/index.js'");
    expect(viewer).toContain('compileDocument(view.content, { sourcePath: path })');
    expect(viewer).toContain('file-markdown');
    expect(viewer).toContain('data-testid="file-toc"');
    expect(viewer).toContain('renderTocHtml');
    expect(viewer).toContain('data-testid="file-code"');
    expect(viewer).toContain('readerToolbarMarkup');
    expect(viewer).toContain('data-file-reader-body');
    expect(viewer).not.toContain('查看源码');
  });

  it('has code copy, TOC jump and safe internal link delegation', () => {
    expect(viewer).toContain('data-copy-code');
    expect(viewer).toContain('navigator.clipboard');
    expect(viewer).toContain('data-toc-link');
    expect(viewer).toContain('scrollIntoView');
    expect(viewer).toContain("a[data-doc-link]");
    expect(viewer).toContain('resolveDocLink(path, href)');
    expect(viewer).toContain('onOpenFile({ kind: \'file\'');
    expect(contentView).toContain('mountFileContent(tab, { workspace, onOpenFile, onReady, onError })');
  });

  it('degrades >256KiB to source with reader controls and styles the reading layout', () => {
    expect(viewer).toContain('const LARGE_MARKDOWN_BYTES = 256 * 1024');
    expect(viewer).toContain('mountLargeFileView');
    expect(viewer).toContain("element.dataset.rendered = 'markdown-source-large'");
    expect(shellCss).toContain('.file-doc-layout');
    expect(shellCss).toContain('.doc-table-wrap');
    expect(shellCss).toContain('.doc-copy-code');
    expect(shellCss).toContain('.doc-toc-item');
  });
});
