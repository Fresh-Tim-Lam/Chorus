import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

describe('dev annotator save flow', () => {
  const source = read('dev-annotator.js');
  const template = read('ui/dev-annotator-template.js');
  const style = read('ui/dev-annotator-style.js');

  it('wires the save button to submit, close and flush instead of a silent no-op', () => {
    expect(template).toContain('data-action="save"');
    expect(source).toContain("if (action === 'save') { save(); return; }");
    expect(source).toContain("if (!state.pending) { setStatus('没有待保存的批注，请重新点选', 'error'); return; }");
    expect(source).toContain('closeEditor();');
    expect(source).toContain('openPanel(false);');
    expect(source).toContain('void doFlush();');
  });

  it('keeps the shadow overlay hit-testable and surfaces flush errors', () => {
    expect(source).toContain("width: '100%'");
    expect(style).toContain('pointer-events: auto');
    expect(source).toContain('event.composedPath().includes(host)');
    expect(source).toContain('flushError = error instanceof Error ? error.message : String(error)');
    expect(source).toContain('保存失败：');
  });
});
