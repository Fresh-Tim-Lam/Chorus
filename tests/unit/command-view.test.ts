import { describe, expect, it } from 'vitest';
import { renderCommandRows, renderCommandScreen } from '../../src/desktop/renderer/command-view';

const command = { id: 'C-0001', text: '总结工作区', actor: 'user', status: 'pending', channel: 'legacy', ts: 1000 };

describe('Command screen (UI-4 migration)', () => {
  it('uses ui controls while preserving runtime form/queue selectors and testids', () => {
    const html = renderCommandScreen([command]);
    expect(html).toContain('data-screen="command"');
    expect(html).toContain('data-command-form');
    expect(html).toContain('data-testid="command-note"');
    expect(html).toContain('data-testid="runtime-queue"');
    expect(html).toContain('data-testid="command-input"');
    expect(html).toContain('data-testid="command-actor"');
    expect(html).toContain('c-button--primary');
    expect(html).toContain('data-testid="runtime-submit"');
    expect(html).toContain('data-testid="command-submit"');
    expect(html).toContain('data-command-list');
    expect(html).toContain('data-decisions-entry-count');
    expect(html).toContain('href="#/decisions"');
    expect(html).not.toContain('data-decision-select');
  });

  it('preserves dispatch/retry/slow-leader/truncated hooks in rows', () => {
    const html = renderCommandRows([
      { ...command, id: 'C-0002' },
      { ...command, id: 'C-0003', result: { status: 'failed', attempt: 2, error: { category: 'timeout', message: 'x' } } },
      { ...command, id: 'C-0004', channel: 'runtime', result: { status: 'completed', route: 'delegate', slowLeaderStatus: 'completed', slowLeaderDissent: true, truncated: true, durationMs: 3, sessionId: 's', finishReason: 'completed', resumed: true } },
    ]);
    expect(html).toContain('data-dispatch-command="C-0002"');
    expect(html).toContain('data-retry-command="C-0003"');
    expect(html).toContain('data-slow-review="dissent"');
    expect(html).toContain('data-truncated="true"');
    expect(html).toContain('resumed');
    expect(html).toContain('command-result');
  });
});
