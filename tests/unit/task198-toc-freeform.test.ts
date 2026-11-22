import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { composerMapping } from '../../src/desktop/renderer/shell/decisions/decision-page.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const fileContent = readFileSync(path.join(root, 'src/desktop/renderer/shell/content/file-content.js'), 'utf8');
const decisionPage = readFileSync(path.join(root, 'src/desktop/renderer/shell/decisions/decision-page.js'), 'utf8');
const shellCss = readFileSync(path.join(root, 'src/desktop/renderer/shell/shell.css'), 'utf8');

describe('UI-70 FilePage TOC sticky rail', () => {
  it('renders sticky rail/head/toggle and a separate internally scrolling TOC body', () => {
    expect(fileContent).toContain('file-doc-toc-rail');
    expect(fileContent).toContain('data-file-toc-toggle');
    expect(fileContent).toContain('aria-controls="file-doc-toc-list"');
    expect(fileContent).toContain('aria-expanded="${tocExpanded}"');
    expect(fileContent).toContain('data-tooltip="${toggleLabel}"');
    expect(fileContent).toContain('data-testid="file-toc"');
    expect(fileContent.indexOf('data-file-toc-toggle')).toBeLessThan(fileContent.indexOf('file-doc-toc-label'));
    expect(fileContent).toMatch(/file-doc-toc-head"><button class="file-doc-toc-toggle"/);
    expect(fileContent).toContain('data-toc-state');
    expect(fileContent).toContain("window.matchMedia?.('(max-width: 899px)')");
    expect(fileContent).toContain('nav.hidden = !expanded');
    expect(fileContent).toContain("getElementById('chorus-tooltip')");
    expect(fileContent).toContain("event.key !== 'Enter' && event.key !== ' '");
    expect(fileContent).toContain("window.addEventListener('resize'");
    expect(fileContent).toContain('applyTocState');
    expect(fileContent).not.toContain('title="折叠目录"');
    expect(fileContent).not.toContain('title="展开目录"');
  });

  it('CSS pins the rail, keeps the body scrollable, and collapses to 44px without overlay', () => {
    expect(shellCss).toContain('.file-doc-toc-rail');
    expect(shellCss).toMatch(/\.file-doc-toc-rail \{[^}]*position: sticky;/s);
    expect(shellCss).toContain('top: var(--file-doc-toc-top)');
    expect(shellCss).toContain('max-height: calc(100dvh - var(--file-doc-toc-top) - 24px)');
    expect(shellCss).toContain('align-items: start');
    expect(shellCss).toContain('flex: 1 0 auto');
    expect(shellCss).toContain('--file-doc-toc-width: 210px');
    expect(shellCss).toContain('--file-doc-toc-width: 44px');
    expect(shellCss).toMatch(/\.file-doc-toc \{[^}]*flex: 1;[^}]*overflow: auto;/s);
    expect(shellCss).toContain("data-toc-state='collapsed'] .file-doc-toc-head { justify-content: flex-start;");
    expect(shellCss).toContain('@media (max-width: 899px)');
    expect(shellCss).toContain('scroll-margin-top: calc(var(--file-doc-toc-top, 12px) + 8px)');
  });
});

describe('UI-70 composer textarea 常驻 + 输入即选中', () => {
  it('keeps freeform body/textarea in the card markup without initial autofocus/required', () => {
    expect(decisionPage).toContain('function freeformCardMarkup(id, disabled)');
    expect(decisionPage).toContain('${freeformBodyMarkup(id, disabled)}');
    expect(decisionPage).toContain('data-decision-freeform-body');
    expect(decisionPage).toContain('data-decision-note');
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
