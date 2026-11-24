import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  evidenceAnchor,
  evidenceOpenIntent,
  excerptLocateMessage,
  excerptNeedle,
  findExcerptMatches,
} from '../../src/desktop/renderer/shell/decisions/evidence-intent.js';
import {
  isValidLine,
  lineBadge,
  linePhrase,
  locateToken,
  normalizeEvidenceLocation,
  splitLegacyAnchor,
} from '../../src/desktop/renderer/shell/decisions/evidence-location.js';
import { blockForLine, locateInViews, markLocated, resolveLocateLine } from '../../src/desktop/renderer/reading/memoria-preview/b3/locate.js';
import { createFileLocate } from '../../src/desktop/renderer/shell/content/file-locate.js';
import { renderDecisionDetail } from '../../src/desktop/renderer/decisions-view.js';
import { normalizeLocateIntent, normalizePageTab } from '../../src/desktop/renderer/shell/main-state/tab-id.js';
import { withTab, createPageFromTab } from '../../src/desktop/renderer/shell/main-state/page.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => readFileSync(path.join(repoRoot, rel), 'utf8');
const dirs = [];
const tmpDir = () => { const dir = mkdtempSync(path.join(os.tmpdir(), 'chorus-locate-')); dirs.push(dir); return dir; };
afterEach(() => { while (dirs.length) rmSync(dirs.pop(), { force: true, recursive: true }); });

describe('task-248 location 校验与 legacy anchor', () => {
  it('行号/块 id 合法区间，非法与越界一律不 clamp', () => {
    expect(isValidLine(1)).toBe(true);
    expect(isValidLine(1_000_000)).toBe(true);
    expect(isValidLine(0)).toBe(false);
    expect(isValidLine(1_000_001)).toBe(false);
    expect(isValidLine(2.5)).toBe(false);
    expect(normalizeEvidenceLocation({ startLine: 12, endLine: 30 })).toEqual({ startLine: 12, endLine: 30 });
    expect(normalizeEvidenceLocation({ startLine: 30, endLine: 12 })).toEqual({ startLine: 30 });
    expect(normalizeEvidenceLocation({ startLine: 5, endLine: 5 })).toEqual({ startLine: 5, endLine: 5 });
    expect(normalizeEvidenceLocation({ blockId: 'p-3' })).toEqual({ blockId: 'p-3' });
    expect(normalizeEvidenceLocation({ blockId: 'bad id' })).toBeNull();
    expect(normalizeEvidenceLocation({ startLine: -3 })).toBeNull();
    expect(normalizeEvidenceLocation(null)).toBeNull();
  });

  it('legacy #L12-L30 / #L12 / #block:id 从 path 剥离，anchor 不进 path', () => {
    expect(splitLegacyAnchor('docs/a.md#L12-L30')).toEqual({ path: 'docs/a.md', location: { startLine: 12, endLine: 30 } });
    expect(splitLegacyAnchor('docs/a.md#L12')).toEqual({ path: 'docs/a.md', location: { startLine: 12 } });
    expect(splitLegacyAnchor('docs/a.md#block:p-3')).toEqual({ path: 'docs/a.md', location: { blockId: 'p-3' } });
    expect(splitLegacyAnchor('docs/a.md')).toEqual({ path: 'docs/a.md', location: null });
    expect(splitLegacyAnchor('docs/a.md#L30-L12').location).toEqual({ invalid: 'line-range' });
    expect(splitLegacyAnchor('docs/a.md#wat').location).toEqual({ invalid: 'fragment' });
    const anchor = evidenceAnchor('docs/a.md#L12-L30', null);
    expect(anchor.path).toBe('docs/a.md');
    expect(anchor.location).toEqual({ startLine: 12, endLine: 30 });
    const invalid = evidenceAnchor('docs/a.md#L99-L98', null);
    expect(invalid.invalidAnchor).toBe(true);
    expect(invalid.location).toBeNull();
  });

  it('token/badge/aria 文案与 citation 坐标一致', () => {
    expect(locateToken('docs/a.md', { startLine: 12, endLine: 30 })).toBe('docs/a.md#L12-L30');
    expect(locateToken('docs/a.md', { startLine: 12 })).toBe('docs/a.md#L12');
    expect(locateToken('docs/a.md', null)).toBe('docs/a.md');
    expect(lineBadge({ startLine: 12, endLine: 30 })).toBe('L12–L30');
    expect(lineBadge({ startLine: 12 })).toBe('L12');
    expect(lineBadge(null)).toBe('');
    expect(linePhrase({ startLine: 12, endLine: 30 })).toBe('第12–30行');
    expect(linePhrase(null)).toBe('');
  });
});

