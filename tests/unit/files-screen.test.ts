import { describe, expect, it } from 'vitest';
import { renderFilesShell } from '../../src/desktop/renderer/files-screen';

describe('Workspace Files shell', () => {
  it('renders the mode switch, Explorer, Viewer and files resizer without a file picker', () => {
    const html = renderFilesShell('chorus');
    for (const testid of ['workspace-files', 'files-mode-switch', 'files-mode-overview', 'files-mode-files', 'files-explorer', 'file-tree', 'file-viewer', 'file-breadcrumb', 'file-meta', 'file-readonly', 'file-body', 'file-refresh', 'file-copy-path', 'file-source-ranges']) {
      expect(html).toContain(`data-testid="${testid}"`);
    }
    expect(html).toContain('data-resizer="files"');
    expect(html).toContain('data-doc-ranges');
    expect(html).toContain('role="tree"');
    expect(html).toContain('chorus');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('contenteditable');
    expect(html).not.toContain('data-doc-file');
  });
});
