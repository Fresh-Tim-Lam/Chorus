/**
 * Markdown 语法能力矩阵（P0）：三档 supported / degraded / unsupported。
 *
 * - supported：parse + render + `generate(parse(src)) === src` 逐字节回写（能力矩阵内）；
 * - degraded：能解析/渲染，但形式会被规范化或语义被简化，**内容不丢失**；
 * - unsupported：不识别，按原文文本保留（不静默丢内容，也不假装支持）。
 *
 * 本文件是「实现声称支持什么」的唯一声明源；测试断言矩阵与实现一致。
 */
export type CapabilityTier = 'supported' | 'degraded' | 'unsupported';

export interface SyntaxCapability {
  id: string;
  syntax: string;
  tier: CapabilityTier;
  /** 该能力当前的实际行为（用户/维护者可见）。 */
  behavior: string;
}

const CAPABILITIES: SyntaxCapability[] = [
  { id: 'heading', syntax: 'ATX headings (#..######)', tier: 'supported', behavior: '解析 + 渲染；保留缩进/收尾 # 逐字节回写' },
  { id: 'paragraph', syntax: 'paragraphs / soft line breaks', tier: 'supported', behavior: '解析 + 渲染；保留原始行内容与换行（LF / 统一 CRLF）' },
  { id: 'bold', syntax: 'bold (** / __)', tier: 'supported', behavior: '解析 + 渲染；保留原文定界符' },
  { id: 'italic', syntax: 'italic (* / _)', tier: 'supported', behavior: '解析 + 渲染；保留原文定界符' },
  { id: 'bold-italic', syntax: 'bold italic (*** / ___)', tier: 'supported', behavior: '解析为 boldItalic 节点，渲染 <strong><em>' },
  { id: 'strikethrough', syntax: 'strikethrough (~~)', tier: 'supported', behavior: '解析 + 渲染；保留原文定界符' },
  { id: 'inline-code', syntax: 'inline code (`...`)', tier: 'supported', behavior: '解析 + 渲染；保留反引号串与跨行原文' },
  { id: 'link', syntax: 'links ([text](url))', tier: 'supported', behavior: '解析 + 渲染；http(s)/mailto/相对/fragment 白名单；title 保留' },
  { id: 'code-block', syntax: 'fenced code blocks (``` / ~~~)', tier: 'supported', behavior: '解析 + 渲染；保留 opener/closing 围栏原文（缩进/长度/尾随空白）、空代码行数与未闭合状态' },
  { id: 'blockquote', syntax: 'blockquotes (>) one level', tier: 'supported', behavior: '解析 + 渲染；保留每行原始引用前缀（含 CRLF）' },
  { id: 'list', syntax: 'unordered / ordered lists', tier: 'supported', behavior: '解析 + 渲染；保留标记、缩进、有序项手工序号与懒惰续行' },
  { id: 'nested-list', syntax: 'nested / indented lists', tier: 'supported', behavior: '按缩进构建嵌套 list/listItem，渲染 <ul>/<ol> 层级' },
  { id: 'task-list', syntax: 'task lists (- [ ] / - [x])', tier: 'supported', behavior: '解析为列表项 task 状态，渲染 disabled checkbox' },
  { id: 'table', syntax: 'GFM tables', tier: 'supported', behavior: '解析为 table/thead/tbody，保留对齐与原文逐字节回写' },
  { id: 'frontmatter', syntax: 'YAML frontmatter', tier: 'supported', behavior: '解析为 frontmatter block，阅读默认隐藏；原文保留' },
  { id: 'thematic-break', syntax: 'thematic breaks (--- / *** / ___)', tier: 'supported', behavior: '解析 + 渲染；保留整行原文（含前导缩进/尾随空白）' },
  { id: 'escape', syntax: 'backslash escapes', tier: 'supported', behavior: '转义折入 text（value 解码，raw 保留）' },

  { id: 'image', syntax: 'images (![alt](url))', tier: 'degraded', behavior: '不渲染 <img>；整段按原文文本显示，内容不丢' },
  { id: 'indented-code', syntax: 'indented code blocks', tier: 'degraded', behavior: '按段落文本解析（不建 codeBlock）' },
  { id: 'setext-heading', syntax: 'setext headings (=== / ---)', tier: 'degraded', behavior: '按段落/水平线解析，不建 heading' },
  { id: 'reference-link', syntax: 'reference links / autolinks', tier: 'degraded', behavior: '按原文文本显示，不做链接解析' },
  { id: 'raw-html', syntax: 'raw HTML blocks/inline HTML', tier: 'degraded', behavior: '一律转义为文本（不执行、不渲染标签）' },
  { id: 'mermaid', syntax: 'Mermaid fences', tier: 'degraded', behavior: '按普通 fenced codeBlock 渲染为代码（不做图表）' },

  { id: 'math', syntax: 'math ($...$ / $$...$$)', tier: 'unsupported', behavior: '按原文文本保留，不建公式节点' },
  { id: 'wiki-link', syntax: 'wiki links ([[target]])', tier: 'unsupported', behavior: '按原文文本保留，不做链接解析' },
  { id: 'edit-write-back', syntax: 'preview edit write-back', tier: 'unsupported', behavior: 'P0 只提供映射基础，不做编辑回写（P1）' },
];

function tierSyntax(tier: CapabilityTier): string[] {
  return CAPABILITIES.filter((entry) => entry.tier === tier).map((entry) => entry.syntax);
}

export interface MarkdownCapabilities {
  supported: string[];
  degraded: string[];
  unsupported: string[];
  entries: SyntaxCapability[];
}

export const MARKDOWN_CAPABILITIES: MarkdownCapabilities = {
  supported: tierSyntax('supported'),
  degraded: tierSyntax('degraded'),
  unsupported: tierSyntax('unsupported'),
  entries: CAPABILITIES,
};

/** 旧 `MARKDOWN_SYNTAX` 形状的兼容视图：degraded 并入 supported（旧语义 = 内容不会丢）。 */
export interface MarkdownSyntaxSupport {
  supported: string[];
  unsupported: string[];
}

export const LEGACY_MARKDOWN_SYNTAX: MarkdownSyntaxSupport = {
  supported: [...MARKDOWN_CAPABILITIES.supported, ...MARKDOWN_CAPABILITIES.degraded],
  unsupported: MARKDOWN_CAPABILITIES.unsupported,
};

/** 取某档全部条目（测试/文档用）。 */
export function capabilitiesOf(tier: CapabilityTier): SyntaxCapability[] {
  return CAPABILITIES.filter((entry) => entry.tier === tier);
}
