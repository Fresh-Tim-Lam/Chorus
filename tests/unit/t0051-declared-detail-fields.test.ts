import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toolDetailMarkup, popoverMarkup, RISK_LEVELS } from '../../src/desktop/renderer/shell/content/popover/markup.js';
import { redactEvidencePath } from '../../src/desktop/renderer/shell/content/popover/geometry.js';
import { deriveCapabilityCategoryDisplay } from '../../src/desktop/renderer/shell/content/popover/tools/capability.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const registry = JSON.parse(read('team/tools.json'));
const contract = registry.declaredDetailFields;
const fields = contract.fieldContract as Array<any>;
const labels = fields.map((field) => field.label);
const POPOVER = 'src/desktop/renderer/shell/content/popover/';
const CSS = 'src/desktop/renderer/shell/shell.css';
const CONTENT = 'src/desktop/renderer/shell/content';
const TEST = 'tests/unit/t0051-declared-detail-fields.test.ts';
const MISSING = '未记录';

type Row = { label: string; value: string };
const rows = (html: string): Row[] => [...html.matchAll(/<div class="cvn-kv"><span>([^<]*)<\/span><strong>([^<]*)<\/strong><\/div>/g)]
  .map((match) => ({ label: match[1], value: match[2] }));
const values = (html: string): string[] => rows(html).map((row) => row.value);
/** Rendering boundary in markup.js (D-251): negation is kept; a bare claim is dropped, never promoted. */
const scrub = (text: string): string => text.replace(/未\s*runtime-verified/g, '未运行验证').replaceAll('runtime-verified', '');

describe('T-0051 / D-248 field contract is the single source of truth', () => {
  it('declares exactly five fields with declared authority and 未记录 fallback', () => {
    expect(fields.map((field) => field.key)).toEqual(['toolPurpose', 'capabilityCategory', 'agentUsage', 'riskMeaning', 'evidenceSource']);
    expect(labels).toEqual(['工具作用', '能力类别', 'agent 用法（声明）', '风险含义', '证据/出处']);
    for (const field of fields) {
      expect(field.authority).toBe('declared');
      expect(field.executionClaim).toBe(false);
      expect(field.missing).toBe(MISSING);
    }
    expect(contract.renderingContract).toMatchObject({
      readOnly: true, noExecutionClaim: true, noAgentBindingsSource: true, evidenceDehost: true, missingValue: MISSING,
    });
  });
});

describe('T-0051 / exact five-field order', () => {
  it('renders exactly the five contract rows in contract order', () => {
    const html = toolDetailMarkup(registry.tools[0]);
    expect(rows(html).map((row) => row.label)).toEqual(labels);
    expect(rows(html)).toHaveLength(5);
    expect(html).toContain('data-testid="agent-tool-detail-body"');
  });

  it('the same five rows appear inside the full popover markup', () => {
    const html = popoverMarkup({ tool: registry.tools[0], lifecycle: 'unpinned', minimized: false, resizable: true, left: 8, top: 8, width: 320 });
    expect(rows(html).map((row) => row.label)).toEqual(labels);
  });
});

describe('T-0051 / D-255 group-level capability replaces the fine tags string', () => {
  const byId = Object.fromEntries(registry.tools.map((tool: any) => [tool.id, tool]));

  it('maps all five rows to declared fields for all 13 registry tools', () => {
    expect(registry.tools).toHaveLength(13);
    for (const tool of registry.tools) {
      const derived = deriveCapabilityCategoryDisplay(tool, registry);
      const detail = rows(toolDetailMarkup(tool, derived));
      expect(detail[0].value).toBe(scrub(tool.description)); // tools[].description
      expect(detail[1].value).toBe(derived); // group-level derivation, never tags.capability
      expect(detail[1].value).not.toMatch(/^chorus\./);
      expect(detail[1].value).not.toContain('.'); // no fine string such as evidence.read
      expect(detail[2].value).toBe(scrub(tool.usage.text)); // tools[].usage.text
      expect(detail[3].value).toContain(registry.riskModel.levels[tool.riskLevel]); // riskModel.levels[riskLevel]
      for (const tag of tool.tags.risk) expect(detail[3].value).toContain(tag); // supporting tags.risk
      expect(detail[4].value).toBe(redactEvidencePath(tool.evidenceRef)); // tools[].evidenceRef
    }
  });

  it('resolves operation→parent group, group→own name, primitive→primitive, unresolved→未记录', () => {
    expect(deriveCapabilityCategoryDisplay(byId['chorus.evidence.read'], registry)).toBe('evidence');
    expect(deriveCapabilityCategoryDisplay(byId['chorus.decision.create'], registry)).toBe('decision');
    expect(deriveCapabilityCategoryDisplay(byId['chorus.task.create'], registry)).toBe('task');
    expect(deriveCapabilityCategoryDisplay(byId['chorus.evidence'], registry)).toBe('evidence');
    expect(deriveCapabilityCategoryDisplay(byId['primitive.read'], registry)).toBe('primitive');
    const ghost = { id: 'chorus.ghost.read', granularity: 'operation', parent: 'chorus.ghost' };
    expect(deriveCapabilityCategoryDisplay(ghost, registry)).toBe(MISSING);
    const nameless = { tools: [
      { id: 'chorus.evidence.read', granularity: 'operation', parent: 'chorus.evidence' },
      { id: 'chorus.evidence', granularity: 'group' },
    ] };
    expect(deriveCapabilityCategoryDisplay(nameless.tools[0], nameless)).toBe(MISSING);
  });

  it('never falls back to tags.capability and never fabricates a label from an id prefix', () => {
    const src = read(`${POPOVER}tools/capability.js`);
    for (const forbidden of ['tags.capability', 'replace(/^chorus', "split('.')", 'startsWith', 'includes(']) {
      expect(src).not.toContain(forbidden);
    }
    const derived = deriveCapabilityCategoryDisplay(byId['chorus.evidence.read'], registry);
    expect(derived).toBe('evidence');
    expect(derived).not.toBe('evidence.read');
    expect(rows(toolDetailMarkup(byId['chorus.evidence.read'], derived))[1].value).toBe('evidence');
    expect(rows(toolDetailMarkup(byId['chorus.evidence.read']))[1].value).toBe(MISSING);
  });
});

