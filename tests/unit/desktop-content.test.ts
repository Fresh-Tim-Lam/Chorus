import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fileErrorCopy, filePayloadCopy, formatBytes } from '../../src/desktop/renderer/shell/content/file-content.js';
import { buildAgentDetail } from '../../src/desktop/renderer/shell/content/agent-detail-content.js';
import { AGENT_CHANNEL_UNAVAILABLE, normalizeCommand, renderLeadCommands } from '../../src/desktop/renderer/shell/content/conversation-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

describe('UI-30 content wiring', () => {
  it('uses the existing file/commands APIs and caches content per pane tab', () => {
    const tabsView = read('shell/tabs-view.js');
    const fileContent = read('shell/content/file-content.js');
    const conversation = read('shell/content/conversation-content.js');
    expect(fileContent).toContain('api.getWorkspaceFile');
    expect(conversation).toContain('api.getCommands');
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

describe('UI-30 Lead conversation view model', () => {
  it('normalizes real command/result fields and marks other agents unavailable', () => {
    const completed = normalizeCommand({
      id: 'C-1', text: 'hello', actor: 'user', channel: 'runtime', ts: 1795000000000,
      result: { status: 'completed', result: 'world', completedAt: '2026-11-19T00:00:00.000Z', durationMs: 12 },
    });
    expect(completed).toMatchObject({ status: 'completed', resultText: 'world', durationMs: 12 });
    expect(completed.time).not.toBe('—');
    expect(completed.completedTime).not.toBeNull();
    const failed = normalizeCommand({ id: 'C-2', text: 'x', result: { status: 'failed', error: { category: 'timeout', message: 'slow' } } });
    expect(failed.error).toEqual({ category: 'timeout', message: 'slow' });
    const html = renderLeadCommands([{ id: 'C-1', text: 'hello', ts: 1795000000000, result: { status: 'completed', result: 'world' } }]);
    expect(html).toContain('hello');
    expect(html).toContain('world');
    expect(html).toContain('data-testid="conversation-command"');
    expect(AGENT_CHANNEL_UNAVAILABLE).toBe('子 Agent 直连会话通道未接入（P1）');
  });
});
