import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { activePage, activeTabOf, emptyMainState, trigger } from '../../src/desktop/renderer/shell/main-state/index.js';
import { renderDecisionDetail } from '../../src/desktop/renderer/decisions-view.js';
import { normalizeEvidencePath } from '../../src/desktop/renderer/shell/decisions/evidence-path.js';
import { evidenceOpenIntent } from '../../src/desktop/renderer/shell/decisions/decision-page.js';
import { applyTrigger, TRIGGER_INTENTS } from '../../src/desktop/renderer/shell/main-state/trigger/trigger-engine.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file) => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const page = read('shell/decisions/decision-page.js') + read('shell/decisions/edit/decision-composer.js');
const decisionsView = read('decisions-view.js');
const contentView = read('shell/content/content-view.js');
const decision = {
  id: 'D-0001',
  title: '证据打开',
  summary: 's',
  kind: 'choose',
  status: 'resolved',
  blocking: false,
  revision: 1,
  options: [],
  evidence: [
    { label: '方案文档', path: 'docs/architecture/agent/pre-read-options.md' },
    { label: '外部链接', path: 'https://example.com/x' },
    { label: '无路径证据', excerpt: 'excerpt' },
    { label: '穿越', path: '../secret.md' },
  ],
};

describe('task-190 UI-67 证据文件页内打开 + 自由填写卡片', () => {
  it('安全 path 才可打开；URL/绝对路径/穿越/反斜杠拒绝', () => {
    expect(normalizeEvidencePath('docs/architecture/a.md')).toBe('docs/architecture/a.md');
    expect(normalizeEvidencePath('./docs/a.md')).toBe('docs/a.md');
    expect(normalizeEvidencePath('https://example.com/a')).toBeNull();
    expect(normalizeEvidencePath('/etc/passwd')).toBeNull();
    expect(normalizeEvidencePath('C:\\secret.txt')).toBeNull();
    expect(normalizeEvidencePath('../secret')).toBeNull();
    expect(normalizeEvidencePath('docs/../secret')).toBeNull();
    expect(normalizeEvidencePath('')).toBeNull();
  });

  it('证据按钮带稳定 data path/workspace/tooltip；外部 URL/无 path 不劫持；无原生 title', () => {
    const html = renderDecisionDetail(decision, { actions: false, showOptions: true, workspaceId: 'chorus' });
    expect(html).toContain('data-decision-evidence-path="docs/architecture/agent/pre-read-options.md"');
    expect(html).toContain('data-decision-evidence-workspace="chorus"');
    expect(html).toContain('data-tooltip="docs/architecture/agent/pre-read-options.md"');
    expect(html).toContain('class="agent-file-list decision-evidence-files"');
    expect(html).toContain('class="agent-file-link"');
    expect(html).toContain('agent-file-link-icon');
    expect(html).not.toContain('title="docs/architecture/agent/pre-read-options.md"');
    expect(html).not.toContain('target="_blank"');
    expect(html).not.toContain('href="https://example.com/x"');
    expect(html).not.toContain('data-decision-evidence-path="https://example.com/x"');
    expect(html).not.toContain('data-decision-evidence-path="../secret.md"');
    expect(html).toContain('外部链接');
    expect(html).toContain('无路径证据');
    expect(html).toContain('穿越');
  });

  it('evidenceOpenIntent：当前 workspace → FilePage 请求；跨区/离线/不安全路径 → 可见提示', () => {
    expect(evidenceOpenIntent({ artifactPath: 'docs/a.md', artifactWorkspace: 'chorus', tabWorkspaceId: 'chorus', activeWorkspaceId: 'chorus', online: true })).toEqual({
      action: 'open',
      file: { kind: 'file', workspaceId: 'chorus', path: 'docs/a.md', title: 'a.md' },
    });
    const cross = evidenceOpenIntent({ artifactPath: 'docs/a.md', artifactWorkspace: 'research-lab', tabWorkspaceId: 'research-lab', activeWorkspaceId: 'chorus', online: true });
    expect(cross.action).toBeNull();
    expect(cross.message).toContain('该工作区文件暂不可打开');
    const offline = evidenceOpenIntent({ artifactPath: 'docs/a.md', artifactWorkspace: 'chorus', tabWorkspaceId: 'chorus', activeWorkspaceId: 'chorus', online: false });
    expect(offline.action).toBeNull();
    expect(offline.message).toContain('离线');
    const unsafe = evidenceOpenIntent({ artifactPath: '../secret', artifactWorkspace: 'chorus', tabWorkspaceId: 'chorus', activeWorkspaceId: 'chorus', online: true });
    expect(unsafe.action).toBeNull();
    expect(unsafe.message).toContain('不可打开');
  });

  it('content-view 把 onOpenFile 传给 DecisionPage；点击 preventDefault 后调用 onOpenFile(kind=file)', () => {
    expect(contentView).toContain('mountDecisionPage(tab, { workspace, onOpenFile, onReady, onError })');
    expect(page).toContain("anchor.getAttribute('data-decision-evidence-path')");
    expect(page).toContain('event.preventDefault()');
    expect(page).toContain('openFileReference(onOpenFile, intent.file)');
    expect(page).not.toContain('window.open');
    expect(decisionsView).not.toContain('target="_blank"');
  });

  it('FilePage 按现有 Page 规则打开（file tab id 含 workspace/path）', () => {
    expect(TRIGGER_INTENTS).toHaveProperty('decision-to-file');
    const decisionState = trigger(emptyMainState(), { targetView: { type: 'decision', workspaceId: 'chorus', decisionId: 'D-0001' } }, { singletonPages: true }).state;
    const applied = applyTrigger(decisionState, { intent: 'decision-to-file', targetView: { type: 'file', workspaceId: 'chorus', path: 'docs/a.md', title: 'a.md' } }, { singletonPages: true, canFitDual: true });
    expect(applied.status).toBe('created-other');
    const result = trigger(emptyMainState(), { targetView: { type: 'file', workspaceId: 'chorus', path: 'docs/a.md', title: 'a.md' } }, { singletonPages: true });
    expect(result.status).toBe('opened');
    expect(activePage(result.state).type).toBe('file');
    expect(activeTabOf(activePage(result.state))).toMatchObject({ type: 'file', workspaceId: 'chorus', path: 'docs/a.md', title: 'a.md' });
    expect(activeTabOf(activePage(result.state)).id).toBe('file:chorus:docs/a.md');
  });

  it('自由填写 textarea 内嵌 card；A/B/C 不渲染 textarea；aria-expanded/autofocus/required', () => {
    expect(page).toContain('data-decision-freeform-card');
    expect(page).toContain('data-decision-freeform-body');
    expect(page).toContain('decision-compose-freeform-body');
    expect(page).toContain('输入即代表选择自由填写');
    expect(page).toContain('note.required = freeform');
    expect(page).toContain('class="c-textarea decision-compose-textarea"');
    expect(page).toContain('renderDecisionDetail(decision, { actions: false, showOptions: !pending, workspaceId: tab.workspaceId');
    expect(page).not.toContain('class="c-field decision-compose-note"');
    expect(page).not.toContain("action: 'reject'");
  });
});
