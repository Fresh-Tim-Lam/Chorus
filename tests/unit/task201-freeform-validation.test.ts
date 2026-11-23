import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { composerMapping } from '../../src/desktop/renderer/shell/decisions/decision-page.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const decisionPage = readFileSync(path.join(root, 'src/desktop/renderer/shell/decisions/decision-page.js'), 'utf8');
const composer = readFileSync(path.join(root, 'src/desktop/renderer/shell/decisions/edit/decision-composer.js'), 'utf8');
const shellCss = readFileSync(path.join(root, 'src/desktop/renderer/shell/shell.css'), 'utf8');
const choose = { kind: 'choose', options: [{ id: 'A', label: 'A' }, { id: 'B', label: 'B' }] };

describe('task-201 自由填写空内容提示', () => {
  it('在 textarea 下方渲染 role=status 的可见提示并关联 aria-describedby', () => {
    expect(composer).toContain('data-decision-freeform-error');
    expect(composer).toContain('id="decision-freeform-error-');
    expect(composer).toContain('role="status" aria-live="polite" hidden');
    expect(composer).toContain('decision-mapping-');
    expect(composer).toContain('decision-compose-error-');
    expect(composer).toContain('decision-freeform-error-');
    expect(shellCss).toContain('.decision-compose-freeform-error');
    expect(shellCss).toContain('.decision-compose-freeform-error[hidden] { display: none; }');
  });

  it('仅 freeform 且空时显示，aria-invalid 同步；输入/切换后隐藏', () => {
    expect(decisionPage).toContain("setFreeformError(freeform && noteValue() === '' && !submitting)");
    expect(decisionPage).toContain("error.textContent = visible ? '自由填写不能为空' : '';");
    expect(decisionPage).toContain("note.setAttribute('aria-invalid', 'true')");
    expect(decisionPage).toContain("note.removeAttribute('aria-invalid')");
  });

  it('离线/submitting 禁用 textarea，离线提交不进入映射与 API', () => {
    expect(decisionPage).toContain('note.disabled = submitting || !online()');
    const executeStart = decisionPage.indexOf('const execute = async () => {');
    const execute = decisionPage.slice(executeStart, decisionPage.indexOf("  const edit = createEditController", executeStart));
    expect(execute.indexOf('if (!online())')).toBeLessThan(execute.indexOf('const current = mapping();'));
  });

  it('空文本提交不发 API，只显示提示并聚焦 textarea', () => {
    const executeStart = decisionPage.indexOf('const execute = async () => {');
    const execute = decisionPage.slice(executeStart, decisionPage.indexOf("  const edit = createEditController", executeStart));
    const emptyBranch = execute.slice(0, execute.indexOf('submitting = true;'));
    expect(emptyBranch).not.toContain('decisionsClient.resolve');
    expect(emptyBranch).toContain('setFreeformError(true)');
    expect(emptyBranch).toContain('focusFreeform()');
  });

  it('空/非空/切换选项的纯映射：empty not submit; choose ignores note', () => {
    expect(composerMapping(choose, '__freeform__', '')).toMatchObject({ action: null });
    expect(composerMapping(choose, '__freeform__', '需补充证据')).toMatchObject({ action: 'request_changes', note: '需补充证据' });
    expect(composerMapping(choose, 'A', '保留的草稿')).toMatchObject({ action: 'choose', optionId: 'A' });
    expect(composerMapping(choose, 'A', '保留的草稿')).not.toHaveProperty('note');
  });
});
