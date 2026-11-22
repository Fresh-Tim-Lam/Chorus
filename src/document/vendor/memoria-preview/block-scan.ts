/**
 * Memoria vendor — 源码块扫描（B1 基础骨架）
 * 上游：.refs/memoria/src/memoria/ui/static/app/js/markdown-preview.js
 * 上游 commit：bcb5df957e6ca63ad938e12de4647d165dc12680（Memoria v0.4.18）
 * 原文件 sha256：80b1bff6f2ec80e83d1576ac94dbf9f75b5e716c10bbe49ea76ee060293cabd6
 * 原行范围：908-1069（splitSourceBlocks）
 * 许可：AGPL-3.0，见 ../LICENSE-MEMORIA-AGPL.txt
 * 修改：TS 化；B1 只保留 frontmatter/fence/heading/hr/blockquote/list/paragraph；删除 math/blank 分支，空行只缩短连续块。
 */
import { isAtxHeading, isBlankLine, isBlockquoteLine, isFenceLine, isHrLine, isOlItem, isUlItem } from './dom-utils.js';

export type SourceBlockKind = 'frontmatter' | 'fence' | 'heading' | 'hr' | 'blockquote' | 'list' | 'paragraph';

export interface SourceBlock {
  kind: SourceBlockKind;
  startLine: number;
  endLine: number;
  markdown: string;
}

export function splitSourceBlocks(body: string): SourceBlock[] {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const blocks: SourceBlock[] = [];
  let i = 0;

  if (lines[0]?.trim() === '---') {
    let j = 1;
    while (j < lines.length && lines[j]?.trim() !== '---') j += 1;
    if (j < lines.length) {
      blocks.push({ kind: 'frontmatter', startLine: 1, endLine: j + 1, markdown: lines.slice(0, j + 1).join('\n') });
      i = j + 1;
    }
  }

  while (i < lines.length) {
    if (isBlankLine(lines[i] ?? '')) {
      i += 1;
      continue;
    }
    const start = i;
    const line = lines[i] ?? '';
    if (isFenceLine(line)) {
      const fence = (line.trim().match(/^[`~]+/) ?? [''])[0];
      let j = i + 1;
      while (j < lines.length) {
        if ((lines[j] ?? '').trim().startsWith(fence)) {
          j += 1;
          break;
        }
        j += 1;
      }
      blocks.push({ kind: 'fence', startLine: start + 1, endLine: j, markdown: lines.slice(start, j).join('\n') });
      i = j;
      continue;
    }
    if (isAtxHeading(line)) {
      blocks.push({ kind: 'heading', startLine: start + 1, endLine: start + 1, markdown: line });
      i += 1;
      continue;
    }
    if (isHrLine(line)) {
      blocks.push({ kind: 'hr', startLine: start + 1, endLine: start + 1, markdown: line });
      i += 1;
      continue;
    }
    if (isBlockquoteLine(line)) {
      let j = i + 1;
      while (j < lines.length && !isBlankLine(lines[j] ?? '') && isBlockquoteLine(lines[j] ?? '')) j += 1;
      blocks.push({ kind: 'blockquote', startLine: start + 1, endLine: j, markdown: lines.slice(start, j).join('\n') });
      i = j;
      continue;
    }
    if (isUlItem(line) || isOlItem(line)) {
      let j = i + 1;
      while (j < lines.length) {
        const next = lines[j] ?? '';
        if (isBlankLine(next)) {
          let k = j + 1;
          while (k < lines.length && isBlankLine(lines[k] ?? '')) k += 1;
          if (k < lines.length && (isUlItem(lines[k] ?? '') || isOlItem(lines[k] ?? ''))) {
            j = k;
            continue;
          }
          break;
        }
        if (isUlItem(next) || isOlItem(next) || /^\s{2,}\S/.test(next)) {
          j += 1;
          continue;
        }
        break;
      }
      blocks.push({ kind: 'list', startLine: start + 1, endLine: j, markdown: lines.slice(start, j).join('\n') });
      i = j;
      continue;
    }
    let j = i + 1;
    while (j < lines.length) {
      const next = lines[j] ?? '';
      if (isBlankLine(next) || isAtxHeading(next) || isFenceLine(next) || isHrLine(next) || isBlockquoteLine(next) || isUlItem(next) || isOlItem(next)) break;
      j += 1;
    }
    blocks.push({ kind: 'paragraph', startLine: start + 1, endLine: j, markdown: lines.slice(start, j).join('\n') });
    i = j;
  }
  return blocks;
}
