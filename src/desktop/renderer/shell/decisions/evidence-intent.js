/**
 * 决策证据 → FilePage 打开意图：path 安全 + legacy anchor 解析 + excerpt/章节/关键词兜底 + 在线/当前工作区判定。
 * 纯函数（无 DOM）；旧证据没有 location 时按通用兼容链找唯一位置，多/无匹配只提示，绝不静默或硬编码。
 */
import { normalizeEvidencePath } from './evidence-path.js';
import { normalizeEvidenceLocation, splitLegacyAnchor } from './evidence-location.js';

const basename = (filePath) => filePath.split('/').pop() || filePath;
const EXCERPT_MAX = 1000;
const MIN_NEEDLE = 4;
const MAX_NEEDLE = 240;
const MAX_HITS = 50;

/** 从 evidence 记录或 DOM dataset 得到 {path, location, invalidAnchor}；anchor 永不塞进 path。 */
export function evidenceAnchor(rawPath, rawLocation) {
  const legacy = splitLegacyAnchor(rawPath);
  const fromLegacy = legacy.location && !legacy.location.invalid ? legacy.location : null;
  const invalidLegacyAnchor = Boolean(legacy.location?.invalid);
  const fromField = normalizeEvidenceLocation(rawLocation);
  return {
    path: legacy.path,
    location: fromField ?? fromLegacy,
    invalidAnchor: invalidLegacyAnchor || (rawLocation !== undefined && rawLocation !== null && !fromField),
  };
}

