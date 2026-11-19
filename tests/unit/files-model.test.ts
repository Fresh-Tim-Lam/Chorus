import { describe, expect, it } from 'vitest';
import {
  FILE_API_LIMIT,
  FILE_TREE_LIMIT,
  MARKDOWN_PREVIEW_LIMIT,
  buildVisibleRows,
  fileIconName,
  fileKind,
  fileTypeLabel,
  formatBreadcrumb,
  formatFileSize,
  groupEntriesByParent,
  isMarkdownPath,
  mapFileError,
  mapTreeError,
  sortEntries,
} from '../../src/desktop/renderer/ui/files-model';

const entries = [
  { name: 'b.txt', path: 'b.txt', type: 'file' },
  { name: 'src', path: 'src', type: 'dir' },
  { name: 'A.md', path: 'A.md', type: 'file' },
  { name: 'docs', path: 'docs', type: 'dir' },
];

describe('files model', () => {
  it('sorts directories first with stable names', () => {
    expect(sortEntries(entries).map((entry) => entry.path)).toEqual(['docs', 'src', 'A.md', 'b.txt']);
  });

  it('builds visible rows from expanded paths and groups parents', () => {
    const groups = groupEntriesByParent([
      ...entries,
      { name: 'main.ts', path: 'src/main.ts', type: 'file' },
      { name: 'nested', path: 'src/nested', type: 'dir' },
    ]);
    expect(groups.src.map((entry) => entry.name)).toEqual(['nested', 'main.ts']);
    expect(buildVisibleRows(groups, new Set([''])).map((row) => row.path)).toEqual(['', 'docs', 'src', 'A.md', 'b.txt']);
    expect(buildVisibleRows(groups, new Set(['', 'src'])).map((row) => row.path)).toEqual(['', 'docs', 'src', 'src/nested', 'src/main.ts', 'A.md', 'b.txt']);
  });

  it('classifies markdown/code/text and file sizes', () => {
    expect(isMarkdownPath('README.md')).toBe(true);
    expect(isMarkdownPath('README.MARKDOWN')).toBe(true);
    expect(fileKind('README.md')).toBe('markdown');
    expect(fileKind('main.ts')).toBe('code');
    expect(fileKind('LICENSE')).toBe('text');
    expect(fileIconName('README.md')).toBe('file-markdown');
    expect(fileIconName('main.ts')).toBe('file-code');
    expect(fileIconName('bin.dat')).toBe('file-binary');
    expect(fileIconName('archive.zip')).toBe('file-binary');
    expect(fileIconName('LICENSE')).toBe('file');
    expect(fileTypeLabel('x.md')).toBe('Markdown');
    expect(fileTypeLabel('x.ts')).toBe('代码');
    expect(fileTypeLabel('x.bin', 'binary')).toBe('二进制');
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KiB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.0 MiB');
  });

  it('formats relative breadcrumbs without host paths', () => {
    expect(formatBreadcrumb('')).toEqual(['workspace']);
    expect(formatBreadcrumb('src/main.ts')).toEqual(['workspace', 'src', 'main.ts']);
  });

  it('maps API errors to explicit read states', () => {
    expect(mapFileError({ status: 413 })).toMatchObject({ kind: 'too-large' });
    expect(mapFileError({ status: 403 })).toMatchObject({ kind: 'protected' });
    expect(mapFileError({ status: 404 })).toMatchObject({ kind: 'not-found' });
    expect(mapFileError({ status: 400, code: 'invalid-path' })).toMatchObject({ kind: 'error', title: '路径无效' });
    expect(mapFileError({})).toMatchObject({ kind: 'error' });
    expect(mapTreeError({ status: 404 })).toMatchObject({ title: '目录不存在或已移动' });
    expect(MARKDOWN_PREVIEW_LIMIT).toBe(256 * 1024);
    expect(FILE_API_LIMIT).toBe(512 * 1024);
    expect(FILE_TREE_LIMIT).toBe(500);
  });
});
