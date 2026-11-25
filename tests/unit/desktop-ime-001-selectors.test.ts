import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const sha256 = (file: string): string =>
  createHash('sha256').update(readFileSync(path.join(repoRoot, file))).digest('hex');

describe('DESKTOP-IME-001 / T-0003 — selectors and diagnosis instrumentation', () => {
  it('pins the exact product sources registered in D-198 (diagnosis changed no product code)', () => {
    const report = JSON.parse(read('evidence/DESKTOP-IME-001/report.json')) as {
      sourceHashes: Record<string, string>;
    };
    for (const [file, hash] of Object.entries(report.sourceHashes)) {
      expect(sha256(file)).toBe(hash);
    }
    expect(Object.keys(report.sourceHashes)).toEqual([
      'src/desktop/renderer/ui/dev-annotator-template.js',
      'src/desktop/renderer/shell/content/agent-detail-content.js',
    ]);
  });

  it('identifies the exact affected annotation-board fields and their shadow host', () => {
    const template = read('src/desktop/renderer/ui/dev-annotator-template.js');
    const host = read('src/desktop/renderer/dev-annotator.js');
    expect(template).toContain('<textarea data-field="text" rows="2"></textarea>');
    expect(template).toContain('<textarea data-field="note" rows="3"');
    expect(template).toContain('<input data-field="selector" />');
    expect(host).toContain("host.id = '__chorus_annotator_host__'");
    expect(host).toContain("attachShadow({ mode: 'open' })");
    expect(template).not.toContain('ime-mode');
  });

  it('identifies the exact affected composer selectors', () => {
    const agent = read('src/desktop/renderer/shell/content/agent-detail-content.js');
    const sessions = read('src/desktop/renderer/sessions-view.js');
    const sessionsUi = read('src/desktop/renderer/sessions-ui.js');
    expect(agent).toContain('data-testid="lead-composer-input"');
    expect(agent).toContain('data-testid="lead-composer"');
    expect(sessions).toContain('data-testid="session-input"');
    expect(sessions).toContain('data-testid="session-composer"');
    expect(sessionsUi).toContain("getAttribute('data-testid') !== 'session-input'");
    // Only Ctrl/Cmd+Enter is intercepted; no composition interception in renderer JS.
    expect(agent).toContain('event.ctrlKey || event.metaKey');
    expect(sessionsUi).toContain('event.ctrlKey || event.metaKey');
    expect(agent).not.toMatch(/composition(start|end|update)/);
    expect(sessionsUi).not.toMatch(/composition(start|end|update)/);
  });

  it('records the unproven re-render hypothesis as a static observation, not a root cause', () => {
    const sessionsUi = read('src/desktop/renderer/sessions-ui.js');
    expect(sessionsUi).toContain('mountedRoot.innerHTML = renderSessionsScreen({');
    expect(sessionsUi).toContain('const POLL_INTERVAL_MS = 1500');
    expect(sessionsUi).toContain('pollTimer = setInterval(');
    expect(sessionsUi).toContain('input.setSelectionRange(focus.start, focus.end)');
    // This test asserts the mechanism exists; it does NOT claim it caused the incident.
  });

  it('keeps the event probe opt-in and self-contained', () => {
    const probe = read('evidence/DESKTOP-IME-001/ime-probe.js');
    expect(probe).toContain('globalThis.__imeProbe =');
    expect(probe).toContain('compositionstart');
    expect(probe).toContain('compositionend');
    expect(probe).toContain('beforeinput');
    expect(probe).toContain("'input'");
    expect(probe).toContain('isComposing');
    expect(probe).toContain('composedPath()');
    expect(probe).toContain('dom-removed-textarea');
    expect(probe).toContain('测试中文输入法');
    expect(probe).not.toMatch(/\n\s*start\(\);\s*\n/);
    expect(probe).toContain('document.addEventListener(type, handler, true)');
  });
});
