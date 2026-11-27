import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BINDING_STATE, REASON_CODE, REASON_DISPLAY, REASON_STATE,
} from '../../src/desktop/renderer/shell/content/agent-bindings.js';
import {
  POPOVER_STATE, HOVER_CLOSE_MS, buildToolsView, groupModel, countTools, countLabel,
  agentToolsUiMarkup, groupItemsMarkup, agentToolsPlaceholderMarkup, toolDetailMarkup,
} from '../../src/desktop/renderer/shell/content/agent-tools-ui.js';
import {
  createAccordionState, accordionMarkup, toggleGroup, focusSnapshot, restoreFocus,
} from '../../src/desktop/renderer/shell/content/popover/tools/accordion.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const MODULE = 'src/desktop/renderer/shell/content/agent-tools-ui.js';
const PANE = 'src/desktop/renderer/shell/content/agent-detail-content.js';
const CSS = 'src/desktop/renderer/shell/shell.css';
const POPOVER = 'src/desktop/renderer/shell/content/popover/';
const popoverSrc = (name: string): string => read(`${POPOVER}${name}`);
const store = JSON.parse(read('team/agent-bindings.json'));
const registry = JSON.parse(read('team/tools.json'));
const AGENT_ID = 'agent.fixture.lead';
const binding = (entry: any): any => ({ ...store, agents: { [AGENT_ID]: entry } });
const approve = (id: string) => ({ state: 'approved', decisionRef: `test/decision/${id}`, ts: '2026-11-26T00:00:00Z' });
const presentView = (toolIds: string[], approvals: Record<string, any> = {}) => buildToolsView(AGENT_ID, { store: binding({ toolIds, approvals }), registry });

describe('T-0031 / D-234 count semantics', () => {
  it('derives Tools.3.4 from the D-234 example (3 top-level buttons, 4 deduped leaves)', () => {
    const view = presentView(['primitive.read', 'chorus.evidence', 'chorus.task.create'], { 'chorus.task.create': approve('chorus.task.create') });
    expect(view.state).toBe(BINDING_STATE.PRESENT);
    expect(groupModel(view, registry).map((g: any) => g.id)).toEqual(['primitive.read', 'chorus.evidence', 'chorus.task']);
    expect(countTools(view, registry)).toEqual({ groups: 3, items: 4 });
    expect(countLabel(view, registry)).toBe('Tools.3.4');
  });

  it('counts ALL coarse expanded children once, deduping a leaf bound both ways', () => {
    const view = presentView(['chorus.evidence', 'chorus.evidence.read']);
    expect(countTools(view, registry)).toEqual({ groups: 1, items: 2 });
    expect(new Set(view.leafIds).size).toBe(2);
    const groups = groupModel(view, registry);
    expect(groups[0].leaves).toEqual(['chorus.evidence.read', 'chorus.evidence.append']);
    expect(countLabel(view, registry)).toBe('Tools.1.2');
  });

  it('puts a fine-only binding under its parent group with a single item', () => {
    const view = presentView(['chorus.task.create'], { 'chorus.task.create': approve('chorus.task.create') });
    expect(groupModel(view, registry).map((g: any) => g.id)).toEqual(['chorus.task']);
    expect(countTools(view, registry)).toEqual({ groups: 1, items: 1 });
  });

  it('is selection-independent: counts never depend on which group is open', () => {
    const view = presentView(['primitive.read', 'chorus.evidence']);
    const before = countTools(view, registry);
    const groups = groupModel(view, registry);
    for (const group of groups) expect(groupItemsMarkup(group, registry)).toBeTruthy();
    expect(countTools(view, registry)).toEqual(before);
    expect(countLabel(view, registry)).toBe('Tools.2.3');
  });

  it('explicit-none is Tools.0.0; unknown and failed carry no numeric count', () => {
    const none = buildToolsView(AGENT_ID, { store: binding({ toolIds: [] }), registry });
    expect(countLabel(none, registry)).toBe('Tools.0.0');
    const unknown = buildToolsView(AGENT_ID, { store, registry });
    expect(unknown.state).toBe(BINDING_STATE.UNKNOWN);
    expect(countTools(unknown, registry)).toBeNull();
    expect(countLabel(unknown, registry)).toContain('Tools.unknown');
    expect(countLabel(unknown, registry)).not.toContain('Tools.0.0');
    const failed = buildToolsView(AGENT_ID, { loadState: 'failed' });
    expect(countTools(failed, registry)).toBeNull();
    expect(countLabel(failed, registry)).not.toMatch(/Tools\.\d+\.\d+/);
  });
});

