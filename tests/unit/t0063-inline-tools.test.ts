import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  groupModel, groupItemsMarkup, accordionMarkup, createAccordionState, toggleGroup,
  focusSnapshot, restoreFocus,
} from '../../src/desktop/renderer/shell/content/popover/tools/accordion.js';
import { buildToolsView } from '../../src/desktop/renderer/shell/content/agent-tools-ui.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const ACC = 'src/desktop/renderer/shell/content/popover/tools/accordion.js';
const CSS = 'src/desktop/renderer/shell/shell.css';
const TOKENS = 'src/desktop/renderer/ui/tokens.css';
const UI = 'src/desktop/renderer/shell/content/agent-tools-ui.js';
const registry = JSON.parse(read('team/tools.json'));
const store = JSON.parse(read('team/agent-bindings.json'));
const AGENT_ID = 'agent.fixture.lead';
const approve = (id: string) => ({ state: 'approved', decisionRef: `test/decision/${id}`, ts: '2026-11-26T00:00:00Z' });
const view = buildToolsView(AGENT_ID, {
  store: { ...store, agents: { [AGENT_ID]: { toolIds: ['primitive.read', 'chorus.evidence', 'chorus.task.create'], approvals: { 'chorus.task.create': approve('chorus.task.create') } } } },
  registry,
});
const groups: any[] = groupModel(view, registry);
/** Split the single .agent-tool-buttons container into its direct-child markup tokens. */
const container = (markup: string) => {
  const open = markup.indexOf('<div class="agent-tool-buttons"');
  const body = markup.slice(markup.indexOf('>', open) + 1, markup.lastIndexOf('</div>'));
  return {
    body,
    buttons: body.match(/<button\b/g) ?? [],
    divs: body.match(/<div\b/g) ?? [],
  };
};
const tag = (markup: string, id: string): string => markup.match(new RegExp(`<button id="${id}"[^>]*>`))?.[0] ?? '';
const groupTag = (markup: string, id: string): string => markup.match(new RegExp(`<button[^>]*data-tool-group="${id}"[^>]*>`))?.[0] ?? '';

