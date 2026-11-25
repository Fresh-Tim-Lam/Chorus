import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const sha256Bytes = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

// D-200 (f2ddcc5): DESKTOP-IME-001 pins the diagnosis-time snapshot, not the live tree.
// `report.head` records the baseline commit df33996, so sourceHashes are verified against
// the blob bytes at that commit. Later legitimate product edits (e.g. T-0004) must not
// invalidate the D-198 pin and tempt a false-pass "fix" of the report or the assertion.
const BASELINE_COMMIT = 'df33996a7e781af85005bbb97af7946c7b61fcda';
const baselineBytes = (file: string): Buffer =>
  execFileSync('git', ['show', `${BASELINE_COMMIT}:${file}`], {
    cwd: repoRoot,
    maxBuffer: 8 * 1024 * 1024,
  });
const baselineSha256 = (file: string): string => sha256Bytes(baselineBytes(file));

describe('DESKTOP-IME-001 / T-0003 — selectors and diagnosis instrumentation', () => {
  it('pins the D-198 sources against the baseline commit, not the working tree (D-200)', () => {
    const report = JSON.parse(read('evidence/DESKTOP-IME-001/report.json')) as {
      head: string;
      sourceHashes: Record<string, string>;
    };
    expect(report.head).toBe(BASELINE_COMMIT);
    for (const [file, hash] of Object.entries(report.sourceHashes)) {
      expect(baselineSha256(file), `${file} @ ${BASELINE_COMMIT}`).toBe(hash);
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