describe('task-248 excerpt 唯一匹配兜底', () => {
  const content = ['# 标题', '', '第一段说明。', '唯一一段：决策证据定位必须可追溯。', '', '重复段落。', '重复段落。'].join('\n');

  it('唯一匹配给出精确行号；多匹配/无匹配/过短分别有明确原因', () => {
    const unique = findExcerptMatches(content, '唯一一段：决策证据定位必须可追溯。');
    expect(unique.count).toBe(1);
    expect(unique.startLine).toBe(4);
    expect(excerptLocateMessage(unique).located).toBe(true);

    const multi = findExcerptMatches(content, '重复段落。');
    expect(multi.count).toBe(2);
    expect(excerptLocateMessage(multi)).toMatchObject({ located: false, tone: 'warn' });
    expect(excerptLocateMessage(multi).message).toContain('2 次');

    const none = findExcerptMatches(content, '这段不在文件里');
    expect(none.count).toBe(0);
    expect(excerptLocateMessage(none).message).toContain('未找到');

    expect(excerptNeedle('abc')).toBeNull();
    expect(excerptLocateMessage(findExcerptMatches(content, 'abc')).message).toContain('摘录');
  });

  it('跨行摘录按空白折叠匹配，仍回报起始行', () => {
    const result = findExcerptMatches(content, '第一段说明。 唯一一段');
    expect(result.count).toBe(1);
    expect(result.startLine).toBe(3);
  });
});

describe('task-248 打开意图与目标行解析', () => {
  it('合法 path + anchor → locate；无 anchor → 仍可打开；非法 anchor → 打开 + notice', () => {
    const withAnchor = evidenceOpenIntent({ artifactPath: 'docs/a.md', artifactWorkspace: 'chorus', tabWorkspaceId: 'chorus', activeWorkspaceId: 'chorus', online: true, artifactLocation: { startLine: 12, endLine: 30 } });
    expect(withAnchor.action).toBe('open');
    expect(withAnchor.file.locate).toEqual({ startLine: 12, endLine: 30 });
    expect(withAnchor.file).not.toHaveProperty('notice');

    const noAnchor = evidenceOpenIntent({ artifactPath: 'docs/a.md', artifactWorkspace: 'chorus', tabWorkspaceId: 'chorus', activeWorkspaceId: 'chorus', online: true });
    expect(noAnchor.action).toBe('open');
    expect(noAnchor.file).not.toHaveProperty('locate');

    const badAnchor = evidenceOpenIntent({ artifactPath: 'docs/a.md', artifactWorkspace: 'chorus', tabWorkspaceId: 'chorus', activeWorkspaceId: 'chorus', online: true, artifactLocation: { startLine: 0 } });
    expect(badAnchor.action).toBe('open');
    expect(badAnchor.notice.message).toContain('锚点无效');

    const legacy = evidenceOpenIntent({ artifactPath: 'docs/a.md#L12-L30', artifactWorkspace: 'chorus', tabWorkspaceId: 'chorus', activeWorkspaceId: 'chorus', online: true });
    expect(legacy.file.path).toBe('docs/a.md');
    expect(legacy.file.locate).toEqual({ startLine: 12, endLine: 30 });
  });

  it('path 安全：URL/绝对/穿越/反斜杠/超长不打开', () => {
    for (const bad of ['https://x/y.md', '/etc/passwd', '../x.md', 'docs\\x.md', 'C:/x.md', 'docs/a.md/']) {
      const intent = evidenceOpenIntent({ artifactPath: bad, artifactWorkspace: 'chorus', tabWorkspaceId: 'chorus', activeWorkspaceId: 'chorus', online: true });
      expect(intent.action, bad).toBeNull();
    }
    const excerpt = evidenceOpenIntent({ artifactPath: 'docs/a.md', artifactWorkspace: 'chorus', tabWorkspaceId: 'chorus', activeWorkspaceId: 'chorus', online: true, excerpt: '唯一一段' });
    expect(excerpt.file.excerpt).toBe('唯一一段');
  });

  it('blockId 优先取 block 起始行；缺 anchor 时用 excerpt 匹配行', () => {
    const article = { querySelector: (selector) => (selector === '[data-chorus-block-id="p-3"]' ? { getAttribute: () => '42' } : null) };
    expect(resolveLocateLine(article, { blockId: 'p-3' })).toBe(42);
    expect(resolveLocateLine(article, { startLine: 7 })).toBe(7);
    expect(resolveLocateLine(article, { blockId: 'missing', startLine: 9 })).toBe(9);
    expect(resolveLocateLine(article, null)).toBeNull();
    const blocks = [{ id: 'a', start: 1, end: 5 }, { id: 'b', start: 6, end: 12 }];
    expect(blockForLine(blocks, 8).id).toBe('b');
    expect(blockForLine(blocks, 99)).toBeNull();
  });

  it('引用高亮保持到显式清除，而不是定时闪一下', async () => {
    const attrs = new Map();
    const node = { setAttribute: (key, value) => attrs.set(key, value), removeAttribute: (key) => attrs.delete(key) };
    const clear = markLocated([node]);
    expect(attrs.get('data-evidence-located')).toBe('true');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(attrs.get('data-evidence-located')).toBe('true');
    clear();
    expect(attrs.has('data-evidence-located')).toBe(false);
  });
});