describe('T-0051 / missing, undefined and empty become 未记录', () => {
  it('falls back on every row for absent or empty tools', () => {
    const empties = [undefined, null, {}, { description: '', tags: {}, usage: {}, evidenceRef: '' }];
    for (const empty of empties) expect(values(toolDetailMarkup(empty))).toEqual(Array(5).fill(MISSING));
  });

  it('falls back per field without dropping or blanking the row', () => {
    const detail = rows(toolDetailMarkup({ description: '只有作用', tags: {}, usage: {}, evidenceRef: undefined }));
    expect(detail).toHaveLength(5);
    expect(detail[0].value).toBe('只有作用');
    expect(detail.slice(1).map((row) => row.value)).toEqual(Array(4).fill(MISSING));
  });

  it('does not render schema-undeclared supporting paths as extra rows', () => {
    const detail = toolDetailMarkup({ ...registry.tools[0], usage: { text: '声明用法', basis: ['a'], verification: 'declared' }, verification: 'declared' });
    expect(rows(detail)).toHaveLength(5);
    expect(values(detail)).not.toContain('declared');
  });
});

describe('T-0051 / no legacy seven-field rendering (L13)', () => {
  it('emits none of the retired id/name/kind/granularity/risk/verification/evidence labels', () => {
    const actual = rows(toolDetailMarkup(registry.tools[0])).map((row) => row.label);
    for (const legacy of ['id', '名称', '类别', '粒度', '风险', '验证', '证据出处']) expect(actual).not.toContain(legacy);
    expect(toolDetailMarkup(registry.tools[0])).not.toContain('declared（声明，非运行验证）');
    const src = read(`${POPOVER}markup.js`);
    for (const legacy of ["['id'", "['名称'", "['类别'", "['粒度'", "['风险'", "['验证'", "['证据出处'"]) {
      expect(src).not.toContain(legacy);
    }
  });
});

describe('T-0051 / read-only, no execution / binding / approval claim', () => {
  it('never emits a runtime claim token for any declared tool', () => {
    const forbidden = [
      'runtime-verified', '调用次数', '调用时间戳', '执行于', '已调用',
      'agent-bindings.json', 'approvalRecorded', '绑定状态', '批准状态',
    ];
    for (const tool of registry.tools) {
      const html = toolDetailMarkup(tool);
      for (const token of forbidden) expect(html).not.toContain(token);
    }
  });

  it('keeps the detail body free of controls and handlers', () => {
    const html = toolDetailMarkup(registry.tools[0]);
    expect(html).not.toMatch(/<(?:button|input|textarea|select)\b/);
    for (const token of ['contenteditable', 'onclick', 'onchange', '<form']) expect(html).not.toContain(token);
  });

  it('strips the forbidden token at the render boundary and never promotes negation into a claim', () => {
    const html = toolDetailMarkup(registry.tools[0]);
    expect(html).toContain('未运行验证');
    expect(html).not.toContain('runtime-verified');
    expect(rows(toolDetailMarkup({ description: '未 runtime-verified' }))[0].value).toBe('未运行验证');
    expect(rows(toolDetailMarkup({ description: 'runtime-verified' }))[0].value).not.toContain('运行验证');
    expect(rows(toolDetailMarkup({ description: 'runtime-verified' }))[0].value).not.toContain('runtime-verified');
  });
});

