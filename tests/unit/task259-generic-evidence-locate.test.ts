/**
 * task-259：旧证据通用兼容链，不硬编码 decision/path/chapter。
 * location > excerpt 唯一匹配 > §x.y 章节 > label/excerpt token 唯一高分行 > 可见提示。
 */
import { describe, expect, it } from 'vitest';
import {
  evidenceOpenIntent,
  evidenceTokens,
  findTokenLine,
  tokenLocateMessage,
  sectionFromLabel,
  findSectionHeading,
  findHeadingLine,
  headingLocateMessage,
} from '../../src/desktop/renderer/shell/decisions/evidence-intent.js';
import { locateInViews } from '../../src/desktop/renderer/reading/memoria-preview/b3/locate.js';
import { normalizeLocateIntent, normalizePageTab } from '../../src/desktop/renderer/shell/main-state/tab-id.js';
import { normalizeLocateRequest } from '../../src/desktop/renderer/shell/content/file-locate.js';

const CONTENT_A = [
  '# Metrics Design',
  '',
  '## 3 设计',
  '',
  '正文说明 metrics kind 候选。',
  '',
  '### 3.6 metrics kind 登记规则',
  '',
  '另一行 metrics kind 说明。',
].join('\n');
const CONTENT_B = [
  '# Onboarding',
  '',
  '### 4.2 onboarding 双轨 验证清单',
  '',
  '验证清单见下。',
].join('\n');

const sourcePane = () => {
  const node = { dataset: {}, getBoundingClientRect: () => ({ top: 0 }), setAttribute() {}, removeAttribute() {} };
  return {
    scrollTop: 0,
    scrollTo() {},
    getBoundingClientRect: () => ({ top: 0 }),
    querySelector: (selector: string) => (selector.includes('data-src-line') ? node : null),
    node,
  };
};
const context = (content: string) => ({ article: { dataset: {}, children: [] }, previewPane: null, sourcePane: sourcePane(), mode: 'source', splitController: null, content });

describe('task-259 通用 token 搜索', () => {
  it('两个不同旧证据/文件形制都按唯一高分行定位', () => {
    const a = findTokenLine(CONTENT_A, 'metrics kind 说明', '旧摘录已删除');
    expect(a.tokens).toContain('metrics');
    expect(a.tokens).toContain('kind');
    expect(a).toMatchObject({ count: 1, startLine: 7 });
    expect(tokenLocateMessage(a)).toMatchObject({ located: true, message: '按证据关键词唯一定位到第 7 行。' });

    const b = findTokenLine(CONTENT_B, 'onboarding 双轨 验证', '旧版说明不存在');
    expect(b).toMatchObject({ count: 1, startLine: 3 });
    expect(tokenLocateMessage(b).message).toContain('第 3 行');
  });

  it('0/多/低分匹配给可见提示，不伪造行号', () => {
    const none = findTokenLine(CONTENT_A, 'foobar 不存在', 'zzzz 缺失');
    expect(none.count).toBe(0);
    expect(none.startLine).toBeNull();
    expect(tokenLocateMessage(none).message).toContain('未找到');

    const multi = findTokenLine(`${CONTENT_B}\n### 4.2 onboarding 双轨 验证副本`, 'onboarding 双轨 验证', '');
    expect(multi.count).toBeGreaterThan(1);
    expect(multi.startLine).toBeNull();
    expect(tokenLocateMessage(multi).message).toContain('高分位置');

    const low = findTokenLine('验证 清单说明\n另一行无关内容', '验证 清单', '');
    expect(low.startLine).toBeNull();
    expect(tokenLocateMessage(low).message).toContain('匹配分数不足');
  });

  it('噪声 token 被过滤，不因通用词误判', () => {
    const tokens = evidenceTokens('disable-request 证据 §3.6 metrics kind', '4 个候选');
    expect(tokens).not.toContain('disable');
    expect(tokens).not.toContain('request');
    expect(tokens).not.toContain('证据');
    expect(tokens).toContain('metrics');
    expect(tokens).toContain('kind');
  });
});