describe('T-0031 / D-256 single-container accordion behavior', () => {
  const view = presentView(['primitive.read', 'chorus.evidence']);
  const markup = agentToolsUiMarkup(view, registry);

  it('renders top-level group/tool buttons in one container, regions collapsed by default', () => {
    expect(markup).toContain('data-tools-state="present"');
    for (const stale of ['agent-tools-columns', 'agent-tools-left', 'agent-tools-right', 'agent-tools-groups']) {
      expect(markup).not.toContain(stale);
    }
    expect(markup).toContain('data-testid="agent-tool-buttons"');
    expect((markup.match(/data-testid="agent-tool-group"/g) ?? []).length).toBe(1);
    expect((markup.match(/data-testid="agent-tool-item"/g) ?? []).length).toBe(3); // 1 top-level tool + 2 fine leaves
    expect(markup).toContain('data-tool-id="primitive.read"');
    expect(markup).toMatch(/data-testid="agent-tool-group"[^>]*aria-expanded="false"[^>]*aria-controls="agent-tools-region-1-0 agent-tools-region-1-1"/);
    expect(markup).toContain('id="agent-tools-region-1-0"');
    expect(markup).toContain('id="agent-tools-region-1-1"');
    expect(markup).not.toMatch(/data-testid="agent-tools-right">[^<]*data-tool-id/);
  });

  it('emits fine items as hidden direct buttons, each with a stable tool id', () => {
    const group = groupModel(view, registry).find((g: any) => g.id === 'chorus.evidence');
    const items = groupItemsMarkup(group, registry);
    expect(items).toContain('data-tool-id="chorus.evidence.read"');
    expect(items).toContain('data-tool-id="chorus.evidence.append"');
    expect(items).not.toContain('data-tool-group');
    expect(items).not.toContain('<div');
    expect(items).toContain('data-tool-region="chorus.evidence"');
    expect(groupItemsMarkup(undefined, registry)).toBe('');
  });

  it('never emits clickable tool items or two-column carriers in a non-present state', () => {
    for (const input of [
      buildToolsView(AGENT_ID, { store, registry }),
      buildToolsView(AGENT_ID, { store: binding({ toolIds: [] }), registry }),
      buildToolsView(AGENT_ID, { loadState: 'failed' }),
    ]) {
      const rendered = agentToolsUiMarkup(input, registry);
      expect(rendered).not.toContain('data-tool-id');
      expect(rendered).not.toContain('data-tool-group');
      expect(rendered).not.toContain('agent-tools-columns');
      expect(rendered).not.toContain('agent-tools-right');
    }
  });

  it('escapes crafted ids and names; placeholder is honest while loading', () => {
    const crafted = presentView(['<img src=x>']);
    expect(agentToolsUiMarkup(crafted, registry)).not.toContain('<img');
    expect(agentToolsPlaceholderMarkup()).toContain('data-testid="agent-tools-failed"');
    expect(agentToolsPlaceholderMarkup()).toContain('工具读取中…');
    expect(agentToolsPlaceholderMarkup()).not.toContain('agent-tools-columns');
  });
});