describe('T-0063 / D-261: no block wrapper, fine buttons share the container flow', () => {
  it('emits no agent-tool-region element; all buttons are direct children of .agent-tool-buttons', () => {
    const state = createAccordionState();
    state.expandedGroupId = 'chorus.evidence';
    const markup = accordionMarkup(groups, registry, state);
    expect(markup).not.toContain('class="agent-tool-region"');
    expect(markup).not.toContain('<div id="agent-tools-region');
    expect(markup).not.toContain('role="group"');
    const { buttons, divs } = container(markup);
    expect(divs).toHaveLength(0);
    // 1 atomic tool + 2 group buttons + 3 inserted fine buttons = 6 siblings.
    expect(buttons).toHaveLength(6);
    expect((markup.match(/data-testid="agent-tool-group"/g) ?? []).length).toBe(2);
    expect((markup.match(/class="agent-tool-item agent-tool-fine"/g) ?? []).length).toBe(3);
  });

  it('places expanded fine buttons next to their group button, before the next group, without hidden', () => {
    const state = createAccordionState();
    state.expandedGroupId = 'chorus.evidence';
    const markup = accordionMarkup(groups, registry, state);
    const at = (needle: string) => markup.indexOf(needle);
    expect(at('data-tool-group="chorus.evidence"')).toBeGreaterThan(-1);
    expect(at('id="agent-tools-region-1-0"')).toBeGreaterThan(at('data-tool-group="chorus.evidence"'));
    expect(at('id="agent-tools-region-1-1"')).toBeGreaterThan(at('id="agent-tools-region-1-0"'));
    expect(at('id="agent-tools-region-1-1"')).toBeLessThan(at('data-tool-group="chorus.task"'));
    expect(tag(markup, 'agent-tools-region-1-0')).toContain('data-tool-region="chorus.evidence"');
    expect(tag(markup, 'agent-tools-region-1-0')).not.toContain(' hidden');
    expect(tag(markup, 'agent-tools-region-1-1')).not.toContain(' hidden');
    expect(tag(markup, 'agent-tools-region-2-0')).toContain(' hidden');
  });

  it('aria-controls enumerates exactly the controlled fine-button ids; hidden hides only those buttons', () => {
    const markup = accordionMarkup(groups, registry, createAccordionState());
    expect(groupTag(markup, 'chorus.evidence')).toContain('aria-expanded="false"');
    expect(groupTag(markup, 'chorus.evidence')).toContain('aria-controls="agent-tools-region-1-0 agent-tools-region-1-1"');
    expect(groupTag(markup, 'chorus.task')).toContain('aria-controls="agent-tools-region-2-0"');
    for (const id of ['agent-tools-region-1-0', 'agent-tools-region-1-1', 'agent-tools-region-2-0']) {
      expect(tag(markup, id)).toContain('data-testid="agent-tool-item"');
      expect(tag(markup, id)).toContain(' hidden');
    }
    expect(tag(markup, 'agent-tools-region-1-0')).toContain('data-tool-id="chorus.evidence.read"');
    expect(tag(markup, 'agent-tools-region-2-0')).toContain('data-tool-id="chorus.task.create"');
  });

  it('groupItemsMarkup alone emits no wrapper and defaults to hidden fine buttons', () => {
    const evidence = groups.find((g) => g.id === 'chorus.evidence');
    const items = groupItemsMarkup(evidence, registry);
    expect(items).not.toContain('<div');
    expect(items).not.toContain('data-tool-group');
    expect((items.match(/<button\b/g) ?? []).length).toBe(2);
    expect((items.match(/ hidden/g) ?? []).length).toBe(2);
    expect(groupItemsMarkup(undefined, registry)).toBe('');
  });

  it('shell.css models one flex/wrap flow with per-button hidden; no region rule survives', () => {
    const css = read(CSS);
    expect(css).not.toContain('agent-tool-region');
    expect(css).toMatch(/\.agent-tool-buttons\s*\{[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.agent-tool-item\[hidden\]\s*\{\s*display:\s*none;\s*\}/);
    const acc = read(ACC);
    expect(acc.match(/<div\b/g) ?? []).toHaveLength(1); // the single .agent-tool-buttons container
    expect(acc).not.toContain('role="group"');
    expect(acc).not.toContain('innerHTML');
  });

  it('surgical toggle hides exactly one group of buttons and returns focus before hiding', () => {
    const original = globalThis.document;
    (globalThis as any).document = { activeElement: null };
    try {
      const node = (attrs: Record<string, string>) => ({
        attrs, hidden: false, focused: false,
        getAttribute(key: string) { return this.attrs[key] ?? null; },
        setAttribute(key: string, value: string) { this.attrs[key] = value; },
        contains(other: any) { return other === this; },
        focus() { this.focused = true; if (globalThis.document) (globalThis.document as any).activeElement = this; },
      });
      const groupButtons = groups.filter((g) => g.granularity !== 'atomic').map((g) => node({ 'data-tool-group': g.id, 'aria-expanded': 'false' }));
      const fineButtons = groups.filter((g) => g.granularity !== 'atomic').flatMap((g) => g.leaves.map((id) => node({ 'data-tool-id': id, 'data-tool-region': g.id })));
      const all = [...groupButtons, ...fineButtons];
      const host = {
        querySelectorAll(selector: string) {
          if (selector === '[data-tool-region]') return fineButtons;
          if (selector === '[data-tool-group]') return groupButtons;
          if (selector === '[data-tool-group], [data-tool-id]') return all;
          return [];
        },
        contains: (candidate: any) => all.includes(candidate),
        focus() { (this as any).focused = true; },
      };
      const of = (id: string) => fineButtons.filter((n: any) => n.getAttribute('data-tool-region') === id);
      const state = createAccordionState();

      toggleGroup(host as any, state, 'chorus.evidence');
      expect(groupButtons[0].getAttribute('aria-expanded')).toBe('true');
      expect(of('chorus.evidence').every((n: any) => !n.hidden)).toBe(true);
      expect(of('chorus.task').every((n: any) => n.hidden)).toBe(true);

      (globalThis.document as any).activeElement = of('chorus.evidence')[0];
      toggleGroup(host as any, state, 'chorus.task');
      expect(groupButtons[0].focused).toBe(true);
      expect(of('chorus.evidence').every((n: any) => n.hidden)).toBe(true);
      expect(of('chorus.task').every((n: any) => !n.hidden)).toBe(true);

      (globalThis.document as any).activeElement = of('chorus.task')[0];
      const snapshot = focusSnapshot(host as any);
      expect(snapshot).toEqual({ group: null, tool: 'chorus.task.create' });
      (globalThis.document as any).activeElement = null;
      restoreFocus(host as any, snapshot);
      expect(of('chorus.task')[0].focused).toBe(true);

      toggleGroup(host as any, state, 'chorus.task');
      expect(state.expandedGroupId).toBeNull();
      expect(of('chorus.task').every((n: any) => n.hidden)).toBe(true);
    } finally {
      (globalThis as any).document = original;
    }
  });
});

describe('T-0063 / D-262: group and tool buttons are visibly different with existing tokens', () => {
  it('applies a different Chorus-token color to .agent-tool-group than to tool buttons', () => {
    const css = read(CSS);
    const base = css.match(/\.agent-tool-item\s*\{([^}]*)\}/)?.[1] ?? '';
    const group = css.match(/\.agent-tool-item\.agent-tool-group\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(group).toBeTruthy();
    const prop = (rule: string, name: string) => rule.match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`))?.[1]?.trim() ?? '';
    const differing = ['background', 'border-color', 'color'].filter((key) => prop(group, key) && prop(group, key) !== prop(base, key));
    expect(differing.length).toBeGreaterThan(0);
    for (const rule of [base, group]) expect(rule).not.toMatch(/#[0-9a-f]{3,8}|rgb\(|hsl\(/i);
    const tokens = read(TOKENS);
    for (const token of group.match(/var\(--[a-z0-9-]+\)/g) ?? []) {
      expect(tokens).toContain(`${token.slice(4, -1)}:`);
    }
    const markup = accordionMarkup(groups, registry, createAccordionState());
    expect((markup.match(/class="agent-tool-item agent-tool-group"/g) ?? []).length).toBe(2);
    expect((markup.match(/class="agent-tool-item agent-tool-fine"/g) ?? []).length).toBe(3);
    expect((markup.match(/class="agent-tool-item" type="button"/g) ?? []).length).toBe(1);
  });
});

describe('T-0063 / prior invariants and frozen budgets', () => {
  it('keeps badge, aria-label, capability derivation, popover visuals and no two-column carriers', () => {
    const acc = read(ACC);
    const ui = read(UI);
    const css = read(CSS);
    expect(acc).toContain('aria-label="${name}，${count} 项"');
    expect(acc).toContain('<span class="agent-tool-badge" aria-hidden="true">${count}</span>');
    expect(ui).toContain('deriveCapabilityCategoryDisplay');
    expect(ui).toContain('createPopoverController');
    expect(css).toContain('.cvn-win[data-dragging="true"]');
    expect(css).toContain('.cvn-icon');
    expect(css).toContain('.cvn-resize');
    for (const stale of ['agent-tools-columns', 'agent-tools-left', 'agent-tools-right']) {
      expect(acc).not.toContain(stale);
      expect(ui).not.toContain(stale);
      expect(css).not.toContain(stale);
    }
  });

  it('stays inside the ratchet: accordion ≤99, agent-tools-ui ≤182, shell.css ≤1989, this test ≤400', () => {
    expect(lineCount(ACC)).toBeLessThanOrEqual(99);
    expect(lineCount(UI)).toBeLessThanOrEqual(182);
    expect(lineCount(CSS)).toBeLessThanOrEqual(1989);
    expect(lineCount('tests/unit/t0063-inline-tools.test.ts')).toBeLessThanOrEqual(400);
  });
});
