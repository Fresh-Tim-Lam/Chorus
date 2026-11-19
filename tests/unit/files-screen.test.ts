import { describe, expect, it } from 'vitest';
import { renderFilesShell } from '../../src/desktop/renderer/files-screen';

describe('Workspace Files shell', () => {
  it('renders the A-lite workbench: tabs, breadcrumb, history, full-height explorer and read-only editor', () => {
    const html = renderFilesShell('chorus');
    for (const testid of ['workspace-files', 'files-mode-switch', 'files-mode-overview', 'files-mode-files', 'files-workbench', 'file-tabs', 'file-breadcrumb', 'file-history-back', 'file-history-forward', 'files-explorer', 'file-tree', 'file-viewer', 'file-editor-mode', 'file-meta', 'file-readonly', 'file-body', 'file-refresh', 'file-copy-path', 'file-source-ranges']) {
      expect(html).toContain(`data-testid="${testid}"`);
    }
    expect(html).toContain('data-resizer="files"');
    expect(html).toContain('data-doc-ranges');
    expect(html).toContain('role="tree"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('Preview');
    expect(html).toContain('Source');
    expect(html).toContain('chorus');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('contenteditable');
    expect(html).not.toContain('data-doc-file');
    expect(html).not.toContain('保存');
    expect(html).not.toContain('dirty');
  });
});
