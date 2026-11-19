/**
 * 与格式无关的 AST 节点契约。
 *
 * 位置：parser 为每个 block 与 inline 节点填充 `range`（源码绝对偏移）；
 *       手写/编辑后的 AST 允许缺省，`position/` 将其视为不可映射。
 * 保真：`raw`/`delimiter`/`marker` 等可选字段由 parser 填充，source-gen 优先按它们
 *       逐字节还原；缺省时输出规范 Markdown。字段只增不改名（外部契约）。
 */
import type { SourceRange } from '../contract/range.js';

export interface InlineBase {
  /** parser 填充的源码范围；手写 AST 可缺省。 */
  range?: SourceRange;
}

export interface TextInline extends InlineBase {
  type: 'text';
  /** 解码后的文本（反斜杠转义已还原）。 */
  value: string;
  /** 原始源码切片（含转义反斜杠）；与 value 等长时可省。 */
  raw?: string;
}

export interface StrongInline extends InlineBase {
  type: 'strong';
  children: InlineNode[];
  /** 原文定界符：`**` 或 `__`。 */
  delimiter?: string;
}

export interface EmphasisInline extends InlineBase {
  type: 'emphasis';
  children: InlineNode[];
  /** 原文定界符：`*` 或 `_`。 */
  delimiter?: string;
}

export interface BoldItalicInline extends InlineBase {
  type: 'boldItalic';
  children: InlineNode[];
  /** 原文定界符：`***` 或 `___`。 */
  delimiter?: string;
}

export interface StrikethroughInline extends InlineBase {
  type: 'strikethrough';
  children: InlineNode[];
  delimiter?: string;
}

export interface InlineCodeInline extends InlineBase {
  type: 'inlineCode';
  value: string;
  /** 原文反引号串（内容含反引号时长度 >1）。 */
  delimiter?: string;
  /** 原始源码切片（含定界符；跨行时保留真实换行符），用于逐字节 round-trip。 */
  raw?: string;
}

export interface LinkInline extends InlineBase {
  type: 'link';
  href: string;
  children: InlineNode[];
  /** 链接 title（`[t](url "title")` 中的 title）。 */
  title?: string;
  /** 原始源码切片，用于逐字节 round-trip。 */
  raw?: string;
}

export interface LineBreakInline extends InlineBase {
  type: 'lineBreak';
  /** 原文换行切片（通常为 `\n`）。 */
  raw?: string;
}

export type InlineNode =
  | TextInline
  | StrongInline
  | EmphasisInline
  | BoldItalicInline
  | StrikethroughInline
  | InlineCodeInline
  | LinkInline
  | LineBreakInline;

interface BlockBase {
  id: string;
  range: SourceRange;
  /** 本块之前连续空行数（不含上一块结尾的换行）；round-trip 用。 */
  gapBefore?: number;
  /** 每个空行的原文（长度应与 gapBefore 一致）；为空行含空白字符时填充。 */
  gapText?: string[];
}

export interface HeadingBlock extends BlockBase {
  type: 'heading';
  level: number;
  children: InlineNode[];
  /** 原文行首缩进（0–3 空格）。 */
  indent?: string;
  /** 井号与内容之间的空白（默认单个空格）。 */
  separator?: string;
  /** 原文收尾井号（含前导空格，如 ` ##`）。 */
  closingHashes?: string;
}

export interface ParagraphBlock extends BlockBase {
  type: 'paragraph';
  children: InlineNode[];
}

export interface CodeBlock extends BlockBase {
  type: 'codeBlock';
  lang: string;
  code: string;
  /** 围栏串（` ``` ` / `~~~` 等）。 */
  fence?: string;
  /** 围栏后的完整 info string（含语言及附加参数）。 */
  info?: string;
  /** 是否有闭合围栏。 */
  closed?: boolean;
  /** 围栏行缩进。 */
  indent?: string;
  /** 闭合围栏原文整行（含缩进/长度/尾随空白）；未闭合时缺省。 */
  closingFence?: string;
  /** 代码区原始行（保真；空数组 = 无代码行，区别于「一行空行」）。 */
  codeLines?: string[];
}

export interface BlockquoteBlock extends BlockBase {
  type: 'blockquote';
  children: BlockNode[];
  /** 每行原始引用前缀（如 `>`、`> `、`>> `）。 */
  prefixes?: string[];
}

export interface ListItem {
  id: string;
  range: SourceRange;
  children: BlockNode[];
  /** 原始列表标记（不含其后空白），如 `-`、`*`、`1.`、`2)`。 */
  marker?: string;
  /** 标记与内容之间的空白（默认单个空格）。 */
  markerSpace?: string;
  /** 原文行首缩进。 */
  indent?: string;
  /** 有序项原文序号（用于保留手工编号）。 */
  number?: number;
}

export interface ListBlock extends BlockBase {
  type: 'list';
  ordered: boolean;
  start: number;
  items: ListItem[];
}

export interface ThematicBreakBlock extends BlockBase {
  type: 'thematicBreak';
  /** 原文分隔线整行（含前导缩进/尾随空白，如 `  ---  `）。 */
  marker?: string;
}

export type BlockNode =
  | HeadingBlock
  | ParagraphBlock
  | CodeBlock
  | BlockquoteBlock
  | ListBlock
  | ThematicBreakBlock;