/** 与渲染层一致的空白折叠：换行/多空格折叠为单空格，便于跨行边界匹配。 */
export function normalizeExcerptText(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

/** excerpt → needle：折叠空白并截断；过短（<4 字）返回 null，不足以免歧义。 */
export function excerptNeedle(excerpt) {
  if (typeof excerpt !== 'string') return null;
  const flattened = normalizeExcerptText(excerpt.slice(0, EXCERPT_MAX));
  return flattened.length < MIN_NEEDLE ? null : flattened.slice(0, MAX_NEEDLE);
}

/** 内容 → 折叠文本 + 每个折叠字符对应的原始 1-based 行号；换行同样折叠成单个空格。 */
function flattenWithLines(raw) {
  let text = '';
  const lineOf = [];
  let line = 1;
  let i = 0;
  while (i < raw.length) {
    const ch = raw[i];
    if (/\s/.test(ch)) {
      // 连续空白（含换行）折叠为一个空格；换行推进行号，便于跨行摘录仍映射到起始行。
      while (i < raw.length && /\s/.test(raw[i])) {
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

/** 在 content 中查找 needle；`count` 为出现次数，0 表示文件已无该摘录。 */
export function findExcerptMatches(content, excerpt) {
  const needle = excerptNeedle(excerpt);
  if (!needle) return { needle: null, count: 0, startLine: null, endLine: null };
  const { text, lineOf } = flattenWithLines(String(content ?? ''));
  const hits = [];
  let from = 0;
  while (hits.length < MAX_HITS) {
    const hit = text.indexOf(needle, from);
    if (hit < 0) break;
    hits.push(hit);
    from = hit + 1;
  }
  if (hits.length === 0) return { needle, count: 0, startLine: null, endLine: null };
  const startLine = lineOf[hits[0]] ?? 1;
  const endLine = lineOf[hits[0] + needle.length - 1] ?? startLine;
  return { needle, count: hits.length, startLine, endLine: Math.max(startLine, endLine) };
}

/** locate 提示文案：唯一匹配/多匹配/无匹配/摘录过短分别给出明确原因。 */
export function excerptLocateMessage(result) {
  if (!result || !result.needle) return { located: false, tone: 'neutral', message: '该证据没有行号锚点，摘录过短无法唯一定位；已打开文件顶部。' };
  if (result.count === 1) return { located: true, tone: 'ok', message: `按证据摘录唯一定位到第 ${result.startLine} 行。` };
  if (result.count > 1) return { located: false, tone: 'warn', message: `证据摘录在文件中出现 ${result.count} 次，无法唯一确定位置；已打开文件顶部，请人工核对。` };
  return { located: false, tone: 'warn', message: '文件中未找到该证据摘录（文件可能已变化）；已打开文件顶部，请人工核对。' };
}

/**
 * 从证据 label 解析章节号：优先 `§` 显式标记（支持 3 与 3.6），其次被空白/括号包围的多级编号。
 * 裸写单级数字仍不猜（可能是年份/编号）；只有 §3 这种显式标记才允许单级章节，解析不出返回 null。
 */
export function sectionFromLabel(label) {
  if (typeof label !== 'string') return null;
  const text = normalizeExcerptText(label);
  const explicit = /§\s*(\d+(?:\.\d+)*)(?![\d.])/.exec(text);
  if (explicit) return explicit[1];
  const bare = /(?:^|[\s（([【])(\d+(?:\.\d+)+)(?![\d.])(?=$|[\s）)\]】】，,。：:])/.exec(text);
  return bare?.[1] ?? null;
}

/** 在 Markdown 内容中按章节号找标题行；0 个或 >1 个都只回报 count，由调用方给可见提示，不 clamp、不伪造。 */
export function findSectionHeading(content, section) {
  const key = typeof section === 'string' ? section.trim() : '';
  if (!key) return { section: null, count: 0, startLine: null };
  const lines = String(content ?? '').split('\n');
  const hits = [];
  for (let i = 0; i < lines.length; i += 1) {
    const match = /^#{1,6}[ \t]+(\d+(?:\.\d+)*)(?!\d|\.\d)(?=[ \t　]|[.．]|$)/.exec(lines[i]);
    if (match?.[1] === key) hits.push(i + 1);
    if (hits.length > MAX_HITS) break;
  }
  if (hits.length === 0) return { section: key, count: 0, startLine: null };
  return { section: key, count: hits.length, startLine: hits[0] };
}

/** 章节兜底提示：唯一标题给行号；多标题/无标题明确说明原因，不假装定位成功。 */
export function sectionLocateMessage(result) {
  if (!result?.section) return { located: false, tone: 'neutral', message: '' };
  const key = `§${result.section}`;
  if (result.count === 1) return { located: true, tone: 'ok', message: `按证据章节 ${key} 定位到标题第 ${result.startLine} 行。` };
  if (result.count > 1) return { located: false, tone: 'warn', message: `章节 ${key} 在文件中出现 ${result.count} 个标题，无法唯一确定位置；已打开文件顶部，请人工核对。` };
  return { located: false, tone: 'warn', message: `文件中未找到章节 ${key} 对应的标题（文件可能已变化）；已打开文件顶部，请人工核对。` };
}

/**
 * 通用关键词兜底：从 label + excerpt 提取可识别中文/英文/数字 token，去掉常见噪声。
 * 不硬编码任何 decision id / path / 章节；同一套规则适用于所有旧证据。
 */
const TOKEN_NOISE = new Set([
  '证据', '文档', '文件', '参考', '说明', '请求', '决策', '章节', '见', 'disable', 'request', 'evidence', 'section',
]);
const TOKEN_RE = /[A-Za-z]\d+\b|[A-Za-z][A-Za-z0-9_-]{2,}|[\u4e00-\u9fff]{2,}|\d+(?:\.\d+)+/g;

export function evidenceTokens(label, excerpt) {
  const raw = `${typeof label === 'string' ? label : ''} ${typeof excerpt === 'string' ? excerpt : ''}`;
  const tokens = [];
  for (const match of raw.match(TOKEN_RE) ?? []) {
    const token = match.toLowerCase();
    if (TOKEN_NOISE.has(token)) continue;
    if (!tokens.includes(token)) tokens.push(token);
    if (tokens.length >= 12) break;
  }
  return tokens;
}

/**
 * 在目标文件中按证据 token 找唯一高分行；标题行有额外权重。
 * 只有至少 2 个不同 token 命中且最高分 >=3、且唯一行才定位；0/多/低分只给可见提示。
 */
export function findTokenLine(content, label, excerpt) {
  const tokens = evidenceTokens(label, excerpt);
  if (tokens.length < 2) return { tokens, count: 0, startLine: null, score: 0, matched: [] };
  const lines = String(content ?? '').split('\n');
  const hits = [];
  for (let i = 0; i < lines.length; i += 1) {
    const lower = lines[i].toLowerCase();
    const matched = tokens.filter((token) => lower.includes(token));
    if (matched.length < 2) continue;
    const heading = /^#{1,6}[ \t]+/.test(lines[i]) ? 1 : 0;
    hits.push({ line: i + 1, score: matched.length + heading, matched });
  }
  if (hits.length === 0) return { tokens, count: 0, startLine: null, score: 0, matched: [] };
  const topScore = Math.max(...hits.map((hit) => hit.score));
  const top = hits.filter((hit) => hit.score === topScore);
  const acceptable = topScore >= 3 && top[0].matched.length >= 2;
  if (!acceptable) return { tokens, count: top.length, startLine: null, score: topScore, matched: top[0].matched };
  if (top.length !== 1) return { tokens, count: top.length, startLine: null, score: topScore, matched: top[0].matched };
  return { tokens, count: 1, startLine: top[0].line, score: topScore, matched: top[0].matched };
}

/** 关键词兜底提示：唯一高分定位；0/多/低分明确说明，不伪造、不 clamp。 */
export function tokenLocateMessage(result) {
  if (!result?.tokens || result.tokens.length < 2) return { located: false, tone: 'warn', message: '证据关键词不足，无法唯一确定位置；已打开文件顶部，请人工核对。' };
  if (result.count === 1 && result.startLine) return { located: true, tone: 'ok', message: `按证据关键词唯一定位到第 ${result.startLine} 行。` };
  if (result.count === 1) return { located: false, tone: 'warn', message: '证据关键词匹配分数不足，无法唯一定位；已打开文件顶部，请人工核对。' };
  if (result.count > 1) return { located: false, tone: 'warn', message: `证据关键词匹配到 ${result.count} 个高分位置，无法唯一定位；已打开文件顶部，请人工核对。` };
  return { located: false, tone: 'warn', message: '文件中未找到与证据关键词唯一对应的位置；已打开文件顶部，请人工核对。' };
}

/**
 * 标题级 label 匹配：处理 `options P2` / `protocols P7` 这类旧证据。
 * 只扫 ATX 标题；P2/Q8 这类编号 token 有额外权重；0/多个标题只提示，不猜。
 */
export function findHeadingLine(content, label) {
  const tokens = evidenceTokens(String(label ?? ''), '');
  if (tokens.length === 0) return { tokens, count: 0, startLine: null, score: 0 };
  const lines = String(content ?? '').split('\n');
  const hits = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^#{1,6}[ \t]+/.test(lines[i])) continue;
    const lower = lines[i].toLowerCase();
    const matched = tokens.filter((token) => lower.includes(token));
    if (matched.length === 0) continue;
    const idBoost = matched.some((token) => /^[a-z]\d+$/.test(token)) ? 2 : 0;
    hits.push({ line: i + 1, score: matched.length + idBoost, matched });
  }
  if (hits.length === 0) return { tokens, count: 0, startLine: null, score: 0 };
  const topScore = Math.max(...hits.map((hit) => hit.score));
  const top = hits.filter((hit) => hit.score === topScore);
  if (top.length !== 1) return { tokens, count: top.length, startLine: null, score: topScore };
  return { tokens, count: 1, startLine: top[0].line, score: topScore };
}

export function headingLocateMessage(result) {
  if (!result?.tokens || result.tokens.length === 0) return { located: false, tone: 'warn', message: '证据标签没有可定位关键词；已打开文件顶部，请人工核对。' };
  if (result.count === 1 && result.startLine) return { located: true, tone: 'ok', message: `按证据标签标题唯一定位到第 ${result.startLine} 行。` };
  if (result.count > 1) return { located: false, tone: 'warn', message: `证据标签匹配到 ${result.count} 个标题，无法唯一定位；已打开文件顶部，请人工核对。` };
  return { located: false, tone: 'warn', message: '文件中未找到与证据标签对应的标题；已打开文件顶部，请人工核对。' };
}

/** 决策证据记录的打开决策：安全 path + 在线/当前工作区 + anchor 解析才产出 FilePage 请求。 */
export function evidenceOpenIntent({ artifactPath = '', artifactWorkspace = '', tabWorkspaceId = '', activeWorkspaceId = '', online = false, artifactLocation = null, excerpt = '', label = '', section = '', artifactBinding = null } = {}) {
  const anchor = evidenceAnchor(artifactPath, artifactLocation);
  const path = normalizeEvidencePath(anchor.path);
  const resolvedSection = (typeof section === 'string' && section.trim()) || sectionFromLabel(label);
  if (!path) return { action: null, message: '该证据路径不可打开。', tone: 'error' };
  const workspaceId = artifactWorkspace || tabWorkspaceId || '';
  if (!online) return { action: null, message: '该工作区文件暂不可打开：daemon 离线。', tone: 'warn' };
  if (activeWorkspaceId && workspaceId !== activeWorkspaceId) return { action: null, message: '该工作区文件暂不可打开（P0 仅当前工作区可读）。', tone: 'warn' };
  const file = {
    kind: 'file',
    workspaceId,
    path,
    title: basename(path),
    ...(anchor.location === null ? {} : { locate: anchor.location }),
    ...(typeof excerpt === 'string' && excerpt.trim() !== '' ? { excerpt: excerpt.trim() } : {}),
    ...(typeof label === 'string' && label.trim() !== '' ? { label: label.trim() } : {}),
    ...(resolvedSection ? { section: resolvedSection } : {}),
    ...(artifactBinding && typeof artifactBinding === 'object' ? { binding: { ...artifactBinding, section: artifactBinding.section ?? resolvedSection ?? '' } } : {}),
  };
  const notice = anchor.invalidAnchor ? { tone: 'warn', message: '该证据的行号锚点无效，已打开文件但未定位；请人工核对。' } : null;
  return { action: 'open', file, ...(notice === null ? {} : { notice }) };
}
