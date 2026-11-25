import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TOOL_STATE, resolveToolsView, agentToolsMarkup, toolDetailFields, toolDetailMarkup,
} from '../../src/desktop/renderer/shell/content/agent-tools.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const TOOLS = 'src/desktop/renderer/shell/content/agent-tools.js';
const JS = 'src/desktop/renderer/shell/content/agent-detail-content.js';
const CSS = 'src/desktop/renderer/shell/shell.css';
const EVIDENCE = 'evidence/AGENT-UI-ANNOTATIONS-001/t0024-agent-tools-display.md';
const rule = (css: string, selector: string): string => {
  const start = css.indexOf(selector);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('}', start) + 1);
};

describe('T-0024 / D-217 four honest overview states', () => {
  const declared = [{ id: 't.read', name: 'read', source: 'declared' }, { id: 't.write', name: 'write' }];

  it('has tools: a non-empty declared array yields PRESENT, a real count and one item per tool', () => {
    const view = resolveToolsView(declared);
    expect(view.state).toBe(TOOL_STATE.PRESENT);
    expect(view.tools.map((tool) => tool.id)).toEqual(['t.read', 't.write']);
    expect(view.message).toBe('Tools · 2');
    const markup = agentToolsMarkup(declared);
    expect(markup).toContain('data-tools-state="present"');
    expect(markup).toContain('data-testid="agent-tools"');
    expect((markup.match(/data-testid="agent-tool-item"/g) ?? []).length).toBe(2);
  });

  it('explicit none: [] is 未声明可调用 tools and is never shown as unknown', () => {
    const view = resolveToolsView([]);
    expect(view.state).toBe(TOOL_STATE.EXPLICIT_NONE);
    expect(view.message).toBe('未声明可调用 tools');
    const markup = agentToolsMarkup([]);
    expect(markup).toContain('data-tools-state="explicit-none"');
    expect(markup).toContain('未声明可调用 tools');
    expect(markup).not.toContain('unknown');
    expect(markup).not.toContain('data-tool-id');
    expect(markup).not.toContain('agent-tool-item');
  });

  it('unknown: a missing or null field is unknown, distinct from none, with zero fabricated chips', () => {
    for (const input of [undefined, null]) {
      const view = resolveToolsView(input);
      expect(view.state).toBe(TOOL_STATE.UNKNOWN);
      expect(view.message).toBe('未声明（unknown）');
      expect(view.tools).toHaveLength(0);
      const markup = agentToolsMarkup(input);
      expect(markup).toContain('data-tools-state="unknown"');
      expect(markup).toContain('未声明（unknown）');
      expect(markup).not.toContain('未声明可调用 tools');
      expect(markup).not.toContain('data-tool-id');
      expect(markup).not.toContain('agent-tool-item');
    }
  });

  it('failed/loading: a read failure is never an empty list nor silently downgraded to unknown', () => {
    const failed = resolveToolsView(declared, 'failed');
    expect(failed.state).toBe(TOOL_STATE.FAILED);
    expect(failed.message).toContain('读取失败');
    expect(failed.tools).toHaveLength(0);
    const loading = resolveToolsView([], 'loading');
    expect(loading.state).toBe(TOOL_STATE.FAILED);
    expect(loading.message).toBe('读取中…');
    const markup = agentToolsMarkup(undefined, 'failed');
    expect(markup).toContain('data-tools-state="failed"');
    expect(markup).not.toContain('data-tool-id');
    expect(markup).not.toContain('未声明（unknown）');
  });

  it('keeps the four states mutually exclusive and unknown !== none', () => {
    const states = [
      resolveToolsView(declared).state,
      resolveToolsView([]).state,
      resolveToolsView(undefined).state,
      resolveToolsView(undefined, 'failed').state,
    ];
    expect(new Set(states).size).toBe(4);
    expect(states[2]).not.toBe(states[1]);
  });
});

describe('T-0024 / D-217 no fabrication', () => {
  it('degrades an absent name to the stable id and never invents an alias', () => {
    const view = resolveToolsView([{ id: 'stable.id' }, 'legacy.id']);
    expect(view.tools.map((tool) => tool.name)).toEqual(['stable.id', 'legacy.id']);
    expect(JSON.stringify(view.tools)).not.toContain('未知工具');
  });

  it('reports absent detail fields as 未记录 and emits no thinking/plan keys', () => {
    const fields = toolDetailFields(null);
    expect(fields.map((field) => field.label)).toEqual(['id', '名称', '描述', '来源', '证据出处']);
    for (const field of fields) expect(field.value).toBe('未记录');
    const serialized = JSON.stringify(fields) + toolDetailMarkup(null);
    for (const fabricated of ['thinking', 'thought', '计划', '推测', '编造', 'mcp:', '/Users/', 'C:\\']) {
      expect(serialized).not.toContain(fabricated);
    }
  });

  it('escapes crafted tool ids/names so data cannot inject markup', () => {
    const markup = agentToolsMarkup([{ id: '<img src=x>', name: '<script>bad()</script>', source: 'declared' }]);
    expect(markup).not.toContain('<script>');
    expect(markup).not.toContain('<img');
    expect(markup).toContain('&lt;script&gt;');
    const detail = toolDetailMarkup({ id: '<img>', name: 'x' });
    expect(detail).not.toContain('<img>');
    expect(detail).toContain('&lt;img&gt;');
  });
});