describe('T-0031 / R21.2 six reason codes and state exclusivity', () => {
  const cases = [
    buildToolsView(AGENT_ID, { loadState: 'failed' }),
    buildToolsView(AGENT_ID, { store, registry }),
    buildToolsView(AGENT_ID, { store: binding({ toolIds: ['primitive.read'] }), registry: null }),
    presentView(['not.in.registry']),
    presentView(['chorus.task.create']),
    buildToolsView(AGENT_ID, { store: binding({ toolIds: ['chorus.decision.create'], approvals: { 'chorus.decision.create': { state: 'revoked', decisionRef: 'test/decision/x' } } }), registry }),
  ];

  it('reaches all six closed reason codes with the matching honest state', () => {
    expect(cases.map((view: any) => view.reason)).toEqual([
      REASON_CODE.READ_FAILED, REASON_CODE.BINDING_ABSENT, REASON_CODE.REGISTRY_NOT_LOADED,
      REASON_CODE.BINDING_ID_UNRESOLVED, REASON_CODE.BINDING_NOT_APPROVED, REASON_CODE.BINDING_REVOKED,
    ]);
    for (const view of cases) expect(REASON_STATE[(view as any).reason]).toBe((view as any).state);
  });

  it('distinguishes unapproved/revoked from unresolved in fixed display strings', () => {
    expect(REASON_DISPLAY.BINDING_NOT_APPROVED).toBe('绑定未获批准');
    expect(REASON_DISPLAY.BINDING_REVOKED).toBe('绑定已撤销');
    expect(REASON_DISPLAY.BINDING_ID_UNRESOLVED).toBe('绑定 ID 未解析：');
    for (const code of [REASON_CODE.BINDING_NOT_APPROVED, REASON_CODE.BINDING_REVOKED]) {
      expect(REASON_DISPLAY[code]).not.toContain('未解析');
    }
    expect(cases[4].message).toBe('绑定未获批准');
    expect(cases[5].message).toBe('绑定已撤销');
  });

  it('shows the reason in the single container without fabricating a tool or a numeric count', () => {
    const rendered = agentToolsUiMarkup(cases[1], registry);
    expect(rendered).toContain('data-testid="agent-tools-reason"');
    expect(rendered).toContain(REASON_DISPLAY.BINDING_ABSENT);
    expect(rendered).not.toContain('data-tool-id');
    expect(rendered).not.toContain('Tools.0.0');
  });

  it('four states are mutually exclusive and there is no fifth state', () => {
    const all = [
      ...cases,
      buildToolsView(AGENT_ID, { store: binding({ toolIds: [] }), registry }),
      presentView(['primitive.read']),
    ];
    expect(new Set(all.map((view: any) => view.state))).toEqual(new Set(Object.values(BINDING_STATE)));
    expect(Object.values(BINDING_STATE)).toHaveLength(4);
    for (const view of all) {
      const rendered = agentToolsUiMarkup(view, registry);
      const states = Object.values(BINDING_STATE).filter((state) => rendered.includes(`data-tools-state="${state}"`));
      expect(states).toHaveLength(1);
    }
  });

  it('high-risk group binding approval is derived from expanded children', () => {
    const unapproved = presentView(['chorus.decision']);
    expect(unapproved.state).toBe(BINDING_STATE.UNKNOWN);
    expect(unapproved.reason).toBe(REASON_CODE.BINDING_NOT_APPROVED);
    const approved = presentView(['chorus.decision'], { 'chorus.decision.create': approve('chorus.decision.create') });
    expect(approved.state).toBe(BINDING_STATE.PRESENT);
    expect(approved.leafIds).toContain('chorus.decision.create');
    expect(approved.leafIds).toContain('chorus.decision.wait');
    expect(countTools(approved, registry)).toEqual({ groups: 1, items: 2 });
  });
});

