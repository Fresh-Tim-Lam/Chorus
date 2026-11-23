/**
 * task-255：旧证据 location 缺失、excerpt 无唯一匹配时，按 label 的章节号（§3.6）在目标文件找同名 heading 定位。
 * fixture 与 D-0022 同形：label 含 §3.6、excerpt 在文件中无匹配、文件确有 `### 3.6 …` 标题。
 * 不写真实 .chorus/decisions.jsonl / docs / 正式 evidence，全部用内存 fixture。
 */
import { describe, expect, it } from 'vitest';
import {
  evidenceOpenIntent,
  excerptLocateMessage,
  findExcerptMatches,
  findSectionHeading,
  sectionFromLabel,
  sectionLocateMessage,
} from '../../src/desktop/renderer/shell/decisions/evidence-intent.js';
import { createLocateController, locateInViews } from '../../src/desktop/renderer/reading/memoria-preview/b3/locate.js';
import { createFileLocate, normalizeLocateRequest } from '../../src/desktop/renderer/shell/content/file-locate.js';
import { normalizeLocateIntent, normalizePageTab } from '../../src/desktop/renderer/shell/main-state/tab-id.js';
import { createPageFromTab, withTab } from '../../src/desktop/renderer/shell/main-state/page.js';
import { renderDecisionDetail } from '../../src/desktop/renderer/decisions-view.js';

const LABEL = 'disable-request §3.6';
const EXCERPT = '4 个 metrics kind 候选。';
const HEADING = '### 3.6 metrics kind（需先登记；本任务不写 `.chorus/`）';
const CONTENT = [
  '# Pre-read Disable Request',
  '',
  '## 3 设计',
  '',
  '正文段落，说明禁用请求流程。',
  '',
  '## 4 参考',
  '',
  HEADING,
  '',
  '现有 metrics README 规定新 kind 必须先登记再用。',
].join('\n');
const HEADING_LINE = 9;

const fakeSourcePane = () => {
  const node = {
    dataset: {},
    getBoundingClientRect: () => ({ top: 0 }),
    setAttribute() {},
    removeAttribute() {},
  };
  return {
    scrollTop: 0,
    scrollTo() {},
    getBoundingClientRect: () => ({ top: 0 }),
    querySelector: (selector: string) => (selector.includes('data-src-line') ? node : null),
    node,
  };
};
const context = () => ({ article: { dataset: {}, children: [] }, previewPane: null, sourcePane: fakeSourcePane(), mode: 'source', splitController: null, content: CONTENT });

describe('task-255 label 章节号解析', () => {
  it('§3.6 / § 3.6 / 裸 3.6 都能解析；普通数字与多级子节不误认', () => {
    expect(sectionFromLabel(LABEL)).toBe('3.6');
    expect(sectionFromLabel('disable-request § 3.6 候选')).toBe('3.6');
    expect(sectionFromLabel('disable-request 3.6 候选')).toBe('3.6');
    expect(sectionFromLabel('见 3.6 与 4.1')).toBe('3.6');
    expect(sectionFromLabel('§3.6.1 子节')).toBe('3.6.1');
    for (const label of ['D-0022', 'v1.2.3', '2026 年', '', null, undefined]) expect(sectionFromLabel(label as string | null)).toBeNull();
  });

  it('heading 查找：唯一命中给 startLine，0 个/多个只报 count，不把 3.6 当 3.6.1', () => {
    expect(findSectionHeading(CONTENT, '3.6')).toEqual({ section: '3.6', count: 1, startLine: HEADING_LINE });
    expect(findSectionHeading(CONTENT, '9.9')).toEqual({ section: '9.9', count: 0, startLine: null });
    expect(findSectionHeading(`${CONTENT}\n${HEADING}`, '3.6')).toMatchObject({ count: 2, startLine: HEADING_LINE });
    expect(findSectionHeading(`${CONTENT}\n### 3.6.1 子节`, '3.6').count).toBe(1);
    expect(findSectionHeading(CONTENT, '3.6.1').count).toBe(0);
    expect(findSectionHeading(CONTENT, '').startLine).toBeNull();
  });

  it('章节提示文案：唯一给行号，无/多匹配明确说明且不伪装成功', () => {
    expect(sectionLocateMessage(findSectionHeading(CONTENT, '3.6'))).toMatchObject({ located: true, message: `按证据章节 §3.6 定位到标题第 ${HEADING_LINE} 行。` });
    expect(sectionLocateMessage(findSectionHeading(CONTENT, '9.9'))).toMatchObject({ located: false, tone: 'warn', message: expect.stringContaining('未找到章节 §9.9') });
    expect(sectionLocateMessage(findSectionHeading(`${CONTENT}\n${HEADING}`, '3.6'))).toMatchObject({ located: false, message: expect.stringContaining('2 个标题') });
  });
});

