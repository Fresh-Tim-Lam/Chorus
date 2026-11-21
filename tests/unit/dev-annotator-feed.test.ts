import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildFeedItems, groupTraceAnnotations, renderFeed } from '../../src/desktop/renderer/ui/dev-annotator/feed-view.js';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const style = readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', 'ui', 'dev-annotator', 'trace-style.js'), 'utf8');

const annotation = (id, createdAt, extra = {}) => ({ id, selector: `button.${id}`, note: `note ${id}`, createdAt, updatedAt: createdAt, status: 'open', ...extra });
const trace = (id, startedAt, steps = 2) => ({
  id,
  startedAt,
  endedAt: startedAt,
  durationMs: 1000,
  steps: Array.from({ length: steps }, (_, index) => ({ id: `step-${index + 1}`, seq: index + 1, ts: startedAt, kind: index === 0 ? 'start' : 'click', route: '#/workspace', target: { selector: 'button', testid: 'agent-lead', text: '' }, state: null })),
});

describe('task-153 unified dev feed', () => {
  it('merges annotations and traces into one time-sorted DevItem feed', () => {
    const items = buildFeedItems([
      annotation('ann-old', '2026-11-21T04:00:00.000Z'),
      annotation('ann-new', '2026-11-21T04:02:00.000Z'),
    ], [trace('trace-mid', '2026-11-21T04:01:00.000Z')]);
    expect(items.map((item) => `${item.kind}:${item.id}`)).toEqual(['annotation:ann-new', 'trace:trace-mid', 'annotation:ann-old']);
  });

  it('keeps trace-linked annotations out of top-level rows and groups them by step', () => {
    const linked = annotation('ann-step', '2026-11-21T04:00:00.000Z', { traceId: 'trace-1', stepId: 'step-2', bugPoint: true });
    const orphan = annotation('ann-orphan', '2026-11-21T04:00:01.000Z', { traceId: 'trace-1' });
    const plain = annotation('ann-plain', '2026-11-21T04:00:02.000Z');
    const items = buildFeedItems([linked, orphan, plain], [trace('trace-1', '2026-11-21T04:00:00.000Z')]);
    expect(items.map((item) => `${item.kind}:${item.id}`)).toEqual(['annotation:ann-plain', 'trace:trace-1']);
    const grouped = groupTraceAnnotations([linked, orphan, plain], 'trace-1');
    expect(grouped.byStep.get('step-2')?.map((item) => item.id)).toEqual(['ann-step']);
    expect(grouped.unlinked.map((item) => item.id)).toEqual(['ann-orphan']);
  });

  it('renders collapsed trace rows and expands steps with child annotations and actions', () => {
    const annotations = [annotation('ann-step', '2026-11-21T04:00:00.000Z', { traceId: 'trace-1', stepId: 'step-2', bugPoint: true }), annotation('ann-plain', '2026-11-21T04:00:02.000Z')];
    const traces = [trace('trace-1', '2026-11-21T04:01:00.000Z')];
    const collapsed = renderFeed({ annotations, traces });
    expect(collapsed).toContain('data-kind="annotation"');
    expect(collapsed).toContain('data-kind="trace"');
    expect(collapsed).toContain('data-trace-toggle="trace-1"');
    expect(collapsed).toContain('data-trace-delete="trace-1"');
    expect(collapsed).not.toContain('data-step-id="step-2"');
    const expanded = renderFeed({ annotations, traces, expandedTraceIds: new Set(['trace-1']) });
    expect(expanded).toContain('data-step-id="step-2"');
    expect(expanded).toContain('data-step-annotate="step-1"');
    expect(expanded).toContain('data-annotation-id="ann-step"');
    expect(expanded).toContain('is-child');
    expect(expanded).toContain('BUG');
    expect(expanded).toContain('data-act="edit"');
    expect(expanded).toContain('data-act="resolve"');
    expect(expanded).toContain('data-act="delete"');
    expect(expanded).toContain('在此步加批注');
    expect(expanded).toContain('data-trace-delete="trace-1"');
    expect(expanded).toContain('删除整条轨迹及其关联批注');
  });

  it('renders a live recording trace row and never shows two separate list sections', () => {
    const live = renderFeed({ annotations: [], traces: [], recording: true, draftSteps: 3 });
    expect(live).toContain('data-kind="trace"');
    expect(live).toContain('录制中 · 3 步');
    expect(renderFeed({ annotations: [], traces: [] })).toContain('还没有批注或轨迹');
  });

  it('defines a thin custom scrollbar for every scrollable shadow-DOM area', () => {
    expect(style).toContain('*::-webkit-scrollbar');
    expect(style).toContain('width: 3px');
    expect(style).toContain('height: 3px');
    expect(style).toContain('::-webkit-scrollbar-thumb');
    expect(style).toContain('::-webkit-scrollbar-track');
    expect(style).not.toContain('overflow: scroll');
  });
});