describe('task-248 tab 保留 locate 与同 tab 重定位', () => {
  it('normalizePageTab 保留 locate 且 tab id 不含 anchor', () => {
    const tab = normalizePageTab({ kind: 'file', workspaceId: 'chorus', path: 'docs/a.md', title: 'a.md', locate: { startLine: 12, endLine: 30 }, excerpt: '摘录' });
    expect(tab.id).toBe('file:chorus:docs/a.md');
    expect(tab.locate).toEqual({ location: { startLine: 12, endLine: 30 }, excerpt: '摘录' });
    const plain = normalizePageTab({ kind: 'file', workspaceId: 'chorus', path: 'docs/a.md' });
    expect(plain).not.toHaveProperty('locate');
    expect(normalizeLocateIntent({ startLine: 0 })).toBeNull();
    expect(normalizeLocateIntent({ blockId: 'p-1' })).toEqual({ location: { blockId: 'p-1' } });
  });

  it('同一文件再次打开：status=relocated 且不新增重复 tab', () => {
    let page = createPageFromTab({ kind: 'file', workspaceId: 'chorus', path: 'docs/a.md', title: 'a.md' });
    expect(page.tabs).toHaveLength(1);
    const again = withTab(page, { kind: 'file', workspaceId: 'chorus', path: 'docs/a.md', title: 'a.md', locate: { startLine: 8 } });
    expect(again.status).toBe('relocated');
    expect(again.locate).toEqual({ location: { startLine: 8 } });
    expect(again.page.tabs).toHaveLength(1);
    const focused = withTab(again.page, { kind: 'file', workspaceId: 'chorus', path: 'docs/a.md', title: 'a.md' });
    expect(focused.status).toBe('focused');
  });
});

describe('task-248 渲染层接线', () => {
  it('证据链接带行号 badge/aria/tooltip data attrs，且无原生 title', () => {
    const view = read('src/desktop/renderer/decisions-view.js');
    expect(view).toContain('decision-evidence-line-badge');
    expect(view).toContain('data-decision-evidence-start-line');
    expect(view).toContain('data-decision-evidence-end-line');
    expect(view).toContain('data-decision-evidence-block-id');
    expect(view).toContain('data-decision-evidence-excerpt');
    expect(view).toContain('aria-label="打开证据');
    expect(view).toContain('locateToken');
    expect(view).not.toContain('agent-file-link" type="button" title=');
  });

  it('FilePage 通过 locateByReference 统一入口调用滚动定位与持久高亮', () => {
    const fileContent = read('src/desktop/renderer/shell/content/file-content.js');
    expect(fileContent).toContain('tab.locate');
    expect(fileContent).toContain('locateByReference');
    expect(fileContent).toContain('createFileLocate');
    const fileLocate = read('src/desktop/renderer/shell/content/file-locate.js');
    expect(fileLocate).toContain('locateByReference');
    expect(fileLocate).toContain('locateState');
    const views = read('src/desktop/renderer/reading/memoria-preview/b3/views.js');
    expect(views).toContain('locateByReference');
    expect(views).toContain('flushPendingLocate');
    const locate = read('src/desktop/renderer/reading/memoria-preview/b3/locate.js');
    expect(locate).toContain("splitController.smoothToLine(line)");
    expect(locate).toContain('clearActiveHighlight');
    expect(locate).toContain('未找到第');
    const css = read('src/desktop/renderer/shell/shell.css');
    expect(css).toContain('[data-evidence-located="true"]');
    const tabsView = read('src/desktop/renderer/shell/tabs-view.js');
    expect(tabsView).toContain('locateByReference');
    expect(tabsView).toContain('locateRegion');
  });

  it('端到端数据文件：真实证据带 excerpt 且可解析', () => {
    const dir = tmpDir();
    const file = path.join(dir, 'decisions.jsonl');
    writeFileSync(file, `${JSON.stringify({ schema: 'chorus/decision/v1', id: 'D-9001', idempotencyKey: 'k', title: 't', summary: 's', kind: 'choose', blocking: false, revision: 1, status: 'pending', createdAt: 1, updatedAt: 1, options: [{ id: 'A', label: 'a' }], evidence: [{ label: '设计', path: 'docs/design/brand/x.md', excerpt: '唯一一段：决策证据定位必须可追溯。' }] })}\n`);
    const record = JSON.parse(readFileSync(file, 'utf8').trim());
    const anchor = evidenceAnchor(record.evidence[0].path, record.evidence[0].location);
    expect(anchor.path).toBe('docs/design/brand/x.md');
    expect(anchor.location).toBeNull();
    expect(findExcerptMatches('唯一一段：决策证据定位必须可追溯。\n', record.evidence[0].excerpt).count).toBe(1);
  });
});