describe('T-0051 / D-251 N2: risk vocabulary drift guard (authority = team/tools.json)', () => {
  it('deep-equals every authoritative level key and meaning (no copied drift)', () => {
    const authoritative = registry.riskModel.levels;
    expect(Object.keys(RISK_LEVELS)).toEqual(Object.keys(authoritative));
    expect({ ...RISK_LEVELS }).toEqual(authoritative);
  });

  it('renders every authoritative level, including any newly added registry key', () => {
    for (const [level, meaning] of Object.entries(registry.riskModel.levels)) {
      const row = rows(toolDetailMarkup({ riskLevel: level, tags: { risk: ['probe-tag'] } }))[3];
      expect(row.value).toContain(meaning as string);
      expect(row.value).toContain('probe-tag');
    }
  });

  it('detects an unknown risk level instead of borrowing a known meaning', () => {
    const unknown = ['unlisted', 'constructor', '__proto__', ''];
    for (const level of unknown) {
      if (Object.prototype.hasOwnProperty.call(registry.riskModel.levels, level)) continue;
      const row = rows(toolDetailMarkup({ riskLevel: level, tags: { risk: ['probe-tag'] } }))[3];
      expect(row.value).not.toContain(' · ');
      for (const meaning of Object.values(registry.riskModel.levels)) expect(row.value).not.toContain(meaning as string);
    }
    expect(rows(toolDetailMarkup({ riskLevel: 'unlisted' }))[3].value).toBe(MISSING);
  });
});

describe('T-0051 / evidence path redaction', () => {
  it('de-hosts absolute Windows and POSIX evidence references', () => {
    expect(rows(toolDetailMarkup({ evidenceRef: 'C:\\Users\\me\\repo\\docs\\x.md' }))[4].value).toBe('repo/docs/x.md');
    expect(rows(toolDetailMarkup({ evidenceRef: '/home/me/repo/docs/x.md' }))[4].value).toBe('repo/docs/x.md');
    expect(rows(toolDetailMarkup({ evidenceRef: 'docs/design/0029-tool-registry.md' }))[4].value).toBe('docs/design/0029-tool-registry.md');
  });

  it('leaks no absolute host path in the rendered body or the full popover', () => {
    const tool = { ...registry.tools[0], evidenceRef: 'C:\\Users\\me\\repo\\docs\\x.md' };
    expect(toolDetailMarkup(tool)).not.toContain('C:\\Users');
    const popover = popoverMarkup({ tool, lifecycle: 'unpinned', minimized: false, resizable: true, left: 8, top: 8, width: 320 });
    expect(popover).not.toContain('C:\\Users');
    for (const declared of registry.tools) {
      expect(rows(toolDetailMarkup(declared))[4].value).toBe(redactEvidencePath(declared.evidenceRef));
    }
  });
});

describe('T-0051 / D-240/241/242/244 invariants and L12 budgets', () => {
  it('does not reintroduce guides, gradients or a second z authority', () => {
    const src = read(`${POPOVER}markup.js`);
    expect(src).not.toContain('cvn-guide');
    expect(src).not.toContain('gradient');
    expect(src).not.toContain('z-index');
    expect(read(`${POPOVER}interactions.js`)).toContain('createFrameScheduler');
    expect(read(`${POPOVER}window-node.js`)).toContain("addEventListener('pointerenter'");
    expect(read(`${POPOVER}controller.js`)).toContain('createWindowManager');
    expect(read(CSS)).not.toMatch(/z-index:\s*49/);
    // T-0073 / §20.2 + §21.4: identity is carried by the 4px rail + 8px dot; Q11 stays OPEN,
    // so the former 12% `color-mix(... var(--popover-identity) ...)` head tint is gone, not re-introduced.
    expect(read(CSS)).not.toContain('color-mix(in srgb, var(--popover-identity)');
    expect(read(CSS)).toMatch(/\.cvn-rail\s*\{[^}]*background:\s*var\(--popover-identity\)/);
  });

  it('stays inside every declared line and file-count budget', () => {
    for (const file of ['geometry.js', 'state.js', 'markup.js', 'controller.js', 'frame.js',
      'ids.js', 'registry.js', 'window-node.js', 'interactions.js', 'manager.js']) {
      expect(lineCount(`${POPOVER}${file}`)).toBeLessThanOrEqual(300);
    }
    expect(lineCount(`${POPOVER}controller.js`)).toBeLessThanOrEqual(180);
    expect(lineCount(`${POPOVER}controller.js`)).toBeLessThan(295);
    expect(lineCount(CSS)).toBeLessThanOrEqual(1989);
    expect(readdirSync(path.join(repoRoot, CONTENT)).filter((file) => file.endsWith('.js'))).toHaveLength(10);
    expect(readdirSync(path.join(repoRoot, POPOVER))).toHaveLength(12); // ten modules + README + tools/ (D-258 B5 split)
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
  });
});
