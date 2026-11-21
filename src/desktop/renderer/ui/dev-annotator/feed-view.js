/** UI-53/task-153 dev annotator 统一 Feed 视图：annotations + traces 合并、按时间排序、轨迹可展开。 */
import { escapeHtml } from '../../render-utils.js';
import { traceStepSummary } from './trace-model.js';

export function feedTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString('zh-CN', { hour12: false });
}

function itemTime(item) {
  return String(item.kind === 'trace' ? item.trace?.startedAt : item.annotation?.createdAt ?? item.annotation?.updatedAt ?? '');
}

/** 未关联到已加载 trace 的批注单独成行；已关联的批注只作为轨迹子项。 */
export function buildFeedItems(annotations = [], traces = []) {
  const traceIds = new Set(traces.map((trace) => trace.id));
  const items = [];
  for (const annotation of annotations) {
    if (annotation?.traceId && traceIds.has(annotation.traceId)) continue;
    items.push({ kind: 'annotation', id: annotation.id, annotation });
  }
  for (const trace of traces) items.push({ kind: 'trace', id: trace.id, trace });
  return items.sort((left, right) => itemTime(right).localeCompare(itemTime(left)) || String(left.id).localeCompare(String(right.id)));
}

/** 轨迹的步骤批注：按 stepId 分组，未知 stepId 放入 unlinked，仍作为轨迹子项。 */
export function groupTraceAnnotations(annotations = [], traceId) {
  const byStep = new Map();
  const unlinked = [];
  for (const annotation of annotations) {
    if (annotation?.traceId !== traceId) continue;
    if (annotation.stepId) {
      if (!byStep.has(annotation.stepId)) byStep.set(annotation.stepId, []);
      byStep.get(annotation.stepId).push(annotation);
    } else {
      unlinked.push(annotation);
    }
  }
  return { byStep, unlinked };
}

