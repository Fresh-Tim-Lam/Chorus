import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { openFileReference } from '../../src/desktop/renderer/shell/content/file-reference.js';
import { postRuntimeMessage } from '../../src/desktop/renderer/shell/runtime/post-runtime-message.js';

const read = (relative: string) => readFileSync(path.join(process.cwd(), relative), 'utf8');

describe('D-153 unified file reference opener', () => {
  it('normalizes plain file references without triggering locate', () => {
    const opened: unknown[] = [];
    const result = openFileReference((item) => opened.push(item), { workspaceId: 'chorus', path: 'docs/AGENT.md', title: 'AGENT.md' });
    expect(result).toMatchObject({ ok: true, hasAnchor: false });
    expect(opened[0]).toEqual({ kind: 'file', workspaceId: 'chorus', path: 'docs/AGENT.md', title: 'AGENT.md' });
  });

  it('keeps evidence anchors for locateByReference', () => {
    const opened: any[] = [];
    openFileReference((item) => opened.push(item), {
      workspaceId: 'chorus', path: 'docs/a.md', title: 'a.md',
      locate: { startLine: 12 }, section: '3.6', label: 'a §3.6',
      binding: { fileSha256: 'abc' },
    });
    expect(opened[0]).toMatchObject({
      kind: 'file', path: 'docs/a.md', locate: { startLine: 12 },
      section: '3.6', label: 'a §3.6', binding: { fileSha256: 'abc' },
    });
  });

  it('all user-facing file links use the shared helper', () => {
    for (const file of [
      'src/desktop/renderer/shell/content/agent-detail-content.js',
      'src/desktop/renderer/shell/content/file-content.js',
      'src/desktop/renderer/shell/decisions/decision-page.js',
    ]) {
      expect(read(file), file).toContain('openFileReference');
    }
    expect(read('src/desktop/renderer/shell/content/agent-detail-content.js')).not.toContain("onOpenFile({ kind: 'file'");
  });
});

describe('D-156 remaining SDB wrappers', () => {
  it('runtime message helper rejects empty text before touching API', async () => {
    await expect(postRuntimeMessage({ text: '   ' })).resolves.toMatchObject({ ok: false, code: 'empty-runtime-message' });
  });

  it('active callers use runtime, decision-event and api wrappers', () => {
    expect(read('src/desktop/renderer/shell/content/agent-detail-content.js')).toContain('postRuntimeMessage(');
    expect(read('src/desktop/renderer/shell/decisions/decision-page.js')).toContain('emitDecisionResolved(');
    expect(read('src/desktop/renderer/shell/decisions/decision-page.js')).toContain('emitDecisionAmended(');
    expect(read('src/desktop/renderer/reading/memoria-preview/b3/views.js')).toContain('api.getWorkspaceFile(');
  });
});