describe('T-0024 / D-218 click-to-open read-only floating detail', () => {
  const js = read(JS);
  const tools = read(TOOLS);

  it('opens only a real declared tool: no clickable item in unknown/none/failed states', () => {
    for (const input of [undefined, null, []]) {
      expect(resolveToolsView(input).tools).toHaveLength(0);
      expect(agentToolsMarkup(input)).not.toContain('data-tool-id');
    }
    expect(agentToolsMarkup([{ id: 't', name: 'n' }])).toContain('data-tool-id="t"');
  });

  it('the detail window is read-only: no editing, invoking or dispatching controls', () => {
    const markup = toolDetailMarkup({ id: 't', name: 'n', description: 'd', source: 'declared', evidenceRef: 'r' });
    for (const control of ['<button', '<input', '<textarea', 'contenteditable', 'onclick', '派发', '调用']) {
      expect(markup).not.toContain(control);
    }
    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-label="工具详情"');
    expect((markup.match(/class="agent-tool-detail-field"/g) ?? []).length).toBe(5);
  });

  it('wires one portaled, fixed, click-driven overlay with teardown in the new module', () => {
    expect(tools).toContain("portal.dataset.testid = 'agent-tool-detail-portal'");
    expect(tools).toContain('document.body.appendChild(portal);');
    expect(tools).toContain("event.target.closest('button[data-tool-id]')");
    expect(tools).toContain('return show(button);');
    expect(tools).toContain('portal.innerHTML = toolDetailMarkup(tool);');
    expect(tools).toContain('popover.style.top');
    expect(tools).toContain('popover.style.left');
    expect(tools).toContain("document.addEventListener('keydown', onKeydown)");
    expect(tools).toContain('hide(); portal.remove();');
  });

  it('mounts exactly once from the overview pane and tears down with the pane', () => {
    expect(js).toContain("import { agentToolsMarkup, mountToolDetail } from './agent-tools.js';");
    expect(js).toContain('${agentToolsMarkup(node.tools)}');
    expect(js).toContain('mountToolDetail(element, () => node.tools)');
    expect(js).toContain('stopToolDetail?.();');
    expect(js).toContain('const stopToolDetail = mountToolDetail(');
  });

  it('renders tools in the Overview panel only, after fields and before the session panel', () => {
    const idx = js.indexOf('${agentToolsMarkup(node.tools)}');
    expect(idx).toBeGreaterThan(js.indexOf('<div data-agent-detail-panel="overview">'));
    expect(idx).toBeLessThan(js.indexOf('${sessionMarkup(isLead)}'));
    expect(js.indexOf('${agentToolsMarkup(node.tools)}')).toBe(js.lastIndexOf('${agentToolsMarkup(node.tools)}'));
  });

  it('portaled popover is opaque, above the history overlay and out of layout flow', () => {
    const css = read(CSS);
    const detail = rule(css, '.agent-tool-detail {');
    expect(detail).toContain('position: fixed');
    expect(detail).toContain('z-index: 42');
    expect(detail).toContain('background: var(--color-bg-raised)');
    expect(detail).not.toMatch(/background:\s*(transparent|rgba|hsla|color-mix)/);
    expect(detail).toContain('pointer-events: none');
    expect(rule(css, '.agent-tool-detail-portal {')).toContain('display: contents');
    expect(rule(css, '.agent-tools-list {')).toContain('flex-wrap: wrap');
  });
});

describe('T-0024 preserves D-204..D-220', () => {
  const js = read(JS);
  const css = read(CSS);

  it('keeps hidden edges, session-only history/result and natural reply flow', () => {
    expect(js).not.toContain('class="detail-edges"');
    expect(js).toContain('detailHeaderMarkup(detailKind)');
    expect(js).toContain('historyBar.hidden = !isSessionDetail(kind)');
    expect(js).toContain('resultBand.hidden = !isSessionDetail(kind)');
    expect(js).toContain('closeSessionHistory?.()');
    expect(js).toContain("postRuntimeMessage({ text, actor: 'user' })");
    expect(css).toMatch(/\.agent-command-result\s*\{[^}]*overflow-wrap: anywhere/);
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*max-height\s*:/);
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*overflow\s*:/);
  });

  it('introduces no tools backend, protocol architecture or fourth tab', () => {
    const tools = read(TOOLS);
    for (const forbidden of ['fetch(', 'api.', '/api/tools', 'CustomEvent', 'MCP', 'mcp:']) {
      expect(tools).not.toContain(forbidden);
    }
    expect(js).toContain("const DETAIL_TABS = [['overview', '概览'], ['session', '会话'], ['files', '文件引用']];");
  });
});

describe('T-0024 line budgets and evidence (L12 / L10)', () => {
  it('new module ≤300, content pane ≤267, shell.css ≤1998, test ≤400', () => {
    expect(lineCount(TOOLS)).toBeLessThanOrEqual(300);
    expect(lineCount(JS)).toBeLessThanOrEqual(267);
    expect(lineCount(CSS)).toBeLessThanOrEqual(1998);
    expect(lineCount('tests/unit/t0024-agent-tools-display.test.ts')).toBeLessThanOrEqual(400);
  });

  it('evidence records the four states, no fabrication and the unmarked task status', () => {
    const evidence = read(EVIDENCE);
    for (const token of ['D-217', 'D-218', 'unknown', '未记录', '不生成', '未标记 complete']) {
      expect(evidence).toContain(token);
    }
  });
});
