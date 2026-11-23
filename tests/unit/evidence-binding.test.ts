import { describe, expect, it } from 'vitest';
import {
  createEvidenceRef,
  resolveEvidenceRef,
  rebindEvidenceRef,
  unbindEvidenceRef,
  verifyEvidenceRefs,
  sha256HexSync,
} from '../../src/desktop/renderer/shell/decisions/evidence-binding.js';
import { locateInViews } from '../../src/desktop/renderer/reading/memoria-preview/b3/locate.js';

const DOC = [
  '# Title',
  '',
  '### 3.6 metrics kind',
  '',
  'the unique marker line',
  '',
  'tail',
].join('\n');
const INSERTED = ['# Title', '', 'inserted line', '', '### 3.6 metrics kind', '', 'the unique marker line', '', 'tail'].join('\n');

const ctx = (content: string) => {
  const node = { dataset: {}, getBoundingClientRect: () => ({ top: 0 }), setAttribute() {}, removeAttribute() {} };
  return {
    article: { dataset: {}, children: [], querySelectorAll: () => [] },
    previewPane: null,
    sourcePane: { scrollTop: 0, scrollTo() {}, getBoundingClientRect: () => ({ top: 0 }), querySelector: () => node },
    mode: 'source',
    splitController: null,
    content,
  };
};

describe('D-137 证据绑定生命周期', () => {
  it('同步 SHA-256 与标准向量一致', () => {
    expect(sha256HexSync('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256HexSync('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });

  it('createEvidenceRef 固化 fileSha256/excerptHash，裸 path 拒绝', () => {
    const ref = createEvidenceRef({
      path: 'docs/a.md',
      location: { startLine: 5 },
      excerpt: 'the unique marker line',
      content: DOC,
    });
    expect(ref).toMatchObject({ path: 'docs/a.md', location: { startLine: 5 } });
    expect(ref?.binding?.fileSha256).toBe(sha256HexSync(DOC));
    expect(ref?.binding?.excerptHash).toBe(sha256HexSync('the unique marker line'));
    expect(createEvidenceRef({ path: 'docs/a.md', content: DOC })).toBeNull();
  });

  it('同 sha 为 exact；插入行后唯一摘录命中为 rebound 并记录行号漂移', () => {
    const ref = createEvidenceRef({ path: 'docs/a.md', location: { startLine: 5 }, excerpt: 'the unique marker line', content: DOC })!;
    expect(resolveEvidenceRef(ref, DOC).status).toBe('exact');
    const moved = resolveEvidenceRef(ref, INSERTED);
    expect(moved.status).toBe('rebound');
    expect(moved).toMatchObject({ fromLine: 5, toLine: 7 });
    expect(moved.message).toContain('原第 5 行');
    expect(moved.message).toContain('第 7 行');
  });

  it('blockId 可重绑；多摘录 stale；无匹配 unbound', () => {
    const byBlock = createEvidenceRef({ path: 'docs/b.md', location: { blockId: 'memoria-L1', startLine: 3 }, content: DOC })!;
    const rebound = resolveEvidenceRef(byBlock, INSERTED, { blockLines: { 'memoria-L1': 5 } });
    expect(rebound.status).toBe('rebound');
    expect(rebound.location?.startLine).toBe(5);

    const multi = createEvidenceRef({ path: 'docs/c.md', location: { startLine: 1 }, excerpt: 'tail', content: `${DOC}\ntail\n` })!;
    expect(resolveEvidenceRef(multi, `${DOC}\ntail\nextra\n`).status).toBe('stale');
    const none = createEvidenceRef({ path: 'docs/d.md', location: { startLine: 1 }, excerpt: 'the unique marker line', content: DOC })!;
    expect(resolveEvidenceRef(none, 'nothing here').status).toBe('unbound');
  });

  it('旧证据无 binding 返回 legacy；显式章节失败不许摘录救回', () => {
    expect(resolveEvidenceRef({ path: 'docs/a.md', location: { startLine: 5 } }, DOC).status).toBe('legacy');
    const withSection = createEvidenceRef({ path: 'docs/a.md', location: { startLine: 5 }, excerpt: 'the unique marker line', content: DOC, section: '9.9' })!;
    const result = resolveEvidenceRef(withSection, INSERTED);
    expect(result.status).toBe('stale');
    expect(result.message).toContain('§9.9');
  });

  it('rebind/unbind 返回新记录，不改旧 ref', () => {
    const ref = createEvidenceRef({ path: 'docs/a.md', location: { startLine: 5 }, excerpt: 'the unique marker line', content: DOC })!;
    const rebound = rebindEvidenceRef(ref, INSERTED, { at: 9 });
    expect(rebound.status).toBe('rebound');
    expect(rebound.ref).not.toBe(ref);
    expect(ref.location?.startLine).toBe(5);
    expect(rebound.drift).toMatchObject({ fromLine: 5, toLine: 7, at: 9, reason: 'rebound' });
    const unbound = unbindEvidenceRef(ref, 'user-request', { at: 10 });
    expect(unbound).toMatchObject({ unbound: true, unboundReason: 'user-request', unboundAt: 10 });
    expect(ref).not.toHaveProperty('unbound');
  });

  it('verifyEvidenceRefs 批量返回状态', () => {
    const ref = createEvidenceRef({ path: 'docs/a.md', location: { startLine: 5 }, excerpt: 'the unique marker line', content: DOC })!;
    const results = verifyEvidenceRefs([ref], { 'docs/a.md': INSERTED });
    expect(results[0]).toMatchObject({ path: 'docs/a.md', status: 'rebound', toLine: 7 });
  });

  it('locateInViews 消费 rebound 文案并跳到新行', () => {
    const ref = createEvidenceRef({ path: 'docs/a.md', location: { startLine: 5 }, excerpt: 'the unique marker line', content: DOC })!;
    const result = locateInViews({ ...ctx(INSERTED), binding: ref });
    expect(result.located).toBe(true);
    expect(result.line).toBe(7);
    expect(result.message).toContain('证据已重绑到第 7 行（原第 5 行）');
    expect(result).toMatchObject({ binding: true, rebound: true });
  });
});