describe('T-0031/D-236 / read-only popover delegated to content/popover (T-0040)', () => {
  const src = read(MODULE);
  const controller = popoverSrc('controller.js');
  const markup = popoverSrc('markup.js');
  const stateSrc = popoverSrc('state.js');

  it('has exactly the five vocabulary words and Covenant hover delay', () => {
    expect(Object.values(POPOVER_STATE)).toEqual(['hover', 'unpinned', 'pinned', 'minimized', 'resizable']);
    expect(HOVER_CLOSE_MS).toBe(120);
    expect(src).toContain('`clicked` folds into unpinned');
  });

  it('is a single process-level portal that survives pane teardown', () => {
    expect(popoverSrc('manager.js')).toContain('document.body.appendChild(portal);');
    expect(controller).toContain("import { createWindowManager } from './manager.js';");
    expect(src).toContain('if (app) return app;');
    expect(src).toContain('pane teardown never removes it');
    expect(src).toContain('stop: () => {');
    for (const forbidden of ['localStorage', 'sessionStorage', 'indexedDB']) {
      expect(src).not.toContain(forbidden);
      expect(controller).not.toContain(forbidden);
    }
  });

  it('exposes lifecycle state and resizable as a capability in the Covenant window markup', () => {
    expect(markup).toContain('data-popover-state="${mode}"');
    expect(markup).toContain('data-popover-resizable="${state.resizable ? \'true\' : \'false\'}"');
    expect(markup).toContain('data-popover-action="pin"');
    expect(markup).toContain('data-popover-action="minimize"');
    expect(markup).toContain('aria-pressed="${pinned}"');
    expect(popoverSrc('window-node.js')).toContain("addEventListener('pointerenter'");
    expect(popoverSrc('manager.js')).toContain('cancelClose(');
    // L13: no singleton fields / legacy show(tool,trigger,boolean) path survive in the thin controller.
    for (const stale of ['windowNode', 'lastTrigger', 'returnFocus =', 'occupied', 'show(tool, trigger', 'const show =']) {
      expect(controller).not.toContain(stale);
    }
    expect(stateSrc).toContain('POPOVER_STATE.HOVER');
    expect(stateSrc).toContain('POPOVER_STATE.PINNED');
    expect(stateSrc).toContain('POPOVER_STATE.MINIMIZED');
    expect(read(CSS)).not.toContain('resize: both'); // D-237/L13: native resize removed, no shim
  });

  it('the detail body is read-only: no approval writer, invocation or dispatch control', () => {
    const detail = toolDetailMarkup({ id: 'chorus.decision.create', name: 'decision.create', kind: 'chorus-wrapped', granularity: 'operation', riskLevel: 'high', verification: 'declared', evidenceRef: 'docs/design/0029-tool-registry.md' });
    expect(detail).toContain('data-testid="agent-tool-detail-body"');
    expect(detail.match(/class="cvn-kv"/g)).toHaveLength(5); // D-248: five declared rows only
    expect(detail).toContain('agent 用法（声明）');
    expect(detail).not.toContain('declared（声明，非运行验证）'); // L13: legacy 验证 row retired
    for (const control of ['<button', '<input', '<textarea', 'contenteditable', 'onclick', '批准', '调用', '派发']) {
      expect(detail).not.toContain(control);
    }
    for (const forbidden of ['localStorage', 'approve(', 'dispatch(', 'writeFile(']) {
      expect(src).not.toContain(forbidden);
      expect(markup).not.toContain(forbidden);
    }
  });
});