describe('task-255 D-0022 同形：excerpt 无匹配 → label 章节兜底', () => {
  it('旧证据 fixture 确实无 excerpt 匹配，且 label 可解析出 3.6', () => {
    expect(findExcerptMatches(CONTENT, EXCERPT).count).toBe(0);
    expect(excerptLocateMessage(findExcerptMatches(CONTENT, EXCERPT)).located).toBe(false);
    expect(sectionFromLabel(LABEL)).toBe('3.6');
    expect(findSectionHeading(CONTENT, '3.6').startLine).toBe(HEADING_LINE);
  });

  it('locateInViews 命中 heading 行：复用既有管线，返回专用文案并状态成功', () => {
    const statuses: [string, string][] = [];
    const result = locateInViews({ ...context(), location: null, excerpt: EXCERPT, section: '3.6', status: (text, tone) => statuses.push([text, tone]) });
    expect(result.located).toBe(true);
    expect(result.line).toBe(HEADING_LINE);
    expect(result.message).toContain(`§3.6`);
    expect(result.message).toContain(`第 ${HEADING_LINE} 行`);
    expect(result).toMatchObject({ section: true });
    expect(result).not.toHaveProperty('excerpt');
    expect(statuses.at(-1)?.[0]).toBe(result.message);
    expect(typeof result.clear).toBe('function');
  });

  it('无同名 heading 时可见提示、不定位、不 clamp', () => {
    const statuses: [string, string][] = [];
    const result = locateInViews({ ...context(), location: null, excerpt: '', label: 'unrelated foobar', section: '9.9', status: (text, tone) => statuses.push([text, tone]) });
    expect(result.located).toBe(false);
    expect(result.line).toBeNull();
    expect(result.message).toContain('未找到章节 §9.9');
    expect(result.tone).toBe('warn');
    expect(statuses).toHaveLength(0);
  });

  it('多同名 heading 时可见计数提示，不任选其一', () => {
    const result = locateInViews({ ...context(), content: `${CONTENT}\n${HEADING}`, location: null, excerpt: '', label: 'unrelated foobar', section: '3.6' });
    expect(result).toMatchObject({ located: false, line: null, tone: 'warn' });
    expect(result.message).toContain('2 个标题');
  });
});

describe('task-255 优先级不被改变', () => {
  it('显式 location 优先于 section；越界 location 不被章节兜底救回', () => {
    const located = locateInViews({ ...context(), location: { startLine: 4 }, excerpt: EXCERPT, section: '3.6' });
    expect(located.located).toBe(true);
    expect(located.line).toBe(4);
    expect(located.message).toContain('已定位到第 4 行');
    expect(located.message).not.toContain('§3.6');

    const outOfRange = locateInViews({ ...context(), location: { startLine: 9999 }, excerpt: EXCERPT, section: '3.6' });
    expect(outOfRange.located).toBe(false);
    expect(outOfRange.line).toBe(9999);
    expect(outOfRange.message).toContain('未找到第 9999 行');
    expect(outOfRange.message).not.toContain('§3.6');
  });

  it('唯一 excerpt 优先于 section；摘录失败文案不盖掉成功章节定位', () => {
    const uniqueExcerpt = '正文段落，说明禁用请求流程。';
    const byExcerpt = locateInViews({ ...context(), location: null, excerpt: uniqueExcerpt, section: '3.6' });
    expect(byExcerpt.line).toBe(5);
    expect(byExcerpt.message).toContain('按证据摘录唯一定位到第 5 行');
    expect(byExcerpt).not.toHaveProperty('section');

    const bySection = locateInViews({ ...context(), location: null, excerpt: EXCERPT, section: '3.6' });
    expect(bySection.message).not.toContain('未找到该证据摘录');
    expect(bySection.message).toContain('按证据章节 §3.6');
  });
});