describe('task-254 三处证据定位 UX 小修', () => {
  it('越界/无匹配/多匹配等定位失败清空 data-locate-line，保留状态文案与 locateState=missing', () => {
    const statuses = [];
    const element = { dataset: {} };
    const locator = createFileLocate({ element, status: (text, tone) => statuses.push([text, tone]) });

    locator.apply({ located: true, line: 3, mode: 'preview', message: '已定位到第 3 行' });
    expect(element.dataset.locateLine).toBe('3');
    expect(element.dataset.locateState).toBe('located');

    // 越界：上一次成功行号必须被清掉，不能残留成 3。
    locator.apply({ located: false, mode: 'preview', message: '未找到第 179 行（共 129 行）；未做定位。', tone: 'warn' });
    expect(element.dataset.locateLine).toBeUndefined();
    expect(element.dataset.locateState).toBe('missing');
    expect(element.dataset.locateNotice).toBe('未找到第 179 行（共 129 行）；未做定位。');
    expect(statuses.at(-1)).toEqual(['未找到第 179 行（共 129 行）；未做定位。', 'warn']);

    // 无匹配、多匹配同样清理；再次成功后行号才重新出现。
    locator.apply({ located: true, line: 7, mode: 'preview', message: '已定位到第 7 行' });
    expect(element.dataset.locateLine).toBe('7');
    locator.apply({ located: false, mode: 'preview', message: '文件中未找到该证据摘录；已打开文件顶部。' });
    expect(element.dataset.locateLine).toBeUndefined();
    locator.apply({ located: false, mode: 'preview', message: '摘录出现 12 次；已打开文件顶部。' });
    expect(element.dataset.locateLine).toBeUndefined();
    expect(element.dataset.locateState).toBe('missing');
  });

  it('唯一 excerpt 匹配保留专用文案，行号仍正确，且不被通用「已定位到第 N 行」覆盖', () => {
    const content = ['# 标题', '', '第一段说明。', '唯一一段：决策证据定位必须可追溯。', '', '重复段落。'].join('\n');
    const node = {
      dataset: {},
      getBoundingClientRect: () => ({ top: 0 }),
      setAttribute() {},
      removeAttribute() {},
    };
    const sourcePane = {
      scrollTop: 0,
      scrollTo() {},
      getBoundingClientRect: () => ({ top: 0 }),
      querySelector: () => node,
    };
    const statuses = [];
    const excerpt = '唯一一段：决策证据定位必须可追溯。';
    const result = locateInViews({
      article: { dataset: {}, children: [] }, previewPane: null, sourcePane, mode: 'source',
      location: null, excerpt, content, status: (text, tone) => statuses.push([text, tone]),
    });
    expect(result.located).toBe(true);
    expect(result.line).toBe(4);
    expect(result.message).toContain('按证据摘录唯一定位到第 4 行');
    expect(result.message).not.toContain('已定位到第 4 行');
    expect(statuses.at(-1)?.[0]).toBe(result.message);

    // 普通行号锚点仍使用通用文案，专用文案不误伤主路径。
    const generic = locateInViews({
      article: { dataset: {}, children: [] }, previewPane: null, sourcePane, mode: 'source',
      location: { startLine: 4 }, content,
    });
    expect(generic.message).toContain('已定位到第 4 行');
  });

  it('非法路径不可点/不可越界，但在 UI 上有可见「路径不可用」提示', () => {
    const decision = {
      id: 'D-254', title: 't', summary: 's', status: 'pending', kind: 'choose',
      revision: 1, createdAt: 1, updatedAt: 1, options: [],
      evidence: [{ label: '非法路径', path: '../AGENTS.md' }, { label: '合法证据', path: 'docs/a.md' }],
    };
    const html = renderDecisionDetail(decision, { actions: false, workspaceId: 'chorus' });
    const items = html.match(/<li>[\s\S]*?<\/li>/g) ?? [];
    const unsafe = items.find((item) => item.includes('非法路径')) ?? '';
    const safe = items.find((item) => item.includes('合法证据')) ?? '';

    expect(unsafe).toContain('路径不可用');
    expect(unsafe).toContain('data-testid="decision-evidence-unavailable"');
    expect(unsafe).not.toContain('<button');
    expect(unsafe).not.toContain('data-decision-evidence-path');
    expect(unsafe).not.toContain('../AGENTS.md#L');
    expect(safe).toContain('data-decision-evidence-path="docs/a.md"');
    expect(safe).not.toContain('路径不可用');
  });
});