describe('T-0061 / D-256 accordion state, aria and focus (R35)', () => {
  const view = presentView(['primitive.read', 'chorus.evidence', 'chorus.task.create'], {
    'chorus.task.create': approve('chorus.task.create'),
  });
  const groups = groupModel(view, registry);
  const fakeNode = (attrs: Record<string, string>) => ({
    attrs, hidden: false, focused: false,
    getAttribute(name: string) { return this.attrs[name] ?? null; },
    setAttribute(name: string, value: string) { this.attrs[name] = value; },
    contains(other: any) { return other === this; },
    focus() { this.focused = true; if (globalThis.document) (globalThis.document as any).activeElement = this; },
  });
  const fakeHost = () => {
    const groupButtons = groups.map((g: any) => fakeNode({ 'data-tool-group': g.id, 'aria-expanded': 'false' }));
    const fineButtons = groups.flatMap((g: any) => g.granularity === 'atomic' ? [] : g.leaves.map((id: string) => fakeNode({ 'data-tool-id': id, 'data-tool-region': g.id })));
    const toolButtons = [fakeNode({ 'data-tool-id': 'primitive.read' })];
    const host = {
      querySelectorAll(selector: string) {
        if (selector === '[data-tool-region]') return fineButtons;
        if (selector === '[data-tool-group]') return groupButtons;
        if (selector === '[data-tool-group], [data-tool-id]') return [...groupButtons, ...toolButtons, ...fineButtons];
        return [];
      },
      contains: (node: any) => [...groupButtons, ...fineButtons, ...toolButtons].includes(node),
      focus() { (this as any).focused = true; },
    };
    return { host, groupButtons, fineButtons, toolButtons };
  };
  const at = (id: string) => groups.findIndex((g: any) => g.id === id);

  it('starts fully collapsed with D-234 leaf-count badges and unique controlled regions', () => {
    const state = createAccordionState();
    expect(state.expandedGroupId).toBeNull();
    const markup = accordionMarkup(groups, registry, state);
    expect(markup).not.toContain('aria-expanded="true"');
    expect(markup).toContain('aria-label="evidence，2 项"');
    expect(markup).toContain('aria-label="task，1 项"');
    // D-260: visible badge is numeric only; the full readable count stays in aria-label.
    expect(markup).toContain('<span class="agent-tool-badge" aria-hidden="true">2</span>');
    expect(markup).not.toMatch(/class="agent-tool-badge"[^>]*>\d+\s*项/);
    expect(markup).not.toContain('<div id="agent-tools-region');
    expect((markup.match(/class="agent-tool-item agent-tool-fine"/g) ?? []).length).toBe(3);
    expect((markup.match(/ hidden title=/g) ?? []).length).toBe(3);
    expect(markup).toContain('id="agent-tools-region-1-0"');
    expect(markup).toContain('id="agent-tools-region-2-0"');
  });

  it('switching groups expands one, collapses the other, and a same-group click collapses', () => {
    const original = globalThis.document;
    (globalThis as any).document = { activeElement: null };
    try {
      const state = createAccordionState();
      const { host, groupButtons, fineButtons } = fakeHost();
      const fineOf = (id: string) => fineButtons.filter((n: any) => n.getAttribute('data-tool-region') === id);
      toggleGroup(host as any, state, 'chorus.evidence');
      expect(state.expandedGroupId).toBe('chorus.evidence');
      expect(groupButtons[at('chorus.evidence')].getAttribute('aria-expanded')).toBe('true');
      expect(fineOf('chorus.evidence').every((n: any) => !n.hidden)).toBe(true);
      expect(fineOf('chorus.task').every((n: any) => n.hidden)).toBe(true);
      toggleGroup(host as any, state, 'chorus.task');
      expect(state.expandedGroupId).toBe('chorus.task');
      expect(fineOf('chorus.evidence').every((n: any) => n.hidden)).toBe(true);
      expect(fineOf('chorus.task').every((n: any) => !n.hidden)).toBe(true);
      toggleGroup(host as any, state, 'chorus.task');
      expect(state.expandedGroupId).toBeNull();
      expect(fineOf('chorus.task').every((n: any) => n.hidden)).toBe(true);
    } finally {
      (globalThis as any).document = original;
    }
  });

  it('moves focus out of a collapsing button set and restores it after a whole-pane repaint', () => {
    const original = globalThis.document;
    (globalThis as any).document = { activeElement: null };
    try {
      const state = createAccordionState();
      const { host, groupButtons, fineButtons } = fakeHost();
      (globalThis.document as any).activeElement = fineButtons.find((n: any) => n.getAttribute('data-tool-region') === 'chorus.evidence');
      toggleGroup(host as any, state, 'chorus.task');
      expect((globalThis.document as any).activeElement).toBe(groupButtons[at('chorus.evidence')]);
      expect(groupButtons[at('chorus.evidence')].focused).toBe(true);

      (globalThis.document as any).activeElement = groupButtons[at('chorus.task')];
      const snapshot = focusSnapshot(host as any);
      expect(snapshot).toEqual({ group: 'chorus.task', tool: null });
      (globalThis.document as any).activeElement = null;
      restoreFocus(host as any, snapshot);
      expect(groupButtons[at('chorus.task')].focused).toBe(true);
    } finally {
      (globalThis as any).document = original;
    }
  });

  it('toggles surgically: no innerHTML repaint and no right-column write path', () => {
    const src = read('src/desktop/renderer/shell/content/popover/tools/accordion.js');
    expect(src).not.toContain('innerHTML');
    expect(src).toContain("setAttribute('aria-expanded'");
    expect(src).toContain('node.hidden = !open');
    const ui = read(MODULE);
    for (const stale of ['agent-tools-columns', 'agent-tools-left', 'agent-tools-right', 'querySelector(\'[data-testid="agent-tools-right"]\')']) {
      expect(ui).not.toContain(stale);
    }
  });
});

