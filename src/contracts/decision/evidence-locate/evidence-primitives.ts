import type { ExcerptMatchResult, HeadingMatchResult, LocateNote, SectionMatchResult, TokenMatchResult } from './evidence-types.js';
/** 证据定位的纯原语：摘录 / 章节 / token / heading / SHA。单一 resolver 的共享依赖。 */

const EXCERPT_MAX = 1000;
const MIN_NEEDLE = 4;
const MAX_NEEDLE = 240;
const MAX_HITS = 50;

export function normalizeExcerptText(text: unknown): string {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

export function excerptNeedle(excerpt: unknown): string | null {
  if (typeof excerpt !== 'string') return null;
  const flattened = normalizeExcerptText(excerpt.slice(0, EXCERPT_MAX));
  return flattened.length < MIN_NEEDLE ? null : flattened.slice(0, MAX_NEEDLE);
}

function flattenWithLines(raw: string): { text: string; lineOf: number[] } {
  let text = '';
  const lineOf: number[] = [];
  let line = 1;
  let i = 0;
  while (i < raw.length) {
    const ch = raw[i] ?? '';
    if (/\s/.test(ch)) {
      while (i < raw.length && /\s/.test(raw[i] ?? '')) {
        if (raw[i] === '\n') line += 1;
        i += 1;
      }
      if (text.length > 0 && !text.endsWith(' ')) { text += ' '; lineOf.push(line); }
      continue;
    }
    text += ch;
    lineOf.push(line);
    i += 1;
  }
  return { text: text.trimEnd(), lineOf };
}

export function findExcerptMatches(content: unknown, excerpt: unknown): ExcerptMatchResult {
  const needle = excerptNeedle(excerpt);
  if (!needle) return { needle: null, count: 0, startLine: null, endLine: null };
  const { text, lineOf } = flattenWithLines(String(content ?? ''));
  const hits: number[] = [];
  let from = 0;
  while (hits.length < MAX_HITS) {
    const hit = text.indexOf(needle, from);
    if (hit < 0) break;
    hits.push(hit);
    from = hit + 1;
  }
  if (hits.length === 0) return { needle, count: 0, startLine: null, endLine: null };
  const first = hits[0] ?? 0;
  const startLine = lineOf[first] ?? 1;
  const endLine = lineOf[first + needle.length - 1] ?? startLine;
  return { needle, count: hits.length, startLine, endLine: Math.max(startLine, endLine) };
}

export function excerptLocateMessage(result: ExcerptMatchResult | null): LocateNote {
  if (!result || !result.needle) return { located: false, tone: 'neutral', message: '该证据没有行号锚点，摘录过短无法唯一定位；已打开文件顶部。' };
  if (result.count === 1) return { located: true, tone: 'ok', message: `按证据摘录唯一定位到第 ${result.startLine} 行。` };
  if (result.count > 1) return { located: false, tone: 'warn', message: `证据摘录在文件中出现 ${result.count} 次，无法唯一确定位置；已打开文件顶部，请人工核对。` };
  return { located: false, tone: 'warn', message: '文件中未找到该证据摘录（文件可能已变化）；已打开文件顶部，请人工核对。' };
}

export function sectionFromLabel(label: unknown): string | null {
  if (typeof label !== 'string') return null;
  const text = normalizeExcerptText(label);
  const explicit = /§\s*(\d+(?:\.\d+)*)(?![\d.])/.exec(text);
  if (explicit) return explicit[1] ?? null;
  const bare = /(?:^|[\s（([【])(\d+(?:\.\d+)+)(?![\d.])(?=$|[\s）)\]】】，,。：:])/.exec(text);
  return bare?.[1] ?? null;
}

export function findSectionHeading(content: unknown, section: unknown): SectionMatchResult {
  const key = typeof section === 'string' ? section.trim() : '';
  if (!key) return { section: null, count: 0, startLine: null };
  const lines = String(content ?? '').split('\n');
  const hits: number[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const match = /^#{1,6}[ \t]+(\d+(?:\.\d+)*)(?!\d|\.\d)(?=[ \t　]|[.．]|$)/.exec(lines[i] ?? '');
    if (match?.[1] === key) hits.push(i + 1);
    if (hits.length > MAX_HITS) break;
  }
  if (hits.length === 0) return { section: key, count: 0, startLine: null };
  return { section: key, count: hits.length, startLine: hits[0] ?? null };
}

export function sectionLocateMessage(result: SectionMatchResult | null): LocateNote {
  if (!result?.section) return { located: false, tone: 'neutral', message: '' };
  const key = `§${result.section}`;
  if (result.count === 1) return { located: true, tone: 'ok', message: `按证据章节 ${key} 定位到标题第 ${result.startLine} 行。` };
  if (result.count > 1) return { located: false, tone: 'warn', message: `章节 ${key} 在文件中出现 ${result.count} 个标题，无法唯一确定位置；已打开文件顶部，请人工核对。` };
  return { located: false, tone: 'warn', message: `文件中未找到章节 ${key} 对应的标题（文件可能已变化）；已打开文件顶部，请人工核对。` };
}

const TOKEN_NOISE = new Set([
  '证据', '文档', '文件', '参考', '说明', '请求', '决策', '章节', '见', 'disable', 'request', 'evidence', 'section',
]);
const TOKEN_RE = /[A-Za-z]\d+\b|[A-Za-z][A-Za-z0-9_-]{2,}|[\u4e00-\u9fff]{2,}|\d+(?:\.\d+)+/g;

export function evidenceTokens(label: unknown, excerpt: unknown): string[] {
  const raw = `${typeof label === 'string' ? label : ''} ${typeof excerpt === 'string' ? excerpt : ''}`;
  const tokens: string[] = [];
  for (const match of raw.match(TOKEN_RE) ?? []) {
    const token = match.toLowerCase();
    if (TOKEN_NOISE.has(token)) continue;
    if (!tokens.includes(token)) tokens.push(token);
    if (tokens.length >= 12) break;
  }
  return tokens;
}

export function findTokenLine(content: unknown, label: unknown, excerpt: unknown): TokenMatchResult {
  const tokens = evidenceTokens(label, excerpt);
  if (tokens.length < 2) return { tokens, count: 0, startLine: null, score: 0, matched: [] };
  const lines = String(content ?? '').split('\n');
  const hits: Array<{ line: number; score: number; matched: string[] }> = [];
  for (let i = 0; i < lines.length; i += 1) {
    const lower = (lines[i] ?? '').toLowerCase();
    const matched = tokens.filter((token) => lower.includes(token));
    if (matched.length < 2) continue;
    const heading = /^#{1,6}[ \t]+/.test(lines[i] ?? '') ? 1 : 0;
    hits.push({ line: i + 1, score: matched.length + heading, matched });
  }
  if (hits.length === 0) return { tokens, count: 0, startLine: null, score: 0, matched: [] };
  const topScore = Math.max(...hits.map((hit) => hit.score));
  const top = hits.filter((hit) => hit.score === topScore);
  const topHit = top[0];
  const acceptable = topScore >= 3 && Boolean(topHit && topHit.matched.length >= 2);
  if (!acceptable) return { tokens, count: top.length, startLine: null, score: topScore, matched: topHit?.matched ?? [] };
  if (top.length !== 1) return { tokens, count: top.length, startLine: null, score: topScore, matched: topHit?.matched ?? [] };
  return { tokens, count: 1, startLine: topHit?.line ?? null, score: topScore, matched: topHit?.matched ?? [] };
}

export function tokenLocateMessage(result: TokenMatchResult | null): LocateNote {
  if (!result?.tokens || result.tokens.length < 2) return { located: false, tone: 'warn', message: '证据关键词不足，无法唯一确定位置；已打开文件顶部，请人工核对。' };
  if (result.count === 1 && result.startLine) return { located: true, tone: 'ok', message: `按证据关键词唯一定位到第 ${result.startLine} 行。` };
  if (result.count === 1) return { located: false, tone: 'warn', message: '证据关键词匹配分数不足，无法唯一定位；已打开文件顶部，请人工核对。' };
  if (result.count > 1) return { located: false, tone: 'warn', message: `证据关键词匹配到 ${result.count} 个高分位置，无法唯一定位；已打开文件顶部，请人工核对。` };
  return { located: false, tone: 'warn', message: '文件中未找到与证据关键词唯一对应的位置；已打开文件顶部，请人工核对。' };
}

export function findHeadingLine(content: unknown, label: unknown): HeadingMatchResult {
  const tokens = evidenceTokens(label, '');
  if (tokens.length === 0) return { tokens, count: 0, startLine: null, score: 0 };
  const lines = String(content ?? '').split('\n');
  const hits: Array<{ line: number; score: number; matched: string[] }> = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^#{1,6}[ \t]+/.test(lines[i] ?? '')) continue;
    const lower = (lines[i] ?? '').toLowerCase();
    const matched = tokens.filter((token) => lower.includes(token));
    if (matched.length === 0) continue;
    const idBoost = matched.some((token) => /^[a-z]\d+$/.test(token)) ? 2 : 0;
    hits.push({ line: i + 1, score: matched.length + idBoost, matched });
  }
  if (hits.length === 0) return { tokens, count: 0, startLine: null, score: 0 };
  const topScore = Math.max(...hits.map((hit) => hit.score));
  const top = hits.filter((hit) => hit.score === topScore);
  if (top.length !== 1) return { tokens, count: top.length, startLine: null, score: topScore };
  return { tokens, count: 1, startLine: top[0]?.line ?? null, score: topScore };
}

