/**
 * Memoria vendor — 块级 HTML 源码桥属性（B1 block-level bridge）
 * 上游：.refs/memoria/src/memoria/ui/static/app/js/markdown-preview.js
 * 上游 commit：bcb5df957e6ca63ad938e12de4647d165dc12680（Memoria v0.4.18）
 * 原文件 sha256：80b1bff6f2ec80e83d1576ac94dbf9f75b5e716c10bbe49ea76ee060293cabd6
 * 原行范围：1070-1101（attachLineAttrs）
 * 许可：AGPL-3.0，见 ../LICENSE-MEMORIA-AGPL.txt
 * 修改：TS 化；不再注入 Memoria 私有 -src-block 行号，改为 Chorus block id + startLine/endLine；无 sourceMap 时标 unmapped。
 */
import type { SourceBlock } from './block-scan.js';
import { escAttr } from './dom-utils.js';

export interface SourceMapBlockLike {
  id?: string;
  type?: string;
  range?: { startLine?: number; endLine?: number };
}

const SINGLE_ROOT_RE = /^<([a-zA-Z][a-zA-Z0-9]*)([^>]*)>[\s\S]*<\/\1>$/;

/** 给单个 block HTML 的根元素追加 Chorus bridge 属性。 */
export function attachBlockAttrs(html: string, block: SourceBlock, sourceMap: readonly SourceMapBlockLike[] = []): string {
  const value = String(html ?? '').trim();
  if (value === '') return '';
  const mapped = findMappedBlock(sourceMap, block);
  const id = mapped?.id ?? `memoria-L${block.startLine}`;
  const attrs = [
    `data-chorus-block-id="${escAttr(id)}"`,
    `data-chorus-block-kind="${escAttr(block.kind)}"`,
    `data-src-start-line="${block.startLine}"`,
    `data-src-end-line="${block.endLine}"`,
    mapped ? 'data-chorus-mapped="true"' : 'data-chorus-unmapped="true"',
  ].join(' ');
  if (!SINGLE_ROOT_RE.test(value)) return `<div ${attrs}>${value}</div>`;
  return value.replace(/^<([a-zA-Z][a-zA-Z0-9]*)/, `<$1 ${attrs}`);
}

function findMappedBlock(sourceMap: readonly SourceMapBlockLike[], block: SourceBlock): SourceMapBlockLike | undefined {
  return sourceMap.find((entry) => entry.range?.startLine === block.startLine)
    ?? sourceMap.find((entry) => (entry.range?.startLine ?? 0) <= block.startLine && (entry.range?.endLine ?? 0) >= block.startLine);
}
