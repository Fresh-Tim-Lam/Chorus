import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fileErrorCopy, filePayloadCopy, formatBytes } from '../../src/desktop/renderer/shell/content/file-content.js';
import { buildAgentDetail } from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

describe('UI-30/31 content wiring', () => {
  it('uses the existing file API, caches content per pane tab and has no conversation view', () => {
    const tabsView = read('shell/tabs-view.js');
    const fileContent = read('shell/content/file-content.js');
    const contentView = read('shell/content/content-view.js');
    expect(fileContent).toContain('api.getWorkspaceFile');
    expect(contentView).not.toContain('conversation');
    expect(tabsView).toContain('contentViews');
    expect(tabsView).toContain('getContentView');
    expect(tabsView).toContain('mountTabContent');
  });
});

describe('UI-30 file content view model', () => {
  it('maps utf8/binary payloads and error states honestly', () => {
    expect(formatBytes(1024)).toContain('KB');
    expect(formatBytes(12)).toBe('12 B');
    expect(filePayloadCopy({ encoding: 'utf8', language: 'markdown', size: 10, content: '# Chorus' })).toMatchObject({ kind: 'text', language: 'markdown', lines: 1 });
    expect(filePayloadCopy({ encoding: 'binary', size: 8 })).toMatchObject({ kind: 'binary' });
    expect(fileErrorCopy({ code: 'file-too-large' }).testid).toBe('file-too-large');
    expect(fileErrorCopy({ code: 'forbidden' }).title).toContain('无权');
    expect(fileErrorCopy({ code: 'not-found' }).title).toContain('不存在');
    expect(fileErrorCopy(new Error('network')).testid).toBe('file-error');
  });
});

describe('UI-30 declared Agent detail', () => {
  it('uses catalog fields and incoming/outgoing edges without live status', () => {
    const detail = buildAgentDetail({ id: 'chorus', name: 'Chorus' }, 'lead');
    expect(detail?.node).toMatchObject({ id: 'lead', layer: 'shared', scope: 'shared', status: 'declared', source: 'declared' });
    expect(detail?.incoming.length).toBeGreaterThan(0);
    expect(detail?.outgoing.length).toBeGreaterThan(0);
    expect(detail?.incoming.join('')).toContain('command');
    expect(detail?.outgoing.join('')).toContain('delegate');
    expect(buildAgentDetail({ id: 'chorus' }, 'missing-agent')).toBeNull();
  });
});