describe('T-0031 / wiring, CSS and line budgets (L12)', () => {
  it('wires the resolver module into the overview pane exactly once and tears it down', () => {
    const pane = read(PANE);
    expect(pane).toContain("import { agentToolsPlaceholderMarkup, mountAgentTools } from './agent-tools-ui.js';");
    expect(pane).toContain('${agentToolsPlaceholderMarkup()}');
    expect(pane).toContain('const stopTool = mountAgentTools(element, agentId);');
    expect(pane).toContain('stopTool?.();');
    expect(pane.indexOf('${agentToolsPlaceholderMarkup()}')).toBe(pane.lastIndexOf('${agentToolsPlaceholderMarkup()}'));
  });

  it('pins the two-column deletion and the Chorus-native popover baseline without growing the ratchet', () => {
    const css = read(CSS);
    for (const stale of ['agent-tools-columns', 'agent-tools-left', 'agent-tools-right']) expect(css).not.toContain(stale);
    expect(css).not.toContain('agent-tool-region');
    expect(css).toContain('.agent-tool-item[hidden] { display: none; }');
    expect(css).toContain('.agent-tool-badge');
    // D-260: numeric corner badge, not a text pill.
    expect(css).toMatch(/\.agent-tool-badge\s*\{[^}]*position:\s*absolute[^}]*\}/);
    expect(css).not.toMatch(/\.agent-tool-badge\s*\{[^}]*margin-left/);
    expect(css).toMatch(/\.cvn-win\s*\{[^}]*position:\s*fixed[^}]*z-index:\s*50[^}]*width:\s*calc\(var\(--space-12\)\s*\*\s*10\)/);
    expect(css).toMatch(/\.cvn-win\[data-dragging="true"\]\s*\{[^}]*z-index:\s*60/);
    expect(css).not.toMatch(/z-index:\s*49/); // guide band retired (ADR §15.2)
    expect(css).not.toContain('cvn-guide');
    expect(css).not.toMatch(/\.agent-tool-detail\s*\{/); // no old visual baseline or D-237 compat shim
    expect(css).not.toContain('resize: both');
  });

  it('frozen budgets: module ≤182, pane ≤267, shell.css ≤1989, this test ≤400; no stale literals', () => {
    expect(lineCount(MODULE)).toBeLessThanOrEqual(182);
    expect(lineCount(PANE)).toBeLessThanOrEqual(267);
    expect(lineCount(CSS)).toBeLessThanOrEqual(1989);
    expect(lineCount('tests/unit/t0031-agent-tools-ui.test.ts')).toBeLessThanOrEqual(400);
    const staleModule = String(30) + '0';
    const staleCss = ['199' + '5', '199' + '1'];
    for (const file of readdirSync(path.join(repoRoot, 'tests/unit')).filter((name) => name.endsWith('.test.ts'))) {
      const src = read(`tests/unit/${file}`);
      for (const token of staleCss) expect(src, file).not.toContain(token);
      expect(src, file).not.toContain(`agent-tools-ui.js')).toBeLessThanOrEqual(${staleModule})`);
      expect(src, file).not.toMatch(new RegExp(`lineCount\\(MODULE\\)\\).toBeLessThanOrEqual\\(${staleModule}\\)`));
    }
  });
});
