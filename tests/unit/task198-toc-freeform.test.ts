import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { composerMapping } from '../../src/desktop/renderer/shell/decisions/decision-page.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const fileContent = readFileSync(path.join(root, 'src/desktop/renderer/shell/content/file-content.js'), 'utf8');
const decisionPage = readFileSync(path.join(root, 'src/desktop/renderer/shell/decisions/decision-page.js'), 'utf8');
const decisionComposer = readFileSync(path.join(root, 'src/desktop/renderer/shell/decisions/edit/decision-composer.js'), 'utf8');
const shellCss = readFileSync(path.join(root, 'src/desktop/renderer/shell/shell.css'), 'utf8');

describe('UI-70 FilePage TOC topbar dropdown', () => {
  it('renders toolbar TOC trigger/popover, no left rail', () => {
    expect(fileContent).not.toContain('file-doc-toc-rail');
    expect(fileContent).toContain('tocBody');
    expect(fileContent).toContain('readerToolbarMarkup');
    const toolbar = readFileSync(path.join(root, 'src/desktop/renderer/reading/memoria-preview/b3/reader-toolbar.js'), 'utf8');
    expect(toolbar).toContain('data-file-toc-trigger');
    expect(toolbar).toContain('aria-controls="file-doc-toc-menu"');
    expect(toolbar).toContain('aria-haspopup="true"');
    expect(toolbar).toContain('data-file-toc-popover');
    expect(toolbar).toContain('data-testid="file-toc"');
    expect(toolbar).toContain('aria-expanded');
    expect(toolbar).not.toContain('title="折叠目录"');
    expect(toolbar).not.toContain('title="展开目录"');
    expect(toolbar).toContain("event.key === 'Escape'");
    expect(toolbar).toContain("addEventListener('pointerdown'");
    expect(toolbar).toContain("['ArrowDown', 'ArrowUp', 'Home', 'End']");
  });

  it('CSS floats a clamped popover and removes the rail column', () => {
    expect(shellCss).toContain('.file-toc-popover');
    expect(shellCss).toContain('width:280px');
    expect(shellCss).toMatch(/max-width:min\(280px, calc\(100vw - 24px\)\)/);
    expect(shellCss).toContain('.file-toc-popover[hidden]');
    expect(shellCss).toContain('.file-toc-control[hidden]');
    expect(shellCss).toContain('.file-doc-toc-rail { display:none !important; }');
    expect(shellCss).toContain('.file-doc-layout, .file-doc-layout--single { display:block;');
    expect(shellCss).toContain('@media (max-width:899px) { .file-toc-popover { left:auto; right:0; } }');
  });
});

describe('UI-70 composer textarea 常驻 + 输入即选中', () => {
  it('keeps freeform body/textarea in the card markup without initial autofocus/required', () => {
    expect(decisionComposer).toContain('function freeformCardMarkup(id, disabled)');
    expect(decisionComposer).toContain('${freeformBodyMarkup(id, disabled)}');
    expect(decisionComposer).toContain('data-decision-freeform-body');
    expect(decisionComposer).toContain('data-decision-note');
    expect(decisionPage).not.toContain('autofocus');
    expect(decisionPage).not.toContain('function syncFreeformBody');
  });

  it('only offline/submitting disables textarea; required is freeform-only', () => {
    expect(decisionPage).toContain('note.disabled = submitting || !online()');
    expect(decisionPage).toContain('note.required = freeform');
    expect(decisionPage).not.toContain('!freeform || submitting');
  });

  it('input automatically checks freeform without changing draft on A/B/C switch', () => {
    expect(decisionPage).toContain("if (!isFreeform()) {");
    expect(decisionPage).toContain("input[data-decision-option][value=\"' + FREEFORM + '\"]");
    expect(decisionPage).toContain('freeformRadio.checked = true');
    expect(decisionPage).toContain('noteDraft = event.target.value');
  });

  it('choose/approve never send note; non-empty freeform is request_changes(note)', () => {
    const choose = { kind: 'choose', options: [{ id: 'A', label: 'A' }] };
    expect(composerMapping(choose, 'A', 'draft')).toMatchObject({ action: 'choose', optionId: 'A' });
    expect(composerMapping(choose, 'A', 'draft')).not.toHaveProperty('note');
    expect(composerMapping({ kind: 'approve' }, '__approve__', 'draft')).not.toHaveProperty('note');
    expect(composerMapping(choose, '__freeform__', '需补充证据')).toMatchObject({ action: 'request_changes', note: '需补充证据' });
    expect(composerMapping(choose, '__freeform__', '')).toMatchObject({ action: null });
  });
});