function annotationMeta(annotation, traceKnown) {
  const parts = [annotation.note || annotation.text || ''];
  if (annotation.status === 'resolved') parts.push('· resolved');
  if (annotation.bugPoint) parts.push('· BUG');
  if (annotation.traceId && !traceKnown) parts.push(`· trace ${String(annotation.traceId).slice(0, 32)}${annotation.stepId ? `#${annotation.stepId}` : ''}`);
  if (String(annotation.id).startsWith('local-')) parts.push('· 未同步');
  return parts.filter(Boolean).join(' ');
}

function actions(annotation) {
  return `<div class="feed-ops">
    <button type="button" data-act="edit" data-id="${escapeHtml(annotation.id)}">编辑</button>
    <button type="button" data-act="resolve" data-id="${escapeHtml(annotation.id)}">Resolve</button>
    <button class="danger" type="button" data-act="delete" data-id="${escapeHtml(annotation.id)}">删除</button>
  </div>`;
}

function annotationRow(annotation, { child = false, index = 0, traceKnown = false } = {}) {
  const resolved = annotation.status === 'resolved';
  const kind = child ? '批注' : '批注';
  return `<div class="feed-item feed-annotation${resolved ? ' is-resolved' : ''}${child ? ' is-child' : ''}" data-feed-item data-kind="annotation" data-annotation-id="${escapeHtml(annotation.id)}">
    <div class="feed-head"><span class="feed-kind">${kind}</span><span class="feed-title">#${index + 1} ${escapeHtml(annotation.selector || '')}</span><span class="feed-time">${escapeHtml(feedTime(annotation.createdAt || annotation.updatedAt))}</span></div>
    <div class="feed-note">${escapeHtml(annotationMeta(annotation, traceKnown))}</div>
    ${actions(annotation)}
  </div>`;
}

function stateLine(step) {
  if (!step?.state) return '';
  const pages = step.state.pages.map((page) => `${page.type ?? '?'}:${page.identity || '-'}`).join(' | ');
  return `${escapeHtml(step.state.mainKind)}${step.state.activeSide ? ` · ${escapeHtml(step.state.activeSide)}` : ''}${pages ? ` · ${escapeHtml(pages)}` : ''}`;
}

function stepRow(step, trace, annotations, annotationIndex) {
  const related = annotations.filter((annotation) => annotation.traceId === trace.id && annotation.stepId === step.id);
  return `<div class="feed-step" data-step-id="${escapeHtml(step.id)}">
    <div class="feed-step-head"><span class="feed-seq">#${step.seq}</span><span class="feed-step-kind">${escapeHtml(step.kind)}</span><span class="feed-time">${escapeHtml(feedTime(step.ts))}</span></div>
    <div class="feed-step-target">${escapeHtml(step.target?.testid || step.target?.text || step.target?.selector || traceStepSummary(step))}</div>
    <div class="feed-step-state">${stateLine(step)}</div>
    <div class="feed-step-route">${escapeHtml(step.route || '')}</div>
    <button class="feed-annotate" type="button" data-step-annotate="${escapeHtml(step.id)}" data-trace-id="${escapeHtml(trace.id)}">在此步加批注</button>
    ${related.map((annotation) => annotationRow(annotation, { child: true, index: annotationIndex.get(annotation.id) ?? 0, traceKnown: true })).join('')}
  </div>`;
}

function traceRow(trace, annotations, annotationIndex, expanded) {
  const related = annotations.filter((annotation) => annotation.traceId === trace.id);
  const groups = groupTraceAnnotations(annotations, trace.id);
  const steps = trace.steps.slice(0, 200);
  const stepAnnotations = steps.reduce((count, step) => count + (groups.byStep.get(step.id)?.length ?? 0), 0);
  return `<div class="feed-item feed-trace${expanded ? ' is-open' : ''}" data-feed-item data-kind="trace" data-trace-id="${escapeHtml(trace.id)}">
    <div class="feed-trace-head">
      <button class="feed-trace-toggle" type="button" data-trace-toggle="${escapeHtml(trace.id)}" aria-expanded="${expanded}">
        <span class="feed-kind">轨迹</span>
        <span class="feed-title">${escapeHtml(feedTime(trace.startedAt))} · ${trace.steps.length} 步${trace.truncated ? ' · 已截断' : ''}${related.length ? ` · ${related.length} 条批注` : ''}</span>
        <span class="feed-chevron" aria-hidden="true">${expanded ? '▾' : '▸'}</span>
      </button>
      <button class="danger feed-trace-delete" type="button" data-trace-delete="${escapeHtml(trace.id)}" title="删除整条轨迹及其关联批注">删除轨迹</button>
    </div>
    <div class="feed-sub">${escapeHtml(trace.id)}${stepAnnotations ? ` · 步骤批注 ${stepAnnotations}` : ''}</div>
    ${expanded ? `<div class="feed-trace-actions"><button class="danger" type="button" data-trace-delete="${escapeHtml(trace.id)}">删除整条轨迹及其关联批注</button></div>` : ''}
    ${expanded ? `<div class="feed-steps">
      ${steps.map((step) => stepRow(step, trace, annotations, annotationIndex)).join('')}
      ${groups.unlinked.length ? `<div class="feed-trace-orphans"><div class="feed-step-head">轨迹级批注</div>${groups.unlinked.map((annotation) => annotationRow(annotation, { child: true, index: annotationIndex.get(annotation.id) ?? 0, traceKnown: true })).join('')}</div>` : ''}
    </div>` : ''}
  </div>`;
}

export function renderFeed({ annotations = [], traces = [], expandedTraceIds = new Set(), recording = false, draftSteps = 0 } = {}) {
  const annotationIndex = new Map(annotations.map((annotation, index) => [annotation.id, index]));
  const items = buildFeedItems(annotations, traces);
  const live = recording ? `<div class="feed-item feed-trace is-live" data-feed-item data-kind="trace"><div class="feed-trace-head"><span class="feed-kind">轨迹</span><span class="feed-title">录制中 · ${draftSteps} 步</span></div></div>` : '';
  if (!items.length && !live) return '<div class="hint feed-empty">还没有批注或轨迹。Alt+Shift+A 点选；点击“轨迹”开始记录。</div>';
  return `<div class="feed">${live}${items.map((item) => (item.kind === 'trace'
    ? traceRow(item.trace, annotations, annotationIndex, expandedTraceIds.has?.(item.trace.id) === true)
    : annotationRow(item.annotation, { index: annotationIndex.get(item.annotation.id) ?? 0, traceKnown: false }))).join('')}</div>`;
}