export function headingLocateMessage(result: HeadingMatchResult | null): LocateNote {
  if (!result?.tokens || result.tokens.length === 0) return { located: false, tone: 'warn', message: '证据标签没有可定位关键词；已打开文件顶部，请人工核对。' };
  if (result.count === 1 && result.startLine) return { located: true, tone: 'ok', message: `按证据标签标题唯一定位到第 ${result.startLine} 行。` };
  if (result.count > 1) return { located: false, tone: 'warn', message: `证据标签匹配到 ${result.count} 个标题，无法唯一定位；已打开文件顶部，请人工核对。` };
  return { located: false, tone: 'warn', message: '文件中未找到与证据标签对应的标题；已打开文件顶部，请人工核对。' };
}

// ---- SHA-256（浏览器与 Node 共用） ----
const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];
const rotr = (x: number, n: number) => ((x >>> n) | (x << (32 - n))) >>> 0;
const hex = (value: number) => value.toString(16).padStart(8, '0');

export function sha256HexSync(text: unknown): string {
  const bytes = new TextEncoder().encode(String(text ?? ''));
  const bitLen = bytes.length * 8;
  const padded = new Uint8Array((((bytes.length + 9) >> 6) + 1) << 6);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padded.length - 4, bitLen >>> 0, false);
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Uint32Array(64);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const w15 = w[i - 15] ?? 0;
      const w2 = w[i - 2] ?? 0;
      const w16 = w[i - 16] ?? 0;
      const w7 = w[i - 7] ?? 0;
      const s0 = rotr(w15, 7) ^ rotr(w15, 18) ^ (w15 >>> 3);
      const s1 = rotr(w2, 17) ^ rotr(w2, 19) ^ (w2 >>> 10);
      w[i] = (w16 + s0 + w7 + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h as [number, number, number, number, number, number, number, number];
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i]! + w[i]!) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] = (h[0]! + a) >>> 0; h[1] = (h[1]! + b) >>> 0; h[2] = (h[2]! + c) >>> 0; h[3] = (h[3]! + d) >>> 0;
    h[4] = (h[4]! + e) >>> 0; h[5] = (h[5]! + f) >>> 0; h[6] = (h[6]! + g) >>> 0; h[7] = (h[7]! + hh) >>> 0;
  }
  return h.map(hex).join('');
}

export const excerptHash = (excerpt: unknown) => sha256HexSync(normalizeExcerptText(excerpt));