describe('task-259 locateInViews 兼容链', () => {
  it('token 兜底在无显式章节时命中，复用源码行管线', () => {
    const statuses: [string, string][] = [];
    const result = locateInViews({
      ...context(CONTENT_A),
      location: null,
      excerpt: '旧摘录已删除',
      label: 'metrics kind 说明',
      status: (text, tone) => statuses.push([text, tone]),
    });
    expect(result.located).toBe(true);
    expect(result.line).toBe(7);
    expect(result.message).toContain('按证据标签标题唯一定位到第 7 行');
    expect(result).toMatchObject({ heading: true });
    expect(statuses.at(-1)?.[0]).toBe(result.message);
  });

  it('显式 location 永远优先，不被 token 兜底覆盖；越界行不救回', () => {
    const located = locateInViews({ ...context(CONTENT_A), location: { startLine: 2 }, excerpt: '旧摘录', section: '3.6', label: 'metrics kind' });
    expect(located.line).toBe(2);
    expect(located.message).not.toContain('关键词');

    const outOfRange = locateInViews({ ...context(CONTENT_A), location: { startLine: 9999 }, label: 'metrics kind' });
    expect(outOfRange.located).toBe(false);
    expect(outOfRange.message).toContain('未找到第 9999 行');
    expect(outOfRange.message).not.toContain('关键词');
  });

  it('显式章节不存在时不允许 token 把错误章节救到别的位置', () => {
    const result = locateInViews({
      ...context(CONTENT_A),
      section: '9.9',
      label: 'metrics kind 说明',
      excerpt: '旧摘录已删除',
    });
    expect(result.located).toBe(false);
    expect(result.line).toBe(null);
    expect(result.message).toContain('未找到章节 §9.9');
    expect(result.message).not.toContain('关键词');
  });
});

describe('task-259 label 全链路保留', () => {
  it('evidenceOpenIntent / tab / locate request 都不丢 label', () => {
    const intent = evidenceOpenIntent({
      artifactPath: 'docs/a.md', artifactWorkspace: 'chorus', activeWorkspaceId: 'chorus', online: true,
      label: 'metrics kind 说明', excerpt: '旧摘录已删除',
    });
    expect(intent.file).toMatchObject({ label: 'metrics kind 说明' });

    const locate = normalizeLocateIntent({ excerpt: '旧摘录已删除', label: 'metrics kind 说明' });
    expect(locate).toEqual({ excerpt: '旧摘录已删除', label: 'metrics kind 说明' });
    const tab = normalizePageTab({ kind: 'file', workspaceId: 'chorus', path: 'docs/a.md', locate });
    expect(tab?.locate).toEqual(locate);
    expect(normalizeLocateRequest({ label: 'metrics kind 说明' })).toMatchObject({ label: 'metrics kind 说明' });
  });
});

describe('task-259 更多旧证据形制', () => {
  it('显式单级 §7 / §3 章节号可定位', () => {
    const doc = ['# Gate', '', '## 6. previous', '', '## 7. stale audit', '', 'body'].join('\n');
    expect(sectionFromLabel('gate §7')).toBe('7');
    const matches = findSectionHeading(doc, '7');
    expect(matches).toMatchObject({ count: 1, startLine: 5 });
    const result = locateInViews({ ...context(doc), section: '7', label: 'gate §7' });
    expect(result).toMatchObject({ located: true, line: 5 });
    expect(result.message).toContain('按证据章节 §7');
  });

  it('标题级 P2 编号可唯一定位', () => {
    const doc = ['# Options', '', '## 1. decided', '', '## 6. state (P2/P4 pending)', '', 'body'].join('\n');
    const matches = findHeadingLine(doc, 'options P2');
    expect(matches).toMatchObject({ count: 1, startLine: 5 });
    expect(headingLocateMessage(matches)).toMatchObject({ located: true });
    const result = locateInViews({ ...context(doc), label: 'options P2' });
    expect(result).toMatchObject({ located: true, line: 5 });
  });
});
