import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const read = (file) => readFileSync(path.join(repoRoot, 'src', file), 'utf8');
const feedView = read('desktop/renderer/ui/dev-annotator/feed-view.js');
const feedStyle = read('desktop/renderer/ui/dev-annotator/trace-style.js');
const controller = read('desktop/renderer/ui/dev-annotator/trace-controller.js');
const annotator = read('desktop/renderer/dev-annotator.js');
const traceStore = read('daemon/annotations/dev-trace-store.ts');
const annotationStore = read('daemon/annotations/dev-annotation-store.ts');
const traceRoutes = read('daemon/annotations/dev-trace-routes.ts');
const fileContent = read('desktop/renderer/shell/content/file-content.js');
const shellCss = read('desktop/renderer/shell/shell.css');

describe('task-157 File header 与轨迹删除', () => {
  it('FilePage 不再渲染主内容 content-header，通用规则覆盖 Agent/Architecture/File', () => {
    expect(fileContent).not.toContain('content-header');
    expect(fileContent).not.toContain('content-title--file');
    expect(shellCss).not.toContain('.content-header');
    expect(shellCss).not.toContain('.content-heading');
    expect(fileContent).toContain('data-testid="file-code"');
  });

  it('trace 行和展开面板都有带确认的删除入口与样式', () => {
    expect(feedView.match(/data-trace-delete=/g)?.length).toBe(2);
    expect(feedView).toContain('删除轨迹');
    expect(feedView).toContain('删除整条轨迹及其关联批注');
    expect(feedStyle).toContain('.feed-trace-delete');
    expect(feedStyle).toContain('.feed-trace-actions');
    expect(controller).toContain("window.confirm('删除整条轨迹及其关联批注");
    expect(controller).toContain("method: 'DELETE'");
    expect(controller).toContain('onTraceDeleted');
    expect(controller).toContain('removeTraceOutbox');
    expect(controller).toContain('TRACES_API');
  });

  it('轨迹删除后清理本地 trace/批注缓存与 outbox，刷新不会复活', () => {
    expect(annotator).toContain('clearDeletedTrace');
    expect(annotator).toContain('annotation.traceId !== traceId');
    expect(annotator).toContain('operation.body?.traceId !== traceId');
    expect(annotator).toContain('state.outbox = state.outbox.filter');
    expect(annotator).toContain('writeCache');
    expect(annotator).toContain('scheduleMarkers()');
    expect(annotator).toContain('syncStatus()');
    expect(controller).toContain('traces = traces.filter((candidate) => candidate.id !== traceId)');
    expect(controller).toContain('onTraceDeleted(traceId');
  });

  it('后端 append-only tombstone + 批注级联 soft-delete + DELETE 路由', () => {
    expect(traceStore).toContain('chorus/dev-trace-tombstone/v1');
    expect(traceStore).toContain('deletedTraceIds');
    expect(traceStore).toContain('appendFileSync(this.tracesFile, `${JSON.stringify(tombstone)}');
    expect(traceStore).toContain('alreadyDeleted');
    expect(annotationStore).not.toContain('deleteByTraceId');
    expect(annotationStore).toContain('parseStatus(patch.status)');
    expect(traceRoutes).toContain("options.method !== 'DELETE'");
    expect(traceRoutes).toContain('annotations.update(annotation.id');
    expect(traceRoutes).toContain('deletedAnnotationIds');
  });
});