describe('task-255 接线：label → intent → tab → locate 全链路保留 section', () => {
  it('evidenceOpenIntent 从 label 解析 section；显式 location 同时保留', () => {
    const intent = evidenceOpenIntent({ artifactPath: 'docs/a.md', artifactWorkspace: 'chorus', activeWorkspaceId: 'chorus', online: true, label: LABEL, excerpt: EXCERPT });
    expect(intent.action).toBe('open');
    expect(intent.file).toMatchObject({ section: '3.6', excerpt: EXCERPT });
    expect(intent.file).not.toHaveProperty('locate');

    const withLocation = evidenceOpenIntent({ artifactPath: 'docs/a.md', online: true, label: LABEL, artifactLocation: { startLine: 4 } });
    expect(withLocation.file).toMatchObject({ locate: { startLine: 4 }, section: '3.6' });

    const plain = evidenceOpenIntent({ artifactPath: 'docs/a.md', online: true });
    expect(plain.file).not.toHaveProperty('section');
  });

  it('normalizeLocateIntent / normalizePageTab / withTab 在重定位时保留 section', () => {
    expect(normalizeLocateIntent({ excerpt: EXCERPT, section: '3.6' })).toEqual({ excerpt: EXCERPT, section: '3.6' });
    expect(normalizeLocateIntent({ section: '3.6' })).toEqual({ section: '3.6' });
    const tab = normalizePageTab({ kind: 'file', workspaceId: 'chorus', path: 'docs/a.md', excerpt: EXCERPT, section: '3.6' });
    expect(tab?.locate).toEqual({ excerpt: EXCERPT, section: '3.6' });

    let page = createPageFromTab({ kind: 'file', workspaceId: 'chorus', path: 'docs/a.md', title: 'a.md' });
    const again = withTab(page, { kind: 'file', workspaceId: 'chorus', path: 'docs/a.md', title: 'a.md', excerpt: EXCERPT, section: '3.6' });
    expect(again.status).toBe('relocated');
    expect(again.locate).toEqual({ excerpt: EXCERPT, section: '3.6' });
    expect(again.page.tabs).toHaveLength(1);
  });

  it('file-locate 排队请求保留 section；takePending 后清空', () => {
    expect(normalizeLocateRequest({ excerpt: EXCERPT, section: '3.6' })).toEqual({ location: null, excerpt: EXCERPT, section: '3.6' });
    const element = { dataset: {} };
    const locator = createFileLocate({ element, initial: { excerpt: EXCERPT, section: '3.6' } });
    expect(locator.hasPending()).toBe(true);
    expect(locator.pending.section).toBe('3.6');
    const request = locator.takePending();
    expect(request.section).toBe('3.6');
    expect(locator.hasPending()).toBe(false);
  });

  it('createLocateController 把 section 交给 locateInViews', () => {
    const controller = createLocateController({
      getContext: () => ({ ...context(), enhanced: true }),
    });
    const result = controller.locateEvidence({ location: null, excerpt: EXCERPT, section: '3.6' });
    expect(result.located).toBe(true);
    expect(result.line).toBe(HEADING_LINE);
  });

  it('渲染层把 label 写入 data attr，供点击时解析章节', () => {
    const decision = {
      id: 'D-0022', title: 't', summary: 's', status: 'resolved', kind: 'confirm', revision: 1,
      createdAt: 1, updatedAt: 1, options: [], resolution: { action: 'approve', revision: 2, at: 2 },
      evidence: [{ label: LABEL, path: 'docs/architecture/agent/pre-read-disable-request.md', excerpt: EXCERPT }],
    };
    const html = renderDecisionDetail(decision, { actions: false, workspaceId: 'chorus' });
    expect(html).toContain(`data-decision-evidence-label="disable-request §3.6"`);
    expect(html).toContain(`data-decision-evidence-excerpt="${EXCERPT}"`);
  });
});
